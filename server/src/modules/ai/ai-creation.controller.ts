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
  AiImageQueryDto,
  AiWriteQueryDto,
  GenerateAiImageDto,
  GenerateAiWriteDto,
} from './dto/ai.dto';
import { AiCreationService } from './ai-creation.service';

@ApiTags('AI - 智能写作')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('ai/write')
export class AiWriteController {
  constructor(private readonly service: AiCreationService) {}

  @Get('page')
  @RequirePermissions('ai:write:query')
  @ApiOperation({ summary: '分页查询我的 AI 写作记录' })
  async page(@Req() req: any, @Query() query: AiWriteQueryDto) {
    return this.service.findWritePage(req.user.id, query);
  }

  @Post('generate')
  @Log({ module: 'AI写作', type: 'CREATE', description: '生成 AI 写作文案' })
  @ApiOperation({ summary: '生成 AI 写作或回复文案' })
  async generate(@Req() req: any, @Body() body: GenerateAiWriteDto) {
    return this.service.generateWrite(req.user.id, body);
  }

  @Delete(':id')
  @RequirePermissions('ai:write:delete')
  @ApiOperation({ summary: '删除 AI 写作记录' })
  async remove(@Req() req: any, @Param('id', ParseIntPipe) id: number) {
    return this.service.deleteWrite(req.user.id, id);
  }
}

@ApiTags('AI - 智能绘图')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('ai/image')
export class AiImageController {
  constructor(private readonly service: AiCreationService) {}

  @Get('my-page')
  @ApiOperation({ summary: '分页查询我的 AI 绘图记录' })
  async myPage(@Req() req: any, @Query() query: AiImageQueryDto) {
    return this.service.findMyImages(req.user.id, query);
  }

  @Get('public-page')
  @ApiOperation({ summary: '分页查询公开 AI 绘图画廊' })
  async publicPage(@Query() query: AiImageQueryDto) {
    return this.service.findPublicImages(query);
  }

  @Post('draw')
  @Log({ module: 'AI绘图', type: 'CREATE', description: '生成 AI 图片' })
  @ApiOperation({ summary: '发起 AI 文生图任务' })
  async draw(@Req() req: any, @Body() body: GenerateAiImageDto) {
    return this.service.drawImage(req.user.id, body);
  }

  @Put(':id/public')
  @ApiOperation({ summary: '切换绘图作品公开展示状态' })
  async togglePublic(@Req() req: any, @Param('id', ParseIntPipe) id: number) {
    return this.service.toggleImagePublic(req.user.id, id);
  }

  @Delete(':id')
  @RequirePermissions('ai:image:delete')
  @ApiOperation({ summary: '删除 AI 绘图记录' })
  async remove(@Req() req: any, @Param('id', ParseIntPipe) id: number) {
    return this.service.deleteImage(req.user.id, id);
  }
}
