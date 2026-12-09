import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../shared/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../shared/guards/permissions.guard';
import { RequirePermissions } from '../../shared/decorators/require-permissions.decorator';
import {
  CreatePmsIterationDto,
  CreatePmsKnowledgeDocDto,
  CreatePmsKnowledgeLibraryDto,
  CreatePmsProjectDto,
  CreatePmsWorkItemDto,
  PmsIterationStatusDto,
  PmsKnowledgeDocQueryDto,
  PmsProjectMemberDto,
  PmsProjectQueryDto,
  PmsWorkItemQueryDto,
  PmsWorkItemStatusDto,
  PmsWorkLogDto,
  UpdatePmsKnowledgeDocDto,
  UpdatePmsProjectDto,
} from './dto/pms.dto';
import { PmsService } from './pms.service';

@ApiTags('PMS - 项目管理与团队知识库')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('pms')
export class PmsController {
  constructor(private readonly service: PmsService) {}

  // ---- Project & Members ----
  @Get('project/page')
  @RequirePermissions('pms:project:query')
  @ApiOperation({ summary: '分页查询项目列表' })
  projectPage(@Query() query: PmsProjectQueryDto) {
    return this.service.findProjects(query);
  }

  @Get('project/:id/members')
  @RequirePermissions('pms:project:query')
  @ApiOperation({ summary: '获取项目成员列表' })
  projectMembers(@Param('id', ParseIntPipe) id: number) {
    return this.service.findProjectMembers(id);
  }

  @Post('project/:id/members')
  @RequirePermissions('pms:project:update')
  @ApiOperation({ summary: '添加或调整项目成员' })
  addMember(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: PmsProjectMemberDto,
  ) {
    return this.service.addProjectMember(id, body.userId, body.role);
  }

  @Get('project/:id')
  @RequirePermissions('pms:project:query')
  @ApiOperation({ summary: '获取项目详情' })
  projectOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOneProject(id);
  }

  @Post('project')
  @RequirePermissions('pms:project:create')
  @ApiOperation({ summary: '创建项目（自动加创建人为负责人）' })
  createProject(@Req() req: any, @Body() body: CreatePmsProjectDto) {
    return this.service.createProject(req.user.id, body);
  }

  @Put('project/:id')
  @RequirePermissions('pms:project:update')
  @ApiOperation({ summary: '更新项目' })
  updateProject(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdatePmsProjectDto,
  ) {
    return this.service.updateProject(id, body);
  }

  // ---- Iteration & WorkItem & WorkLog ----
  @Get('iteration/list')
  @RequirePermissions('pms:iteration:query')
  @ApiOperation({ summary: '获取项目迭代列表' })
  iterations(@Query('projectId', ParseIntPipe) projectId: number) {
    return this.service.findIterations(projectId);
  }

  @Post('iteration')
  @RequirePermissions('pms:iteration:create')
  @ApiOperation({ summary: '创建项目迭代' })
  createIteration(@Body() body: CreatePmsIterationDto) {
    return this.service.createIteration(body);
  }

  @Put('iteration/:id/status')
  @RequirePermissions('pms:iteration:update')
  @ApiOperation({ summary: '更新迭代状态（规划/进行中/已完成）' })
  updateIterationStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: PmsIterationStatusDto,
  ) {
    return this.service.updateIterationStatus(id, body.status);
  }

  @Get('work-item/page')
  @RequirePermissions('pms:work-item:query')
  @ApiOperation({ summary: '分页查询需求/任务/缺陷工作项' })
  workItems(@Query() query: PmsWorkItemQueryDto) {
    return this.service.findWorkItems(query);
  }

  @Post('work-item')
  @RequirePermissions('pms:work-item:create')
  @ApiOperation({ summary: '创建工作项' })
  createWorkItem(@Req() req: any, @Body() body: CreatePmsWorkItemDto) {
    return this.service.createWorkItem(req.user.id, body);
  }

  @Put('work-item/:id/status')
  @RequirePermissions('pms:work-item:update')
  @ApiOperation({ summary: '流转工作项状态并重算项目总进度' })
  updateWorkItemStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: PmsWorkItemStatusDto,
  ) {
    return this.service.updateWorkItemStatus(id, body.status);
  }

  @Post('work-item/:id/work-log')
  @ApiOperation({ summary: '登记工作项实际消耗工时' })
  logWorkHours(
    @Req() req: any,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: PmsWorkLogDto,
  ) {
    return this.service.logWorkHours(req.user.id, id, body.hours, body.content);
  }

  // ---- Knowledge Library & Document ----
  @Get('knowledge/library/list')
  @ApiOperation({ summary: '获取团队知识库空间列表' })
  libraries() {
    return this.service.findLibraries();
  }

  @Post('knowledge/library')
  @RequirePermissions('pms:knowledge:create')
  @ApiOperation({ summary: '创建团队知识库空间' })
  createLibrary(@Req() req: any, @Body() body: CreatePmsKnowledgeLibraryDto) {
    return this.service.createLibrary(req.user.id, body);
  }

  @Get('knowledge/doc/recycle-page')
  @ApiOperation({ summary: '分页查询知识文档回收站' })
  recycleDocs(@Query() query: PmsKnowledgeDocQueryDto) {
    return this.service.findDocs(query, true);
  }

  @Get('knowledge/doc/page')
  @ApiOperation({ summary: '分页查询知识文档' })
  docs(@Query() query: PmsKnowledgeDocQueryDto) {
    return this.service.findDocs(query, false);
  }

  @Get('knowledge/doc/:id')
  @ApiOperation({ summary: '阅读知识文档并累加浏览次数' })
  docOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOneDoc(id);
  }

  @Post('knowledge/doc')
  @ApiOperation({ summary: '创建团队知识文档' })
  createDoc(@Req() req: any, @Body() body: CreatePmsKnowledgeDocDto) {
    return this.service.createDoc(req.user.id, body);
  }

  @Put('knowledge/doc/:id/like')
  @ApiOperation({ summary: '点赞知识文档' })
  likeDoc(@Param('id', ParseIntPipe) id: number) {
    return this.service.likeDoc(id);
  }

  @Put('knowledge/doc/:id/restore')
  @ApiOperation({ summary: '从回收站恢复知识文档' })
  restoreDoc(@Param('id', ParseIntPipe) id: number) {
    return this.service.restoreDoc(id);
  }

  @Put('knowledge/doc/:id')
  @ApiOperation({ summary: '更新知识文档' })
  updateDoc(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdatePmsKnowledgeDocDto,
  ) {
    return this.service.updateDoc(id, body);
  }

  @Delete('knowledge/doc/:id/purge')
  @RequirePermissions('pms:knowledge:delete')
  @ApiOperation({ summary: '彻底销毁知识文档' })
  purgeDoc(@Param('id', ParseIntPipe) id: number) {
    return this.service.purgeDoc(id);
  }

  @Delete('knowledge/doc/:id')
  @ApiOperation({ summary: '将知识文档移入回收站' })
  softDeleteDoc(@Param('id', ParseIntPipe) id: number) {
    return this.service.softDeleteDoc(id);
  }

  // ---- Workbench ----
  @Get('workbench/summary')
  @ApiOperation({ summary: '获取 PMS 项目工作台进度与工时统计' })
  workbench(@Query('projectId') projectId?: string) {
    return this.service.getProjectWorkbench(
      projectId ? Number(projectId) : undefined,
    );
  }
}
