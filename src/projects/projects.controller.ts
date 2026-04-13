import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import type { JwtPayload } from '../common/interfaces/jwt-payload.interface';
import { CreateProjectDto } from './dto/create-project.dto';
import { ListProjectsDto } from './dto/list-projects.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { ProjectsService } from './projects.service';

@ApiTags('Projects')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard)
@Controller('projects')
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Post()
  @ApiOperation({ summary: 'Create project' })
  create(@CurrentUser() user: JwtPayload, @Body() dto: CreateProjectDto) {
    return this.projectsService.create(user.sub, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List current user projects' })
  list(@CurrentUser() user: JwtPayload, @Query() query: ListProjectsDto) {
    return this.projectsService.list(user.sub, query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get project by id' })
  getOne(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.projectsService.getById(user.sub, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update project' })
  update(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Body() dto: UpdateProjectDto,
  ) {
    return this.projectsService.update(user.sub, id, dto);
  }

  @Patch(':id/restore')
  @ApiOperation({ summary: 'Restore soft-deleted project' })
  restore(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.projectsService.restore(user.sub, id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Soft delete project' })
  remove(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.projectsService.remove(user.sub, id);
  }
}
