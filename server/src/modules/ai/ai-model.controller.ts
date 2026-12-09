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
  AiApiKeyQueryDto,
  AiChatRoleQueryDto,
  AiModelQueryDto,
  CreateAiApiKeyDto,
  CreateAiChatRoleDto,
  CreateAiModelDto,
  UpdateAiApiKeyDto,
  UpdateAiChatRoleDto,
  UpdateAiModelDto,
} from './dto/ai.dto';
import { AiModelService } from './ai-model.service';

@ApiTags('AI - API 密钥管理')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('ai/api-key')
export class AiApiKeyController {
  constructor(private readonly service: AiModelService) {}

  @Get('simple-list')
  @ApiOperation({ summary: '获取启用的 API Key 精简列表' })
  async simpleList() {
    return this.service.findSimpleApiKeys();
  }

  @Get('page')
  @RequirePermissions('ai:api-key:query')
  @ApiOperation({ summary: '分页查询 API Key（密钥已脱敏）' })
  async page(@Query() query: AiApiKeyQueryDto) {
    return this.service.findAllApiKeys(query);
  }

  @Get(':id')
  @RequirePermissions('ai:api-key:query')
  @ApiOperation({ summary: '获取 API Key 详情（密钥已脱敏）' })
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOneApiKey(id);
  }

  @Post()
  @RequirePermissions('ai:api-key:create')
  @Log({ module: 'AI密钥', type: 'CREATE', description: '创建 API Key' })
  @ApiOperation({ summary: '创建 API Key' })
  async create(@Body() body: CreateAiApiKeyDto) {
    return this.service.createApiKey(body);
  }

  @Put(':id')
  @RequirePermissions('ai:api-key:update')
  @Log({ module: 'AI密钥', type: 'UPDATE', description: '更新 API Key' })
  @ApiOperation({ summary: '更新 API Key' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateAiApiKeyDto,
  ) {
    return this.service.updateApiKey(id, body);
  }

  @Delete(':id')
  @RequirePermissions('ai:api-key:delete')
  @Log({ module: 'AI密钥', type: 'DELETE', description: '删除 API Key' })
  @ApiOperation({ summary: '删除 API Key' })
  async remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeApiKey(id);
  }
}

@ApiTags('AI - 模型配置')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('ai/model')
export class AiModelController {
  constructor(private readonly service: AiModelService) {}

  @Get('simple-list')
  @ApiOperation({ summary: '获取启用的模型精简列表' })
  async simpleList(@Query('type') type?: string) {
    return this.service.findSimpleModels(type ? Number(type) : undefined);
  }

  @Get('page')
  @RequirePermissions('ai:model:query')
  @ApiOperation({ summary: '分页查询 AI 模型' })
  async page(@Query() query: AiModelQueryDto) {
    return this.service.findAllModels(query);
  }

  @Get(':id')
  @RequirePermissions('ai:model:query')
  @ApiOperation({ summary: '获取 AI 模型详情' })
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOneModel(id);
  }

  @Post()
  @RequirePermissions('ai:model:create')
  @Log({ module: 'AI模型', type: 'CREATE', description: '创建 AI 模型' })
  @ApiOperation({ summary: '创建 AI 模型' })
  async create(@Body() body: CreateAiModelDto) {
    return this.service.createModel(body);
  }

  @Put(':id')
  @RequirePermissions('ai:model:update')
  @Log({ module: 'AI模型', type: 'UPDATE', description: '更新 AI 模型' })
  @ApiOperation({ summary: '更新 AI 模型' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateAiModelDto,
  ) {
    return this.service.updateModel(id, body);
  }

  @Delete(':id')
  @RequirePermissions('ai:model:delete')
  @Log({ module: 'AI模型', type: 'DELETE', description: '删除 AI 模型' })
  @ApiOperation({ summary: '删除 AI 模型' })
  async remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeModel(id);
  }
}

@ApiTags('AI - 聊天角色')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('ai/chat/role')
export class AiChatRoleController {
  constructor(private readonly service: AiModelService) {}

  @Get('category-list')
  @ApiOperation({ summary: '获取聊天角色分类列表' })
  async categoryList() {
    return this.service.findChatRoleCategories();
  }

  @Get('my-page')
  @ApiOperation({ summary: '分页查询我可用的聊天角色（含公开角色）' })
  async myPage(@Req() req: any, @Query() query: AiChatRoleQueryDto) {
    return this.service.findMyChatRoles(req.user.id, query);
  }

  @Get('page')
  @RequirePermissions('ai:chat-role:query')
  @ApiOperation({ summary: '管理端分页查询聊天角色' })
  async page(@Query() query: AiChatRoleQueryDto) {
    return this.service.findAllChatRoles(query);
  }

  @Get(':id')
  @ApiOperation({ summary: '获取聊天角色详情' })
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOneChatRole(id);
  }

  @Post()
  @RequirePermissions('ai:chat-role:create')
  @Log({ module: 'AI角色', type: 'CREATE', description: '创建聊天角色' })
  @ApiOperation({ summary: '创建聊天角色' })
  async create(@Req() req: any, @Body() body: CreateAiChatRoleDto) {
    return this.service.createChatRole(req.user.id, body);
  }

  @Put(':id')
  @RequirePermissions('ai:chat-role:update')
  @Log({ module: 'AI角色', type: 'UPDATE', description: '更新聊天角色' })
  @ApiOperation({ summary: '更新聊天角色' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateAiChatRoleDto,
  ) {
    return this.service.updateChatRole(id, body);
  }

  @Delete(':id')
  @RequirePermissions('ai:chat-role:delete')
  @Log({ module: 'AI角色', type: 'DELETE', description: '删除聊天角色' })
  @ApiOperation({ summary: '删除聊天角色' })
  async remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeChatRole(id);
  }
}
