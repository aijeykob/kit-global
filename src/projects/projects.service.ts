import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ClientSession, Model, Types } from 'mongoose';
import { AppException } from '../common/exceptions/app.exception';
import {
  TaskComment,
  TaskCommentDocument,
} from '../task-comments/schemas/task-comment.schema';
import { Task, TaskDocument } from '../tasks/schemas/task.schema';
import { CreateProjectDto } from './dto/create-project.dto';
import { ListProjectsDto } from './dto/list-projects.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { Project, ProjectDocument } from './schemas/project.schema';

@Injectable()
export class ProjectsService {
  constructor(
    @InjectModel(Project.name)
    private readonly projectModel: Model<ProjectDocument>,
    @InjectModel(Task.name)
    private readonly taskModel: Model<TaskDocument>,
    @InjectModel(TaskComment.name)
    private readonly taskCommentModel: Model<TaskCommentDocument>,
  ) {}

  async create(
    ownerId: string,
    dto: CreateProjectDto,
  ): Promise<ProjectDocument> {
    const ownerObjectId = this.toObjectId(ownerId);
    const project = await this.projectModel.create({
      ownerId: ownerObjectId,
      name: dto.name,
      description: dto.description || '',
      status: dto.status,
      isDeleted: false,
    });
    return project;
  }

  async list(
    ownerId: string,
    query: ListProjectsDto,
  ): Promise<{
    items: ProjectDocument[];
    total: number;
    page: number;
    limit: number;
  }> {
    const ownerObjectId = this.toObjectId(ownerId);
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {
      ownerId: ownerObjectId,
      isDeleted: false,
    };

    if (query.status) {
      where.status = query.status;
    }

    const sortField = query.sortBy ?? 'createdAt';
    const sortOrder = query.order === 'asc' ? 1 : -1;

    const [items, total] = await Promise.all([
      this.projectModel
        .find(where)
        .sort({ [sortField]: sortOrder })
        .skip(skip)
        .limit(limit)
        .exec(),
      this.projectModel.countDocuments(where).exec(),
    ]);

    return { items, total, page, limit };
  }

  async getById(ownerId: string, projectId: string): Promise<ProjectDocument> {
    const ownerObjectId = this.toObjectId(ownerId);
    const projectObjectId = this.toObjectId(projectId);

    const project = await this.projectModel
      .findOne({ _id: projectObjectId, ownerId: ownerObjectId, isDeleted: false })
      .exec();

    if (!project) {
      throw new AppException('PROJECT_NOT_FOUND', HttpStatus.NOT_FOUND);
    }

    return project;
  }

  async update(
    ownerId: string,
    projectId: string,
    dto: UpdateProjectDto,
  ): Promise<ProjectDocument> {
    const ownerObjectId = this.toObjectId(ownerId);
    const projectObjectId = this.toObjectId(projectId);

    const project = await this.projectModel
      .findOneAndUpdate(
        { _id: projectObjectId, ownerId: ownerObjectId, isDeleted: false },
        { $set: dto },
        { new: true },
      )
      .exec();

    if (!project) {
      throw new AppException('PROJECT_NOT_FOUND', HttpStatus.NOT_FOUND);
    }

    return project;
  }

  async remove(ownerId: string, projectId: string): Promise<{ key: string }> {
    const ownerObjectId = this.toObjectId(ownerId);
    const projectObjectId = this.toObjectId(projectId);

    /**
     * Soft-delete policy for projects:
     * - deleting a project cascades to all active tasks in the project
     * - comments for those tasks are also soft-deleted
     * - all updates run in one transaction to prevent partial cascade state
     */
    const session = await this.projectModel.db.startSession();
    try {
      await session.withTransaction(async () => {
        const project = await this.projectModel
          .findOne({ _id: projectObjectId, ownerId: ownerObjectId, isDeleted: false })
          .session(session)
          .exec();

        if (!project) {
          throw new AppException('PROJECT_NOT_FOUND', HttpStatus.NOT_FOUND);
        }

        const now = new Date();

        const activeTasks = await this.taskModel
          .find({ ownerId: ownerObjectId, projectId: projectObjectId, isDeleted: false })
          .select('_id')
          .lean()
          .session(session)
          .exec();
        const activeTaskIds = activeTasks.map((task) => task._id);

        await this.projectModel
          .updateOne(
            { _id: projectObjectId, ownerId: ownerObjectId, isDeleted: false },
            { $set: { isDeleted: true, deletedAt: now } },
            { session },
          )
          .exec();

        await this.taskModel
          .updateMany(
            { ownerId: ownerObjectId, projectId: projectObjectId, isDeleted: false },
            { $set: { isDeleted: true, deletedAt: now } },
            { session },
          )
          .exec();

        if (activeTaskIds.length > 0) {
          await this.taskCommentModel
            .updateMany(
              {
                ownerId: ownerObjectId,
                taskId: { $in: activeTaskIds },
                isDeleted: false,
              },
              { $set: { isDeleted: true, deletedAt: now } },
              { session },
            )
            .exec();
        }
      });
    } finally {
      await session.endSession();
    }

    return { key: 'PROJECT_DELETED' };
  }

  async restore(ownerId: string, projectId: string): Promise<{ key: string }> {
    const ownerObjectId = this.toObjectId(ownerId);
    const projectObjectId = this.toObjectId(projectId);

    /**
     * Restore behavior for projects:
     * - restores only the project record
     * - tasks/comments are not auto-restored to avoid unexpected bulk recovery
     */
    const result = await this.projectModel
      .updateOne(
        { _id: projectObjectId, ownerId: ownerObjectId, isDeleted: true },
        { $set: { isDeleted: false, deletedAt: null } },
      )
      .exec();

    if (result.matchedCount === 0) {
      throw new AppException('PROJECT_NOT_FOUND', HttpStatus.NOT_FOUND);
    }

    return { key: 'PROJECT_RESTORED' };
  }

  async assertActiveProjectOwned(
    ownerId: string,
    projectId: string,
    session?: ClientSession,
  ): Promise<void> {
    const ownerObjectId = this.toObjectId(ownerId);
    const projectObjectId = this.toObjectId(projectId);

    const exists = await this.projectModel
      .exists({ _id: projectObjectId, ownerId: ownerObjectId, isDeleted: false })
      .session(session ?? null)
      .lean()
      .exec();

    if (!exists) {
      throw new AppException('PROJECT_NOT_FOUND', HttpStatus.NOT_FOUND);
    }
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
