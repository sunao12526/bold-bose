import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../shared/prisma/prisma.service';

@Injectable()
export class ImSocialService {
  constructor(private readonly prisma: PrismaService) {}

  // ================= Friend & Request =================

  async findMyFriends(userId: number) {
    return this.prisma.imFriend.findMany({
      where: { userId },
      orderBy: [{ pinned: 'desc' }, { id: 'desc' }],
    });
  }

  async sendFriendRequest(
    fromUserId: number,
    toUserId: number,
    message?: string,
  ) {
    if (fromUserId === toUserId) {
      throw new BadRequestException('不能添加自己为好友');
    }

    const alreadyFriend = await this.prisma.imFriend.findUnique({
      where: { userId_friendUserId: { userId: fromUserId, friendUserId: toUserId } },
    });
    if (alreadyFriend) {
      throw new BadRequestException('对方已是您的好友');
    }

    const pending = await this.prisma.imFriendRequest.findFirst({
      where: { fromUserId, toUserId, status: 0 },
    });
    if (pending) {
      throw new BadRequestException('已发送好友申请，请等待对方处理');
    }

    return this.prisma.imFriendRequest.create({
      data: {
        fromUserId,
        toUserId,
        message: message ?? '请求添加您为好友',
        status: 0,
      },
    });
  }

  async findMyFriendRequests(userId: number) {
    return this.prisma.imFriendRequest.findMany({
      where: { OR: [{ toUserId: userId }, { fromUserId: userId }] },
      orderBy: { id: 'desc' },
    });
  }

  async handleFriendRequest(
    userId: number,
    requestId: number,
    approved: boolean,
  ) {
    const reqRecord = await this.prisma.imFriendRequest.findUnique({
      where: { id: requestId },
    });
    if (!reqRecord) throw new NotFoundException('好友申请不存在');
    if (reqRecord.toUserId !== userId) {
      throw new ForbiddenException('无权处理他人的好友申请');
    }
    if (reqRecord.status !== 0) {
      throw new BadRequestException('该好友申请已处理');
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.imFriendRequest.update({
        where: { id: requestId },
        data: {
          status: approved ? 1 : 2,
          handleTime: new Date(),
        },
      });

      if (approved) {
        await tx.imFriend.upsert({
          where: {
            userId_friendUserId: {
              userId: reqRecord.fromUserId,
              friendUserId: reqRecord.toUserId,
            },
          },
          update: {},
          create: {
            userId: reqRecord.fromUserId,
            friendUserId: reqRecord.toUserId,
          },
        });
        await tx.imFriend.upsert({
          where: {
            userId_friendUserId: {
              userId: reqRecord.toUserId,
              friendUserId: reqRecord.fromUserId,
            },
          },
          update: {},
          create: {
            userId: reqRecord.toUserId,
            friendUserId: reqRecord.fromUserId,
          },
        });
      }

      return updated;
    });
  }

  async updateFriend(userId: number, data: any) {
    const relation = await this.prisma.imFriend.findUnique({
      where: {
        userId_friendUserId: {
          userId,
          friendUserId: data.friendUserId,
        },
      },
    });
    if (!relation) throw new NotFoundException('好友关系不存在');

    return this.prisma.imFriend.update({
      where: { id: relation.id },
      data: {
        ...(data.remark !== undefined ? { remark: data.remark } : {}),
        ...(data.pinned !== undefined ? { pinned: data.pinned } : {}),
        ...(data.muted !== undefined ? { muted: data.muted } : {}),
        ...(data.blocked !== undefined ? { blocked: data.blocked } : {}),
      },
    });
  }

  async removeFriend(userId: number, friendUserId: number) {
    return this.prisma.$transaction(async (tx) => {
      await tx.imFriend.deleteMany({
        where: {
          OR: [
            { userId, friendUserId },
            { userId: friendUserId, friendUserId: userId },
          ],
        },
      });
      return { deleted: true };
    });
  }

  // ================= Group & Member =================

  async createGroup(ownerUserId: number, data: any) {
    const memberIds = Array.from(
      new Set<number>([ownerUserId, ...(data.memberUserIds || [])]),
    );

    return this.prisma.$transaction(async (tx) => {
      const group = await tx.imGroup.create({
        data: {
          name: data.name,
          avatar: data.avatar ?? null,
          ownerUserId,
          notice: data.notice ?? null,
          maxMembers: data.maxMembers ?? 200,
          status: 1,
        },
      });

      await tx.imGroupMember.createMany({
        data: memberIds.map((uid) => ({
          groupId: group.id,
          userId: uid,
          role: uid === ownerUserId ? 2 : 0,
        })),
      });

      return group;
    });
  }

  async findMyGroups(userId: number) {
    const memberships = await this.prisma.imGroupMember.findMany({
      where: { userId },
      select: { groupId: true, role: true },
    });
    const groupIds = memberships.map((m) => m.groupId);
    if (groupIds.length === 0) return [];

    return this.prisma.imGroup.findMany({
      where: { id: { in: groupIds }, status: 1 },
      orderBy: { id: 'desc' },
    });
  }

  async findGroupDetail(groupId: number) {
    const group = await this.prisma.imGroup.findUnique({ where: { id: groupId } });
    if (!group || group.status !== 1) {
      throw new NotFoundException('群组不存在或已解散');
    }
    const members = await this.prisma.imGroupMember.findMany({
      where: { groupId },
      orderBy: [{ role: 'desc' }, { id: 'asc' }],
    });
    return { ...group, members };
  }

  async updateGroup(userId: number, groupId: number, data: any) {
    const group = await this.prisma.imGroup.findUnique({ where: { id: groupId } });
    if (!group || group.status !== 1) throw new NotFoundException('群组不存在');
    const member = await this.prisma.imGroupMember.findUnique({
      where: { groupId_userId: { groupId, userId } },
    });
    if (!member || member.role < 1) {
      throw new ForbiddenException('仅群主或管理员可修改群配置');
    }
    return this.prisma.imGroup.update({ where: { id: groupId }, data });
  }

  async inviteMembers(userId: number, groupId: number, userIds: number[]) {
    const group = await this.prisma.imGroup.findUnique({ where: { id: groupId } });
    if (!group || group.status !== 1) throw new NotFoundException('群组不存在');
    const actor = await this.prisma.imGroupMember.findUnique({
      where: { groupId_userId: { groupId, userId } },
    });
    if (!actor) throw new ForbiddenException('您不是该群成员');

    const currentCount = await this.prisma.imGroupMember.count({
      where: { groupId },
    });
    if (currentCount + userIds.length > group.maxMembers) {
      throw new BadRequestException('超出群成员人数上限');
    }

    for (const uid of userIds) {
      await this.prisma.imGroupMember.upsert({
        where: { groupId_userId: { groupId, userId: uid } },
        update: {},
        create: { groupId, userId: uid, role: 0 },
      });
    }
    return { invited: userIds.length };
  }

  async muteMember(
    actorUserId: number,
    groupId: number,
    targetUserId: number,
    muted: boolean,
    minutes?: number,
  ) {
    const actor = await this.prisma.imGroupMember.findUnique({
      where: { groupId_userId: { groupId, userId: actorUserId } },
    });
    if (!actor || actor.role < 1) {
      throw new ForbiddenException('仅群主或管理员可禁言成员');
    }

    const target = await this.prisma.imGroupMember.findUnique({
      where: { groupId_userId: { groupId, userId: targetUserId } },
    });
    if (!target) throw new NotFoundException('目标群成员不存在');
    if (target.role === 2) throw new BadRequestException('不能禁言群主');

    const muteUntil =
      muted && minutes ? new Date(Date.now() + minutes * 60_000) : null;

    return this.prisma.imGroupMember.update({
      where: { id: target.id },
      data: { muted, muteUntil },
    });
  }

  async quitGroup(userId: number, groupId: number) {
    const group = await this.prisma.imGroup.findUnique({ where: { id: groupId } });
    if (!group) throw new NotFoundException('群组不存在');
    if (group.ownerUserId === userId) {
      throw new BadRequestException('群主无法直接退群，请先解散群组');
    }
    await this.prisma.imGroupMember.deleteMany({
      where: { groupId, userId },
    });
    return { quit: true };
  }

  async dismissGroup(userId: number, groupId: number) {
    const group = await this.prisma.imGroup.findUnique({ where: { id: groupId } });
    if (!group) throw new NotFoundException('群组不存在');
    if (group.ownerUserId !== userId) {
      throw new ForbiddenException('仅群主可解散群组');
    }
    return this.prisma.imGroup.update({
      where: { id: groupId },
      data: { status: 0 },
    });
  }
}
