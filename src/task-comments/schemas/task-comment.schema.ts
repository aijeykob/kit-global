import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { Task } from '../../tasks/schemas/task.schema';
import { User } from '../../users/schemas/user.schema';

export type TaskCommentDocument = HydratedDocument<TaskComment>;

@Schema({ timestamps: true, collection: 'task_comments' })
export class TaskComment {
  @Prop({ type: Types.ObjectId, ref: User.name, required: true, index: true })
  ownerId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: Task.name, required: true, index: true })
  taskId: Types.ObjectId;

  @Prop({ required: true, trim: true })
  content: string;

  @Prop({ required: true, default: false })
  isDeleted: boolean;

  @Prop({ type: Date, default: null })
  deletedAt?: Date | null;
}

export const TaskCommentSchema = SchemaFactory.createForClass(TaskComment);

TaskCommentSchema.index({ ownerId: 1, taskId: 1, isDeleted: 1, createdAt: -1 });
