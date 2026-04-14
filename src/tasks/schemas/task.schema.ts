import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { TaskStatus } from '../../common/enums/task-status.enum';
import { TaskTag } from '../../common/enums/task-tag.enum';
import { Project } from '../../projects/schemas/project.schema';
import { User } from '../../users/schemas/user.schema';

export type TaskDocument = HydratedDocument<Task>;

@Schema({ _id: false })
export class TaskLocation {
  @Prop({ required: true, enum: ['Point'], default: 'Point' })
  type: 'Point';

  @Prop({ type: [Number], required: true })
  coordinates: [number, number];
}

const TaskLocationSchema = SchemaFactory.createForClass(TaskLocation);

@Schema({ timestamps: true, collection: 'tasks' })
export class Task {
  @Prop({ type: Types.ObjectId, ref: User.name, required: true, index: true })
  ownerId: Types.ObjectId;

  @Prop({
    type: Types.ObjectId,
    ref: Project.name,
    required: true,
    index: true,
  })
  projectId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: Task.name, default: null, index: true })
  parentTaskId?: Types.ObjectId | null;

  @Prop({ required: true, trim: true })
  title: string;

  @Prop({ default: '' })
  description?: string;

  @Prop({ required: true, enum: TaskStatus, default: TaskStatus.TODO })
  status: TaskStatus;

  @Prop({ type: [String], enum: TaskTag, default: [] })
  tags: TaskTag[];

  @Prop({ type: Date, default: null })
  deadline?: Date | null;

  @Prop({ type: TaskLocationSchema, default: null })
  location?: TaskLocation | null;

  @Prop({ required: true, default: false })
  isDeleted: boolean;

  @Prop({ type: Date, default: null })
  deletedAt?: Date | null;
}

export const TaskSchema = SchemaFactory.createForClass(Task);

TaskSchema.index({ ownerId: 1, projectId: 1, isDeleted: 1, status: 1 });
TaskSchema.index({ ownerId: 1, projectId: 1, tags: 1 });
TaskSchema.index({ ownerId: 1, projectId: 1, parentTaskId: 1, isDeleted: 1 });
TaskSchema.index({ title: 'text', description: 'text' });
TaskSchema.index({ location: '2dsphere' });
