import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AppException } from '../common/exceptions/app.exception';
import { CreateProjectDto } from './dto/create-project.dto';
import { ListProjectsDto } from './dto/list-projects.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { Project, ProjectDocument } from './schemas/project.schema';

@Injectable()
export class ProjectsService {
  constructor(
    @InjectModel(Project.name)
    private readonly projectModel: Model<ProjectDocument>,
  ) {}

  async create(
    ownerId: string,
    dto: CreateProjectDto,
  ): Promise<ProjectDocument> {
    const project = await this.projectModel.create({
      ownerId,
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
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {
      ownerId,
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
    this.assertObjectId(projectId);

    const project = await this.projectModel
      .findOne({ _id: projectId, ownerId, isDeleted: false })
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
    this.assertObjectId(projectId);

    const project = await this.projectModel
      .findOneAndUpdate(
        { _id: projectId, ownerId, isDeleted: false },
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
    this.assertObjectId(projectId);

    const result = await this.projectModel
      .updateOne(
        { _id: projectId, ownerId, isDeleted: false },
        { $set: { isDeleted: true, deletedAt: new Date() } },
      )
      .exec();

    if (result.matchedCount === 0) {
      throw new AppException('PROJECT_NOT_FOUND', HttpStatus.NOT_FOUND);
    }

    return { key: 'PROJECT_DELETED' };
  }

  async restore(ownerId: string, projectId: string): Promise<{ key: string }> {
    this.assertObjectId(projectId);

    const result = await this.projectModel
      .updateOne(
        { _id: projectId, ownerId, isDeleted: true },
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
  ): Promise<void> {
    this.assertObjectId(projectId);

    const exists = await this.projectModel
      .exists({ _id: projectId, ownerId, isDeleted: false })
      .lean()
      .exec();

    if (!exists) {
      throw new AppException('PROJECT_NOT_FOUND', HttpStatus.NOT_FOUND);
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
