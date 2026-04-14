import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ClientSession, FilterQuery, Model, Types } from 'mongoose';
import type { PipelineStage } from 'mongoose';
import { AppException } from '../common/exceptions/app.exception';
import { ProjectsService } from '../projects/projects.service';
import { Project, ProjectDocument } from '../projects/schemas/project.schema';
import {
  TaskComment,
  TaskCommentDocument,
} from '../task-comments/schemas/task-comment.schema';
import { CreateTaskDto } from './dto/create-task.dto';
import { ListTasksDto } from './dto/list-tasks.dto';
import { TasksAnalyticsDto } from './dto/tasks-analytics.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { Task, TaskDocument } from './schemas/task.schema';

interface AggregatedCount {
  count: number;
}

interface GeoSearchFacetResult {
  items: TaskDocument[];
  total: AggregatedCount[];
}

interface AnalyticsFacetResult {
  total: AggregatedCount[];
  overdue: AggregatedCount[];
  byStatus: Array<{ status: string; count: number }>;
  topTags: Array<{ tag: string; count: number }>;
  createdByDay: Array<{ date: string; count: number }>;
}

@Injectable()
export class TasksService {
  constructor(
    @InjectModel(Task.name) private readonly taskModel: Model<TaskDocument>,
    @InjectModel(Project.name)
    private readonly projectModel: Model<ProjectDocument>,
    @InjectModel(TaskComment.name)
    private readonly taskCommentModel: Model<TaskCommentDocument>,
    private readonly projectsService: ProjectsService,
  ) {}

  async create(ownerId: string, dto: CreateTaskDto): Promise<TaskDocument> {
    const ownerObjectId = this.toObjectId(ownerId);
    const projectObjectId = this.toObjectId(dto.projectId);
    const parentTaskObjectId = dto.parentTaskId
      ? this.toObjectId(dto.parentTaskId)
      : null;

    await this.projectsService.assertActiveProjectOwned(ownerId, dto.projectId);

    if (dto.parentTaskId) {
      await this.assertTaskOwned(ownerId, dto.parentTaskId, dto.projectId);
    }

    const task = await this.taskModel.create({
      ownerId: ownerObjectId,
      projectId: projectObjectId,
      parentTaskId: parentTaskObjectId,
      title: dto.title,
      description: dto.description || '',
      status: dto.status,
      tags: dto.tags || [],
      deadline: dto.deadline ? new Date(dto.deadline) : null,
      location: dto.location || null,
      isDeleted: false,
    });

    return task;
  }

  async list(
    ownerId: string,
    query: ListTasksDto,
  ): Promise<{
    items: TaskDocument[];
    total: number;
    page: number;
    limit: number;
  }> {
    const ownerObjectId = this.toObjectId(ownerId);
    const projectObjectId = this.toObjectId(query.projectId);

    await this.projectsService.assertActiveProjectOwned(
      ownerId,
      query.projectId,
    );

    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;
    const hasGeo =
      query.lng !== undefined ||
      query.lat !== undefined ||
      query.radius !== undefined;

    if (hasGeo) {
      const isGeoComplete =
        query.lng !== undefined &&
        query.lat !== undefined &&
        query.radius !== undefined;

      if (!isGeoComplete) {
        throw new AppException(
          'VALIDATION_GEO_FILTER_INCOMPLETE',
          HttpStatus.BAD_REQUEST,
          { required: ['lng', 'lat', 'radius'] },
        );
      }
    }

    if (query.search && hasGeo) {
      return this.listWithGeoAndSearch(
        ownerObjectId,
        projectObjectId,
        query,
        skip,
        limit,
        page,
      );
    }

    const where: FilterQuery<TaskDocument> = {
      ownerId: ownerObjectId,
      projectId: projectObjectId,
      isDeleted: false,
    };

    if (query.status) where.status = query.status;
    if (query.tag) where.tags = query.tag;
    if (query.search) where.$text = { $search: query.search };

    if (query.deadlineFrom || query.deadlineTo) {
      const deadlineFilter: { $gte?: Date; $lte?: Date } = {};
      if (query.deadlineFrom) {
        deadlineFilter.$gte = new Date(query.deadlineFrom);
      }
      if (query.deadlineTo) deadlineFilter.$lte = new Date(query.deadlineTo);
      where.deadline = deadlineFilter;
    }

    if (hasGeo) {
      where.location = {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [query.lng, query.lat],
          },
          $maxDistance: query.radius,
        },
      };
    }

    const sortField = query.sortBy ?? 'createdAt';
    const sortOrder = query.order === 'asc' ? 1 : -1;

    const [items, total] = await Promise.all([
      this.taskModel
        .find(where)
        .sort({ [sortField]: sortOrder })
        .skip(skip)
        .limit(limit)
        .exec(),
      this.taskModel.countDocuments(where).exec(),
    ]);

    return { items, total, page, limit };
  }

  private async listWithGeoAndSearch(
    ownerObjectId: Types.ObjectId,
    projectObjectId: Types.ObjectId,
    query: ListTasksDto,
    skip: number,
    limit: number,
    page: number,
  ): Promise<{
    items: TaskDocument[];
    total: number;
    page: number;
    limit: number;
  }> {
    const match: Record<string, unknown> = {
      ownerId: ownerObjectId,
      projectId: projectObjectId,
      isDeleted: false,
    };

    if (query.status) match.status = query.status;
    if (query.tag) match.tags = query.tag;

    if (query.deadlineFrom || query.deadlineTo) {
      const deadline: Record<string, Date> = {};
      if (query.deadlineFrom) deadline.$gte = new Date(query.deadlineFrom);
      if (query.deadlineTo) deadline.$lte = new Date(query.deadlineTo);
      match.deadline = deadline;
    }

    const pipeline: PipelineStage[] = [
      {
        $geoNear: {
          near: {
            type: 'Point',
            coordinates: [query.lng as number, query.lat as number],
          },
          distanceField: 'distance',
          maxDistance: query.radius as number,
          spherical: true,
        },
      },
      { $match: match },
    ];

    if (query.search) {
      const tokens = query.search
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .map((token) => token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));

      if (tokens.length > 0) {
        pipeline.push({
          $match: {
            $and: tokens.map((token) => ({
              $or: [
                { title: { $regex: token, $options: 'i' } },
                { description: { $regex: token, $options: 'i' } },
              ],
            })),
          },
        });
      }
    }

    const sortField = query.sortBy === 'deadline' ? 'deadline' : 'createdAt';
    const sortOrder = query.order === 'asc' ? 1 : -1;

    pipeline.push({
      $facet: {
        items: [
          { $sort: { [sortField]: sortOrder } },
          { $skip: skip },
          { $limit: limit },
        ],
        total: [{ $count: 'count' }],
      },
    });

    const aggregateResult = await this.taskModel
      .aggregate<GeoSearchFacetResult>(pipeline)
      .exec();
    const result = aggregateResult[0];
    const items = result?.items ?? [];
    const total = result?.total?.[0]?.count ?? 0;

    return { items, total, page, limit };
  }

  async getAnalytics(query: TasksAnalyticsDto): Promise<{
    filters: { projectId?: string; from?: string; to?: string };
    summary: { total: number; overdue: number };
    byStatus: Array<{ status: string; count: number }>;
    topTags: Array<{ tag: string; count: number }>;
    createdByDay: Array<{ date: string; count: number }>;
  }> {
    if (query.from && query.to && new Date(query.from) > new Date(query.to)) {
      throw new AppException(
        'VALIDATION_DATE_RANGE_INVALID',
        HttpStatus.BAD_REQUEST,
        { from: query.from, to: query.to },
      );
    }

    if (query.projectId) {
      const projectObjectId = this.toObjectId(query.projectId);
      const projectExists = await this.projectModel
        .exists({ _id: projectObjectId, isDeleted: false })
        .lean()
        .exec();

      if (!projectExists) {
        throw new AppException('PROJECT_NOT_FOUND', HttpStatus.NOT_FOUND);
      }
    }

    const baseMatch: Record<string, unknown> = {
      isDeleted: false,
    };

    if (query.projectId) {
      baseMatch.projectId = this.toObjectId(query.projectId);
    }

    if (query.from || query.to) {
      const createdAt: Record<string, Date> = {};
      if (query.from) createdAt.$gte = new Date(query.from);
      if (query.to) createdAt.$lte = new Date(query.to);
      baseMatch.createdAt = createdAt;
    }

    const now = new Date();

    const aggregateResult = await this.taskModel
      .aggregate([
        { $match: baseMatch },
        {
          $facet: {
            total: [{ $count: 'count' }],
            byStatus: [
              { $group: { _id: '$status', count: { $sum: 1 } } },
              { $sort: { _id: 1 } },
              { $project: { _id: 0, status: '$_id', count: 1 } },
            ],
            overdue: [
              {
                $match: {
                  deadline: { $ne: null, $lt: now },
                  status: { $ne: 'done' },
                },
              },
              { $count: 'count' },
            ],
            topTags: [
              { $unwind: '$tags' },
              { $group: { _id: '$tags', count: { $sum: 1 } } },
              { $sort: { count: -1, _id: 1 } },
              { $limit: 10 },
              { $project: { _id: 0, tag: '$_id', count: 1 } },
            ],
            createdByDay: [
              {
                $group: {
                  _id: {
                    $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
                  },
                  count: { $sum: 1 },
                },
              },
              { $sort: { _id: 1 } },
              { $project: { _id: 0, date: '$_id', count: 1 } },
            ],
          },
        },
      ])
      .exec();
    const result = aggregateResult[0] as AnalyticsFacetResult | undefined;

    return {
      filters: {
        projectId: query.projectId,
        from: query.from,
        to: query.to,
      },
      summary: {
        total: result?.total?.[0]?.count ?? 0,
        overdue: result?.overdue?.[0]?.count ?? 0,
      },
      byStatus: result?.byStatus ?? [],
      topTags: result?.topTags ?? [],
      createdByDay: result?.createdByDay ?? [],
    };
  }

  async getById(ownerId: string, taskId: string): Promise<TaskDocument> {
    const ownerObjectId = this.toObjectId(ownerId);
    const taskObjectId = this.toObjectId(taskId);

    const task = await this.taskModel
      .findOne({ _id: taskObjectId, ownerId: ownerObjectId, isDeleted: false })
      .exec();

    if (!task) {
      throw new AppException('TASK_NOT_FOUND', HttpStatus.NOT_FOUND);
    }

    await this.projectsService.assertActiveProjectOwned(
      ownerId,
      task.projectId.toString(),
    );

    return task;
  }

  async listSubtasks(
    ownerId: string,
    taskId: string,
    recursive: boolean,
  ): Promise<unknown[]> {
    const ownerObjectId = this.toObjectId(ownerId);
    const parent = await this.getById(ownerId, taskId);

    if (!recursive) {
      return this.taskModel
        .find({
          ownerId: ownerObjectId,
          projectId: parent.projectId,
          parentTaskId: parent._id,
          isDeleted: false,
        })
        .sort({ createdAt: -1 })
        .exec();
    }

    const descendants = await this.taskModel
      .find({
        ownerId: ownerObjectId,
        projectId: parent.projectId,
        isDeleted: false,
      })
      .sort({ createdAt: -1 })
      .lean()
      .exec();

    const byParentId = new Map<string, Array<Record<string, unknown>>>();

    for (const task of descendants) {
      const parentId = task.parentTaskId
        ? String(task.parentTaskId)
        : '';
      const list = byParentId.get(parentId) || [];
      list.push({ ...task, children: [] });
      byParentId.set(parentId, list);
    }

    const buildTree = (
      currentParentId: string,
    ): Array<Record<string, unknown>> => {
      const children = byParentId.get(currentParentId) || [];
      return children.map((child) => ({
        ...child,
        children: buildTree(String(child._id)),
      }));
    };

    return buildTree(parent._id.toString());
  }

  async update(
    ownerId: string,
    taskId: string,
    dto: UpdateTaskDto,
  ): Promise<TaskDocument> {
    const ownerObjectId = this.toObjectId(ownerId);
    const taskObjectId = this.toObjectId(taskId);
    const dtoProjectObjectId = dto.projectId ? this.toObjectId(dto.projectId) : null;

    const current = await this.taskModel
      .findOne({ _id: taskObjectId, ownerId: ownerObjectId, isDeleted: false })
      .exec();

    if (!current) {
      throw new AppException('TASK_NOT_FOUND', HttpStatus.NOT_FOUND);
    }

    await this.projectsService.assertActiveProjectOwned(
      ownerId,
      current.projectId.toString(),
    );

    if (dto.projectId) {
      await this.projectsService.assertActiveProjectOwned(
        ownerId,
        dto.projectId,
      );
    }

    const updatePayload: Record<string, unknown> = {
      ...dto,
    };

    if (dtoProjectObjectId) {
      updatePayload.projectId = dtoProjectObjectId;
    }
    if (dto.deadline !== undefined) {
      updatePayload.deadline = dto.deadline ? new Date(dto.deadline) : null;
    }

    const task = await this.taskModel
      .findOneAndUpdate(
        { _id: taskObjectId, ownerId: ownerObjectId, isDeleted: false },
        { $set: updatePayload },
        { new: true },
      )
      .exec();

    if (!task) {
      throw new AppException('TASK_NOT_FOUND', HttpStatus.NOT_FOUND);
    }

    return task;
  }

  async remove(ownerId: string, taskId: string): Promise<{ key: string }> {
    const ownerObjectId = this.toObjectId(ownerId);
    const taskObjectId = this.toObjectId(taskId);

    /**
     * Soft-delete policy for tasks:
     * - deleting one task cascades to the full subtask subtree
     * - comments for all affected tasks are soft-deleted in the same transaction
     * - transaction boundaries prevent partially-applied cascade updates
     */
    const session = await this.taskModel.db.startSession();
    try {
      await session.withTransaction(async () => {
        const task = await this.taskModel
          .findOne({ _id: taskObjectId, ownerId: ownerObjectId, isDeleted: false })
          .session(session)
          .exec();

        if (!task) {
          throw new AppException('TASK_NOT_FOUND', HttpStatus.NOT_FOUND);
        }

        await this.projectsService.assertActiveProjectOwned(
          ownerId,
          task.projectId.toString(),
          session,
        );

        const affectedTaskIds = await this.collectSubtreeTaskIds(
          ownerObjectId,
          task.projectId,
          taskObjectId,
          session,
        );
        const now = new Date();

        await this.taskModel
          .updateMany(
            {
              ownerId: ownerObjectId,
              projectId: task.projectId,
              _id: { $in: affectedTaskIds },
              isDeleted: false,
            },
            { $set: { isDeleted: true, deletedAt: now } },
            { session },
          )
          .exec();

        await this.taskCommentModel
          .updateMany(
            {
              ownerId: ownerObjectId,
              taskId: { $in: affectedTaskIds },
              isDeleted: false,
            },
            { $set: { isDeleted: true, deletedAt: now } },
            { session },
          )
          .exec();
      });
    } finally {
      await session.endSession();
    }

    return { key: 'TASK_DELETED' };
  }

  async restore(ownerId: string, taskId: string): Promise<{ key: string }> {
    const ownerObjectId = this.toObjectId(ownerId);
    const taskObjectId = this.toObjectId(taskId);

    const task = await this.taskModel
      .findOne({ _id: taskObjectId, ownerId: ownerObjectId, isDeleted: true })
      .exec();

    if (!task) {
      throw new AppException('TASK_NOT_FOUND', HttpStatus.NOT_FOUND);
    }

    await this.projectsService.assertActiveProjectOwned(
      ownerId,
      task.projectId.toString(),
    );

    /**
     * Restore behavior for subtasks:
     * - a subtask can be restored only when its parent task is active
     * - this keeps parent/child visibility consistent for active data reads
     */
    if (task.parentTaskId) {
      const parentExists = await this.taskModel
        .exists({
          _id: task.parentTaskId,
          ownerId: ownerObjectId,
          projectId: task.projectId,
          isDeleted: false,
        })
        .lean()
        .exec();

      if (!parentExists) {
        throw new AppException(
          'TASK_RESTORE_PARENT_DELETED',
          HttpStatus.BAD_REQUEST,
          { parentTaskId: task.parentTaskId.toString() },
        );
      }
    }

    await this.taskModel
      .updateOne(
        { _id: taskObjectId, ownerId: ownerObjectId, isDeleted: true },
        { $set: { isDeleted: false, deletedAt: null } },
      )
      .exec();

    return { key: 'TASK_RESTORED' };
  }

  async assertTaskAccessible(
    ownerId: string,
    taskId: string,
  ): Promise<TaskDocument> {
    const task = await this.getById(ownerId, taskId);
    return task;
  }

  private async assertTaskOwned(
    ownerId: string,
    taskId: string,
    projectId: string,
  ): Promise<void> {
    const ownerObjectId = this.toObjectId(ownerId);
    const taskObjectId = this.toObjectId(taskId);
    const projectObjectId = this.toObjectId(projectId);

    const exists = await this.taskModel
      .exists({
        _id: taskObjectId,
        ownerId: ownerObjectId,
        projectId: projectObjectId,
        isDeleted: false,
      })
      .lean()
      .exec();

    if (!exists) {
      throw new AppException('TASK_NOT_FOUND', HttpStatus.NOT_FOUND);
    }
  }

  /**
   * Collects all active descendants for a task using iterative BFS.
   *
   * Traversal stays iterative and index-friendly without relying on graphLookup.
   */
  private async collectSubtreeTaskIds(
    ownerId: Types.ObjectId,
    projectId: Types.ObjectId,
    rootTaskId: Types.ObjectId,
    session: ClientSession,
  ): Promise<Types.ObjectId[]> {
    const visited = new Set<string>([rootTaskId.toHexString()]);
    let frontier = [rootTaskId];

    while (frontier.length > 0) {
      const children = await this.taskModel
        .find({
          ownerId,
          projectId,
          isDeleted: false,
          parentTaskId: { $in: frontier },
        })
        .select('_id')
        .lean()
        .session(session)
        .exec();

      const next: Types.ObjectId[] = [];
      for (const child of children) {
        const childId = child._id.toHexString();
        if (!visited.has(childId)) {
          visited.add(childId);
          next.push(child._id);
        }
      }

      frontier = next;
    }

    return Array.from(visited, (id) => new Types.ObjectId(id));
  }

  private toObjectId(id: string): Types.ObjectId {
    if (!Types.ObjectId.isValid(id)) {
      throw new AppException('VALIDATION_INVALID_OBJECT_ID', HttpStatus.BAD_REQUEST, {
        field: 'id',
        value: id,
      });
    }
    return new Types.ObjectId(id);
  }
}
