import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model, Types } from 'mongoose';
import type { PipelineStage } from 'mongoose';
import { AppException } from '../common/exceptions/app.exception';
import { ProjectsService } from '../projects/projects.service';
import { Project, ProjectDocument } from '../projects/schemas/project.schema';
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
    private readonly projectsService: ProjectsService,
  ) {}

  async create(ownerId: string, dto: CreateTaskDto): Promise<TaskDocument> {
    await this.projectsService.assertActiveProjectOwned(ownerId, dto.projectId);

    if (dto.parentTaskId) {
      await this.assertTaskOwned(ownerId, dto.parentTaskId, dto.projectId);
    }

    const task = await this.taskModel.create({
      ownerId,
      projectId: dto.projectId,
      parentTaskId: dto.parentTaskId || null,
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
        throw new AppException('COMMON_BAD_REQUEST', HttpStatus.BAD_REQUEST, {
          reason: 'lng, lat and radius must be provided together',
        });
      }
    }

    if (query.search && hasGeo) {
      return this.listWithGeoAndSearch(ownerId, query, skip, limit, page);
    }

    const where: FilterQuery<TaskDocument> = {
      ownerId,
      projectId: query.projectId,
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
    ownerId: string,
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
      ownerId,
      projectId: query.projectId,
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
      throw new AppException('COMMON_BAD_REQUEST', HttpStatus.BAD_REQUEST, {
        reason: 'from must be less than or equal to to',
      });
    }

    if (query.projectId) {
      this.assertObjectId(query.projectId);
      const projectExists = await this.projectModel
        .exists({ _id: query.projectId, isDeleted: false })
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
      baseMatch.projectId = query.projectId;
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
    this.assertObjectId(taskId);

    const task = await this.taskModel
      .findOne({ _id: taskId, ownerId, isDeleted: false })
      .exec();

    if (!task) {
      throw new AppException('TASK_NOT_FOUND', HttpStatus.NOT_FOUND);
    }

    await this.projectsService.assertActiveProjectOwned(
      ownerId,
      task.projectId,
    );

    return task;
  }

  async listSubtasks(
    ownerId: string,
    taskId: string,
    recursive: boolean,
  ): Promise<unknown[]> {
    const parent = await this.getById(ownerId, taskId);

    if (!recursive) {
      return this.taskModel
        .find({
          ownerId,
          projectId: parent.projectId,
          parentTaskId: parent.id,
          isDeleted: false,
        })
        .sort({ createdAt: -1 })
        .exec();
    }

    const descendants = await this.taskModel
      .find({
        ownerId,
        projectId: parent.projectId,
        isDeleted: false,
      })
      .sort({ createdAt: -1 })
      .lean()
      .exec();

    const byParentId = new Map<string, Array<Record<string, unknown>>>();

    for (const task of descendants) {
      const parentId = (task.parentTaskId as string | null) || '';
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
    this.assertObjectId(taskId);

    const current = await this.taskModel
      .findOne({ _id: taskId, ownerId, isDeleted: false })
      .exec();

    if (!current) {
      throw new AppException('TASK_NOT_FOUND', HttpStatus.NOT_FOUND);
    }

    await this.projectsService.assertActiveProjectOwned(
      ownerId,
      current.projectId,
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

    if (dto.deadline !== undefined) {
      updatePayload.deadline = dto.deadline ? new Date(dto.deadline) : null;
    }

    const task = await this.taskModel
      .findOneAndUpdate(
        { _id: taskId, ownerId, isDeleted: false },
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
    this.assertObjectId(taskId);

    const task = await this.taskModel
      .findOne({ _id: taskId, ownerId, isDeleted: false })
      .exec();

    if (!task) {
      throw new AppException('TASK_NOT_FOUND', HttpStatus.NOT_FOUND);
    }

    await this.projectsService.assertActiveProjectOwned(
      ownerId,
      task.projectId,
    );

    await this.taskModel
      .updateOne(
        { _id: taskId, ownerId, isDeleted: false },
        { $set: { isDeleted: true, deletedAt: new Date() } },
      )
      .exec();

    return { key: 'TASK_DELETED' };
  }

  async restore(ownerId: string, taskId: string): Promise<{ key: string }> {
    this.assertObjectId(taskId);

    const task = await this.taskModel
      .findOne({ _id: taskId, ownerId, isDeleted: true })
      .exec();

    if (!task) {
      throw new AppException('TASK_NOT_FOUND', HttpStatus.NOT_FOUND);
    }

    await this.projectsService.assertActiveProjectOwned(
      ownerId,
      task.projectId,
    );

    await this.taskModel
      .updateOne(
        { _id: taskId, ownerId, isDeleted: true },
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
    this.assertObjectId(taskId);

    const exists = await this.taskModel
      .exists({
        _id: taskId,
        ownerId,
        projectId,
        isDeleted: false,
      })
      .lean()
      .exec();

    if (!exists) {
      throw new AppException('TASK_NOT_FOUND', HttpStatus.NOT_FOUND);
    }
  }

  private assertObjectId(id: string): void {
    if (!Types.ObjectId.isValid(id)) {
      throw new AppException('COMMON_BAD_REQUEST', HttpStatus.BAD_REQUEST, {
        reason: 'Invalid ObjectId format',
      });
    }
  }
}
