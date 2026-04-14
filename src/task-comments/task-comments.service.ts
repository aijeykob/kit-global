import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AppException } from '../common/exceptions/app.exception';
import { TasksService } from '../tasks/tasks.service';
import { CreateTaskCommentDto } from './dto/create-task-comment.dto';
import { UpdateTaskCommentDto } from './dto/update-task-comment.dto';
import {
  TaskComment,
  TaskCommentDocument,
} from './schemas/task-comment.schema';

@Injectable()
export class TaskCommentsService {
  constructor(
    @InjectModel(TaskComment.name)
    private readonly taskCommentModel: Model<TaskCommentDocument>,
    private readonly tasksService: TasksService,
  ) {}

  async create(ownerId: string, taskId: string, dto: CreateTaskCommentDto) {
    await this.tasksService.assertTaskAccessible(ownerId, taskId);
    const ownerObjectId = this.toObjectId(ownerId);
    const taskObjectId = this.toObjectId(taskId);

    return this.taskCommentModel.create({
      ownerId: ownerObjectId,
      taskId: taskObjectId,
      content: dto.content,
      isDeleted: false,
    });
  }

  async list(ownerId: string, taskId: string) {
    await this.tasksService.assertTaskAccessible(ownerId, taskId);
    const ownerObjectId = this.toObjectId(ownerId);
    const taskObjectId = this.toObjectId(taskId);

    return this.taskCommentModel
      .find({ ownerId: ownerObjectId, taskId: taskObjectId, isDeleted: false })
      .populate({ path: 'taskId', select: 'title status projectId' })
      .populate({ path: 'ownerId', select: 'email role' })
      .sort({ createdAt: -1 })
      .exec();
  }

  async update(
    ownerId: string,
    taskId: string,
    commentId: string,
    dto: UpdateTaskCommentDto,
  ) {
    const ownerObjectId = this.toObjectId(ownerId);
    const taskObjectId = this.toObjectId(taskId);
    const commentObjectId = this.toObjectId(commentId);
    await this.tasksService.assertTaskAccessible(ownerId, taskId);

    const updated = await this.taskCommentModel
      .findOneAndUpdate(
        {
          _id: commentObjectId,
          ownerId: ownerObjectId,
          taskId: taskObjectId,
          isDeleted: false,
        },
        { $set: dto },
        { new: true },
      )
      .exec();

    if (!updated) {
      throw new AppException('COMMENT_NOT_FOUND', HttpStatus.NOT_FOUND);
    }

    return updated;
  }

  async remove(ownerId: string, taskId: string, commentId: string) {
    const ownerObjectId = this.toObjectId(ownerId);
    const taskObjectId = this.toObjectId(taskId);
    const commentObjectId = this.toObjectId(commentId);
    await this.tasksService.assertTaskAccessible(ownerId, taskId);

    const result = await this.taskCommentModel
      .updateOne(
        {
          _id: commentObjectId,
          ownerId: ownerObjectId,
          taskId: taskObjectId,
          isDeleted: false,
        },
        { $set: { isDeleted: true, deletedAt: new Date() } },
      )
      .exec();

    if (result.matchedCount === 0) {
      throw new AppException('COMMENT_NOT_FOUND', HttpStatus.NOT_FOUND);
    }

    return { key: 'COMMENT_DELETED' };
  }

  async restore(ownerId: string, taskId: string, commentId: string) {
    const ownerObjectId = this.toObjectId(ownerId);
    const taskObjectId = this.toObjectId(taskId);
    const commentObjectId = this.toObjectId(commentId);

    /**
     * Restore behavior for comments:
     * - comment restore is allowed only when the parent task is active
     * - assertTaskAccessible enforces this dependency invariant
     */
    await this.tasksService.assertTaskAccessible(ownerId, taskId);

    const result = await this.taskCommentModel
      .updateOne(
        {
          _id: commentObjectId,
          ownerId: ownerObjectId,
          taskId: taskObjectId,
          isDeleted: true,
        },
        { $set: { isDeleted: false, deletedAt: null } },
      )
      .exec();

    if (result.matchedCount === 0) {
      throw new AppException('COMMENT_NOT_FOUND', HttpStatus.NOT_FOUND);
    }

    return { key: 'COMMENT_RESTORED' };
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
