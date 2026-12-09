import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { CommonStatus } from '@prisma/client';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { paginateQuery } from '../../shared/pagination';
import { SseService } from '../../shared/sse/sse.service';

@Injectable()
export class ImMessageService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly sseService?: SseService,
  ) {}

  // ================= Sensitive Word Filter =================

  async findSensitiveWords(query: any) {
    const where: any = {};
    if (query?.word) where.word = { contains: query.word };
    if (query?.status) where.status = query.status;

    return paginateQuery(this.prisma, 'imSensitiveWord', query || {}, {
      where,
      orderBy: { id: 'desc' },
    });
  }

  async createSensitiveWord(data: any) {
    const dup = await this.prisma.imSensitiveWord.findUnique({
      where: { word: data.word },
    });
    if (dup) throw new BadRequestException(`敏感词 [${data.word}] 已存在`);

    return this.prisma.imSensitiveWord.create({ data });
  }

  async updateSensitiveWord(id: number, data: any) {
    const existing = await this.prisma.imSensitiveWord.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('敏感词不存在');
    return this.prisma.imSensitiveWord.update({ where: { id }, data });
  }

  async removeSensitiveWord(id: number) {
    const existing = await this.prisma.imSensitiveWord.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('敏感词不存在');
    return this.prisma.imSensitiveWord.delete({ where: { id } });
  }

  async filterSensitiveContent(content: string): Promise<string> {
    if (!content) return content;
    const words = await this.prisma.imSensitiveWord.findMany({
      where: { status: CommonStatus.ENABLE },
      select: { word: true, replaceTo: true },
    });
    let filtered = content;
    for (const item of words) {
      if (item.word && filtered.includes(item.word)) {
        filtered = filtered.split(item.word).join(item.replaceTo || '***');
      }
    }
    return filtered;
  }

  // ================= Private Message =================

  async sendPrivateMessage(
    fromUserId: number,
    data: {
      toUserId: number;
      msgType?: number;
      content: string;
      extra?: Record<string, any>;
    },
  ) {
    if (fromUserId === data.toUserId) {
      throw new BadRequestException('不能给自己发送单聊消息');
    }

    const receiverFriendRecord = await this.prisma.imFriend.findUnique({
      where: {
        userId_friendUserId: {
          userId: data.toUserId,
          friendUserId: fromUserId,
        },
      },
    });
    if (receiverFriendRecord?.blocked) {
      throw new ForbiddenException('对方已将您拉黑，消息发送失败');
    }

    const safeContent = await this.filterSensitiveContent(data.content);

    const msg = await this.prisma.imPrivateMessage.create({
      data: {
        fromUserId,
        toUserId: data.toUserId,
        msgType: data.msgType ?? 1,
        content: safeContent,
        extra: data.extra ?? undefined,
      },
    });

    this.sseService?.sendToUser(data.toUserId, 'im_private_message', msg, 2);
    return msg;
  }

  async findPrivateMessages(userId: number, query: any) {
    const peerUserId = Number(query.peerUserId);
    return paginateQuery(this.prisma, 'imPrivateMessage', query || {}, {
      where: {
        OR: [
          { fromUserId: userId, toUserId: peerUserId },
          { fromUserId: peerUserId, toUserId: userId },
        ],
      },
      orderBy: { id: 'desc' },
    });
  }

  async recallPrivateMessage(userId: number, id: number) {
    const msg = await this.prisma.imPrivateMessage.findUnique({ where: { id } });
    if (!msg) throw new NotFoundException('消息不存在');
    if (msg.fromUserId !== userId) {
      throw new ForbiddenException('只能撤回自己发送的消息');
    }
    if (msg.recalled) return msg;

    return this.prisma.imPrivateMessage.update({
      where: { id },
      data: {
        recalled: true,
        recalledAt: new Date(),
        content: '[该消息已撤回]',
      },
    });
  }

  // ================= Group Message =================

  async sendGroupMessage(
    fromUserId: number,
    data: {
      groupId: number;
      msgType?: number;
      content: string;
      extra?: Record<string, any>;
    },
  ) {
    const group = await this.prisma.imGroup.findUnique({
      where: { id: data.groupId },
    });
    if (!group || group.status !== 1) {
      throw new NotFoundException('群组不存在或已解散');
    }

    const member = await this.prisma.imGroupMember.findUnique({
      where: { groupId_userId: { groupId: data.groupId, userId: fromUserId } },
    });
    if (!member) {
      throw new ForbiddenException('您不是该群成员，无法发送消息');
    }
    if (group.mutedAll && member.role < 1) {
      throw new ForbiddenException('当前群组全员禁言中');
    }
    if (
      member.muted &&
      (!member.muteUntil || member.muteUntil.getTime() > Date.now())
    ) {
      throw new ForbiddenException('您已被管理员禁言，暂时无法发言');
    }

    const safeContent = await this.filterSensitiveContent(data.content);

    const msg = await this.prisma.imGroupMessage.create({
      data: {
        groupId: data.groupId,
        fromUserId,
        msgType: data.msgType ?? 1,
        content: safeContent,
        extra: data.extra ?? undefined,
      },
    });

    const members = await this.prisma.imGroupMember.findMany({
      where: { groupId: data.groupId },
      select: { userId: true },
    });
    for (const m of members) {
      if (m.userId !== fromUserId) {
        this.sseService?.sendToUser(m.userId, 'im_group_message', msg, 2);
      }
    }

    return msg;
  }

  async findGroupMessages(userId: number, query: any) {
    const groupId = Number(query.groupId);
    const member = await this.prisma.imGroupMember.findUnique({
      where: { groupId_userId: { groupId, userId } },
    });
    if (!member) {
      throw new ForbiddenException('您不是该群成员');
    }

    return paginateQuery(this.prisma, 'imGroupMessage', query || {}, {
      where: { groupId },
      orderBy: { id: 'desc' },
    });
  }

  async recallGroupMessage(userId: number, id: number) {
    const msg = await this.prisma.imGroupMessage.findUnique({ where: { id } });
    if (!msg) throw new NotFoundException('群消息不存在');
    if (msg.fromUserId !== userId) {
      throw new ForbiddenException('只能撤回自己发送的消息');
    }
    if (msg.recalled) return msg;

    return this.prisma.imGroupMessage.update({
      where: { id },
      data: {
        recalled: true,
        recalledAt: new Date(),
        content: '[该消息已撤回]',
      },
    });
  }

  // ================= Conversation Read & Statistics =================

  async markConversationRead(
    userId: number,
    conversationType: number,
    targetId: number,
    lastReadMsgId: number,
  ) {
    return this.prisma.imConversationRead.upsert({
      where: {
        userId_conversationType_targetId: {
          userId,
          conversationType,
          targetId,
        },
      },
      update: { lastReadMsgId },
      create: {
        userId,
        conversationType,
        targetId,
        lastReadMsgId,
      },
    });
  }

  async findMyConversationReads(userId: number) {
    return this.prisma.imConversationRead.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async getStatisticsSummary() {
    const [groupCount, privateMsgCount, groupMsgCount, sensitiveWordCount] =
      await Promise.all([
        this.prisma.imGroup.count({ where: { status: 1 } }),
        this.prisma.imPrivateMessage.count(),
        this.prisma.imGroupMessage.count(),
        this.prisma.imSensitiveWord.count(),
      ]);

    return {
      groupCount,
      privateMsgCount,
      groupMsgCount,
      sensitiveWordCount,
    };
  }
}
