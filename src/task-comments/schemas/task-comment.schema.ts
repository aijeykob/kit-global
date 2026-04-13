import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type TaskCommentDocument = HydratedDocument<TaskComment>;

@Schema({ timestamps: true, collection: 'task_comments' })
export class TaskComment {
  @Prop({ required: true, index: true })
  ownerId: string;

  @Prop({ required: true, index: true })
  taskId: string;

  @Prop({ required: true, trim: true })
  content: string;

  @Prop({ required: true, default: false })
  isDeleted: boolean;

  @Prop({ type: Date, default: null })
  deletedAt?: Date | null;
}

export const TaskCommentSchema = SchemaFactory.createForClass(TaskComment);

TaskCommentSchema.index({ ownerId: 1, taskId: 1, isDeleted: 1, createdAt: -1 });
