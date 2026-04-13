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

    return this.taskCommentModel.create({
      ownerId,
      taskId,
      content: dto.content,
      isDeleted: false,
    });
  }

  async list(ownerId: string, taskId: string) {
    await this.tasksService.assertTaskAccessible(ownerId, taskId);

    return this.taskCommentModel
      .find({ ownerId, taskId, isDeleted: false })
      .sort({ createdAt: -1 })
      .exec();
  }

  async update(
    ownerId: string,
    taskId: string,
    commentId: string,
    dto: UpdateTaskCommentDto,
  ) {
    this.assertObjectId(commentId);
    await this.tasksService.assertTaskAccessible(ownerId, taskId);

    const updated = await this.taskCommentModel
      .findOneAndUpdate(
        { _id: commentId, ownerId, taskId, isDeleted: false },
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
    this.assertObjectId(commentId);
    await this.tasksService.assertTaskAccessible(ownerId, taskId);

    const result = await this.taskCommentModel
      .updateOne(
        { _id: commentId, ownerId, taskId, isDeleted: false },
        { $set: { isDeleted: true, deletedAt: new Date() } },
      )
      .exec();

    if (result.matchedCount === 0) {
      throw new AppException('COMMENT_NOT_FOUND', HttpStatus.NOT_FOUND);
    }

    return { key: 'COMMENT_DELETED' };
  }

  async restore(ownerId: string, taskId: string, commentId: string) {
    this.assertObjectId(commentId);
    await this.tasksService.assertTaskAccessible(ownerId, taskId);

    const result = await this.taskCommentModel
      .updateOne(
        { _id: commentId, ownerId, taskId, isDeleted: true },
        { $set: { isDeleted: false, deletedAt: null } },
      )
      .exec();

    if (result.matchedCount === 0) {
      throw new AppException('COMMENT_NOT_FOUND', HttpStatus.NOT_FOUND);
    }

    return { key: 'COMMENT_RESTORED' };
  }

  private assertObjectId(id: string): void {
    if (!Types.ObjectId.isValid(id)) {
      throw new AppException('COMMON_BAD_REQUEST', HttpStatus.BAD_REQUEST, {
        reason: 'Invalid ObjectId format',
      });
    }
  }
}
