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
  CreateImFriendRequestDto,
  CreateImGroupDto,
  CreateImSensitiveWordDto,
  HandleImFriendRequestDto,
  ImGroupInviteDto,
  ImGroupMessageQueryDto,
  ImGroupMuteMemberDto,
  ImPrivateMessageQueryDto,
  ImSensitiveWordQueryDto,
  MarkImConversationReadDto,
  SendImGroupMessageDto,
  SendImPrivateMessageDto,
  UpdateImFriendDto,
  UpdateImGroupDto,
  UpdateImSensitiveWordDto,
} from './dto/im.dto';
import { ImSocialService } from './im-social.service';
import { ImMessageService } from './im-message.service';

@ApiTags('IM - 好友与群组社交')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard)
@Controller('im')
export class ImSocialController {
  constructor(private readonly service: ImSocialService) {}

  @Get('friend/my-list')
  @ApiOperation({ summary: '获取我的好友列表' })
  myFriends(@Req() req: any) {
    return this.service.findMyFriends(req.user.id);
  }

  @Put('friend/update')
  @ApiOperation({ summary: '更新好友备注/置顶/免打扰/拉黑' })
  updateFriend(@Req() req: any, @Body() body: UpdateImFriendDto) {
    return this.service.updateFriend(req.user.id, body);
  }

  @Delete('friend/:friendUserId')
  @ApiOperation({ summary: '双向解除好友关系' })
  removeFriend(
    @Req() req: any,
    @Param('friendUserId', ParseIntPipe) friendUserId: number,
  ) {
    return this.service.removeFriend(req.user.id, friendUserId);
  }

  @Get('friend-request/my-list')
  @ApiOperation({ summary: '获取我的好友申请列表' })
  friendRequests(@Req() req: any) {
    return this.service.findMyFriendRequests(req.user.id);
  }

  @Post('friend-request')
  @ApiOperation({ summary: '发起好友申请' })
  sendFriendRequest(
    @Req() req: any,
    @Body() body: CreateImFriendRequestDto,
  ) {
    return this.service.sendFriendRequest(
      req.user.id,
      body.toUserId,
      body.message,
    );
  }

  @Put('friend-request/:id/handle')
  @ApiOperation({ summary: '处理好友申请（同意后双向加好友）' })
  handleFriendRequest(
    @Req() req: any,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: HandleImFriendRequestDto,
  ) {
    return this.service.handleFriendRequest(req.user.id, id, body.approved);
  }

  @Get('group/my-list')
  @ApiOperation({ summary: '获取我加入的群组列表' })
  myGroups(@Req() req: any) {
    return this.service.findMyGroups(req.user.id);
  }

  @Post('group')
  @ApiOperation({ summary: '创建群聊' })
  createGroup(@Req() req: any, @Body() body: CreateImGroupDto) {
    return this.service.createGroup(req.user.id, body);
  }

  @Get('group/:id')
  @ApiOperation({ summary: '获取群组详情及成员列表' })
  groupDetail(@Param('id', ParseIntPipe) id: number) {
    return this.service.findGroupDetail(id);
  }

  @Put('group/:id')
  @ApiOperation({ summary: '更新群名称/公告/全员禁言' })
  updateGroup(
    @Req() req: any,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateImGroupDto,
  ) {
    return this.service.updateGroup(req.user.id, id, body);
  }

  @Post('group/:id/invite')
  @ApiOperation({ summary: '邀请成员加入群聊' })
  invite(
    @Req() req: any,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: ImGroupInviteDto,
  ) {
    return this.service.inviteMembers(req.user.id, id, body.userIds);
  }

  @Put('group/:id/mute-member')
  @ApiOperation({ summary: '禁言或解除禁言群成员' })
  muteMember(
    @Req() req: any,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: ImGroupMuteMemberDto,
  ) {
    return this.service.muteMember(
      req.user.id,
      id,
      body.userId,
      body.muted,
      body.minutes,
    );
  }

  @Post('group/:id/quit')
  @ApiOperation({ summary: '退出群聊' })
  quitGroup(@Req() req: any, @Param('id', ParseIntPipe) id: number) {
    return this.service.quitGroup(req.user.id, id);
  }

  @Delete('group/:id')
  @ApiOperation({ summary: '解散群聊（仅群主）' })
  dismissGroup(@Req() req: any, @Param('id', ParseIntPipe) id: number) {
    return this.service.dismissGroup(req.user.id, id);
  }
}

@ApiTags('IM - 消息/已读游标与敏感词管理')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('im')
export class ImMessageController {
  constructor(private readonly service: ImMessageService) {}

  @Get('message/private/page')
  @ApiOperation({ summary: '分页查询单聊历史消息' })
  privatePage(@Req() req: any, @Query() query: ImPrivateMessageQueryDto) {
    return this.service.findPrivateMessages(req.user.id, query);
  }

  @Post('message/private/send')
  @ApiOperation({ summary: '发送单聊消息（敏感词过滤 + SSE 实时推送）' })
  sendPrivate(@Req() req: any, @Body() body: SendImPrivateMessageDto) {
    return this.service.sendPrivateMessage(req.user.id, body);
  }

  @Put('message/private/:id/recall')
  @ApiOperation({ summary: '撤回单聊消息' })
  recallPrivate(@Req() req: any, @Param('id', ParseIntPipe) id: number) {
    return this.service.recallPrivateMessage(req.user.id, id);
  }

  @Get('message/group/page')
  @ApiOperation({ summary: '分页查询群聊历史消息' })
  groupPage(@Req() req: any, @Query() query: ImGroupMessageQueryDto) {
    return this.service.findGroupMessages(req.user.id, query);
  }

  @Post('message/group/send')
  @ApiOperation({ summary: '发送群聊消息（禁言校验 + 敏感词过滤 + SSE 推送）' })
  sendGroup(@Req() req: any, @Body() body: SendImGroupMessageDto) {
    return this.service.sendGroupMessage(req.user.id, body);
  }

  @Put('message/group/:id/recall')
  @ApiOperation({ summary: '撤回群聊消息' })
  recallGroup(@Req() req: any, @Param('id', ParseIntPipe) id: number) {
    return this.service.recallGroupMessage(req.user.id, id);
  }

  @Get('conversation/reads')
  @ApiOperation({ summary: '获取我的会话已读游标列表' })
  reads(@Req() req: any) {
    return this.service.findMyConversationReads(req.user.id);
  }

  @Put('conversation/read')
  @ApiOperation({ summary: '更新会话已读消息游标' })
  markRead(@Req() req: any, @Body() body: MarkImConversationReadDto) {
    return this.service.markConversationRead(
      req.user.id,
      body.conversationType,
      body.targetId,
      body.lastReadMsgId,
    );
  }

  @Get('sensitive-word/page')
  @RequirePermissions('im:sensitive-word:query')
  @ApiOperation({ summary: '分页查询 IM 敏感词' })
  sensitiveWordPage(@Query() query: ImSensitiveWordQueryDto) {
    return this.service.findSensitiveWords(query);
  }

  @Post('sensitive-word')
  @RequirePermissions('im:sensitive-word:create')
  @ApiOperation({ summary: '创建 IM 敏感词' })
  createSensitiveWord(@Body() body: CreateImSensitiveWordDto) {
    return this.service.createSensitiveWord(body);
  }

  @Put('sensitive-word/:id')
  @RequirePermissions('im:sensitive-word:update')
  @ApiOperation({ summary: '更新 IM 敏感词' })
  updateSensitiveWord(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateImSensitiveWordDto,
  ) {
    return this.service.updateSensitiveWord(id, body);
  }

  @Delete('sensitive-word/:id')
  @RequirePermissions('im:sensitive-word:delete')
  @ApiOperation({ summary: '删除 IM 敏感词' })
  removeSensitiveWord(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeSensitiveWord(id);
  }

  @Get('statistics/summary')
  @RequirePermissions('im:statistics:query')
  @ApiOperation({ summary: '获取 IM 群组、消息量与敏感词统计概览' })
  statisticsSummary() {
    return this.service.getStatisticsSummary();
  }
}
