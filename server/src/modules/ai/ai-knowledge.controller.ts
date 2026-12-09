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
import { Log } from '../../shared/decorators/log.decorator';
import {
  AiKnowledgeDocumentQueryDto,
  AiKnowledgeQueryDto,
  AiKnowledgeSegmentQueryDto,
  CreateAiDocumentDto,
  CreateAiKnowledgeDto,
  CreateAiSegmentDto,
  SearchAiKnowledgeDto,
  UpdateAiDocumentStatusDto,
  UpdateAiKnowledgeDto,
  UpdateAiSegmentDto,
} from './dto/ai.dto';
import { AiKnowledgeService } from './ai-knowledge.service';

@ApiTags('AI - 知识库')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('ai/knowledge')
export class AiKnowledgeController {
  constructor(private readonly service: AiKnowledgeService) {}

  @Get('simple-list')
  @ApiOperation({ summary: '获取启用的知识库精简列表' })
  async simpleList() {
    return this.service.findSimpleKnowledge();
  }

  @Get('page')
  @RequirePermissions('ai:knowledge:query')
  @ApiOperation({ summary: '分页查询知识库' })
  async page(@Query() query: AiKnowledgeQueryDto) {
    return this.service.findAllKnowledge(query);
  }

  @Get(':id')
  @RequirePermissions('ai:knowledge:query')
  @ApiOperation({ summary: '获取知识库详情' })
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOneKnowledge(id);
  }

  @Post()
  @RequirePermissions('ai:knowledge:create')
  @Log({ module: 'AI知识库', type: 'CREATE', description: '创建知识库' })
  @ApiOperation({ summary: '创建知识库' })
  async create(@Req() req: any, @Body() body: CreateAiKnowledgeDto) {
    return this.service.createKnowledge(req.user.id, body);
  }

  @Put(':id')
  @RequirePermissions('ai:knowledge:update')
  @Log({ module: 'AI知识库', type: 'UPDATE', description: '更新知识库' })
  @ApiOperation({ summary: '更新知识库' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateAiKnowledgeDto,
  ) {
    return this.service.updateKnowledge(id, body);
  }

  @Delete(':id')
  @RequirePermissions('ai:knowledge:delete')
  @Log({ module: 'AI知识库', type: 'DELETE', description: '删除知识库' })
  @ApiOperation({ summary: '删除知识库' })
  async remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeKnowledge(id);
  }
}

@ApiTags('AI - 知识库文档')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('ai/knowledge/document')
export class AiKnowledgeDocumentController {
  constructor(private readonly service: AiKnowledgeService) {}

  @Get('page')
  @RequirePermissions('ai:knowledge:query')
  @ApiOperation({ summary: '分页查询知识库文档' })
  async page(@Query() query: AiKnowledgeDocumentQueryDto) {
    return this.service.findDocuments(query);
  }

  @Post()
  @RequirePermissions('ai:knowledge:create')
  @Log({ module: 'AI知识库文档', type: 'CREATE', description: '上传并切片文档' })
  @ApiOperation({ summary: '创建知识库文档（自动文本切片）' })
  async create(@Body() body: CreateAiDocumentDto) {
    return this.service.createDocument(body);
  }

  @Put(':id/status')
  @RequirePermissions('ai:knowledge:update')
  @ApiOperation({ summary: '更新文档与分片启用状态' })
  async updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateAiDocumentStatusDto,
  ) {
    return this.service.updateDocumentStatus(id, body.status);
  }

  @Delete(':id')
  @RequirePermissions('ai:knowledge:delete')
  @ApiOperation({ summary: '删除知识库文档' })
  async remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeDocument(id);
  }
}

@ApiTags('AI - 知识库分段与检索')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('ai/knowledge/segment')
export class AiKnowledgeSegmentController {
  constructor(private readonly service: AiKnowledgeService) {}

  @Get('page')
  @RequirePermissions('ai:knowledge:query')
  @ApiOperation({ summary: '分页查询知识库分段' })
  async page(@Query() query: AiKnowledgeSegmentQueryDto) {
    return this.service.findSegments(query);
  }

  @Post('search')
  @RequirePermissions('ai:knowledge:query')
  @ApiOperation({ summary: '知识库片段检索召回测试' })
  async search(@Body() body: SearchAiKnowledgeDto) {
    return this.service.retrieveSegments(
      body.knowledgeId,
      body.content,
      body.topK,
    );
  }

  @Post()
  @RequirePermissions('ai:knowledge:create')
  @ApiOperation({ summary: '新增知识库分段' })
  async create(@Body() body: CreateAiSegmentDto) {
    return this.service.createSegment(body);
  }

  @Put(':id')
  @RequirePermissions('ai:knowledge:update')
  @ApiOperation({ summary: '更新知识库分段' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateAiSegmentDto,
  ) {
    return this.service.updateSegment(id, body);
  }

  @Delete(':id')
  @RequirePermissions('ai:knowledge:delete')
  @ApiOperation({ summary: '删除知识库分段' })
  async remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeSegment(id);
  }
}
