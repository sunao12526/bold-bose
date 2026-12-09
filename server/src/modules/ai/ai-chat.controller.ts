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
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { JwtAuthGuard } from '../../shared/guards/jwt-auth.guard';
import { Keep } from '../../shared/decorators/keep.decorator';
import {
  CreateAiConversationDto,
  SendAiChatMessageDto,
  UpdateAiConversationDto,
} from './dto/ai.dto';
import { AiChatService } from './ai-chat.service';

@ApiTags('AI - 聊天对话会话')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard)
@Controller('ai/chat/conversation')
export class AiChatConversationController {
  constructor(private readonly chatService: AiChatService) {}

  @Post('create-my')
  @ApiOperation({ summary: '创建我的对话会话' })
  async createMy(@Req() req: any, @Body() body: CreateAiConversationDto) {
    return this.chatService.createConversation(req.user.id, body);
  }

  @Put('update-my')
  @ApiOperation({ summary: '更新我的对话会话（标题/置顶/模型/知识库）' })
  async updateMy(@Req() req: any, @Body() body: UpdateAiConversationDto) {
    return this.chatService.updateMyConversation(req.user.id, body);
  }

  @Get('my-list')
  @ApiOperation({ summary: '获取我的对话会话列表' })
  async myList(@Req() req: any) {
    return this.chatService.findMyConversations(req.user.id);
  }

  @Delete('delete-my/:id')
  @ApiOperation({ summary: '删除我的对话会话' })
  async deleteMy(@Req() req: any, @Param('id', ParseIntPipe) id: number) {
    return this.chatService.deleteMyConversation(req.user.id, id);
  }

  @Get(':id')
  @ApiOperation({ summary: '获取对话会话详情' })
  async getOne(@Req() req: any, @Param('id', ParseIntPipe) id: number) {
    return this.chatService.getMyConversation(req.user.id, id);
  }
}

@ApiTags('AI - 聊天消息与 RAG 对话')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard)
@Controller('ai/chat/message')
export class AiChatMessageController {
  constructor(private readonly chatService: AiChatService) {}

  @Get('list-by-conversation-id')
  @ApiOperation({ summary: '获取指定会话的消息历史列表' })
  async listByConversation(
    @Req() req: any,
    @Query('conversationId', ParseIntPipe) conversationId: number,
  ) {
    return this.chatService.listMessages(req.user.id, conversationId);
  }

  @Delete('delete-by-conversation-id/:conversationId')
  @ApiOperation({ summary: '清空指定会话下的历史消息' })
  async clearByConversation(
    @Req() req: any,
    @Param('conversationId', ParseIntPipe) conversationId: number,
  ) {
    return this.chatService.clearMessages(req.user.id, conversationId);
  }

  @Post('send')
  @ApiOperation({ summary: '发送聊天消息（非流式，支持知识库 RAG 注入）' })
  async send(@Req() req: any, @Body() body: SendAiChatMessageDto) {
    return this.chatService.sendMessage(req.user.id, body);
  }

  @Post('send-stream')
  @Keep()
  @ApiOperation({ summary: '发送聊天消息（SSE 流式推送）' })
  async sendStream(
    @Req() req: any,
    @Body() body: SendAiChatMessageDto,
    @Res() res: Response,
  ) {
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    try {
      const result = await this.chatService.sendMessageStream(
        req.user.id,
        body,
        (chunk) => {
          res.write(`data: ${JSON.stringify({ content: chunk })}\n\n`);
        },
      );
      res.write(
        `data: ${JSON.stringify({
          done: true,
          receiveId: result.receive.id,
          segmentIds: result.receive.segmentIds ?? [],
        })}\n\n`,
      );
      res.write('data: [DONE]\n\n');
    } catch (err: any) {
      res.write(
        `data: ${JSON.stringify({ error: err?.message || '流式对话失败' })}\n\n`,
      );
    } finally {
      res.end();
    }
  }
}
