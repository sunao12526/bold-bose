import { ForbiddenException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { CommonStatus } from '@prisma/client';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { SseService } from '../../shared/sse/sse.service';
import { ImMessageService } from './im-message.service';
import { ImSocialService } from './im-social.service';

describe('IM Services', () => {
  let socialService: ImSocialService;
  let messageService: ImMessageService;

  const mockTx = {
    imFriendRequest: { update: jest.fn() },
    imFriend: { upsert: jest.fn() },
    imGroup: { create: jest.fn() },
    imGroupMember: { createMany: jest.fn() },
  };

  const mockPrisma = {
    imFriendRequest: { findUnique: jest.fn() },
    imFriend: { findUnique: jest.fn() },
    imSensitiveWord: { findMany: jest.fn() },
    imPrivateMessage: { create: jest.fn() },
    imGroup: { findUnique: jest.fn() },
    imGroupMember: { findUnique: jest.fn(), findMany: jest.fn() },
    imGroupMessage: { create: jest.fn() },
    $transaction: jest.fn((cb: any) => cb(mockTx)),
  };

  const mockSse = {
    sendToUser: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ImSocialService,
        ImMessageService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: SseService, useValue: mockSse },
      ],
    }).compile();

    socialService = module.get<ImSocialService>(ImSocialService);
    messageService = module.get<ImMessageService>(ImMessageService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('同意好友申请时应在事务内双向创建好友记录', async () => {
    mockPrisma.imFriendRequest.findUnique.mockResolvedValueOnce({
      id: 3,
      fromUserId: 10,
      toUserId: 20,
      status: 0,
    });
    mockTx.imFriendRequest.update.mockResolvedValueOnce({ id: 3, status: 1 });
    mockTx.imFriend.upsert.mockResolvedValue({});

    const res = await socialService.handleFriendRequest(20, 3, true);
    expect(res.status).toBe(1);
    expect(mockTx.imFriend.upsert).toHaveBeenCalledTimes(2);
  });

  it('被拉黑后发送单聊消息应抛出 ForbiddenException，未拉黑则过滤敏感词并推送 SSE', async () => {
    mockPrisma.imFriend.findUnique.mockResolvedValueOnce({ blocked: true });
    await expect(
      messageService.sendPrivateMessage(1, { toUserId: 2, content: '你好' }),
    ).rejects.toThrow(ForbiddenException);

    mockPrisma.imFriend.findUnique.mockResolvedValueOnce({ blocked: false });
    mockPrisma.imSensitiveWord.findMany.mockResolvedValueOnce([
      { word: '违禁词', replaceTo: '***', status: CommonStatus.ENABLE },
    ]);
    mockPrisma.imPrivateMessage.create.mockResolvedValueOnce({
      id: 99,
      fromUserId: 1,
      toUserId: 2,
      content: '这是***测试',
    });

    const sent = await messageService.sendPrivateMessage(1, {
      toUserId: 2,
      content: '这是违禁词测试',
    });

    expect(sent.content).toBe('这是***测试');
    expect(mockSse.sendToUser).toHaveBeenCalledWith(
      2,
      'im_private_message',
      expect.objectContaining({ id: 99, content: '这是***测试' }),
      2,
    );
  });

  it('全员禁言开启时普通群成员发消息应被拦截', async () => {
    mockPrisma.imGroup.findUnique.mockResolvedValueOnce({
      id: 5,
      status: 1,
      mutedAll: true,
    });
    mockPrisma.imGroupMember.findUnique.mockResolvedValueOnce({
      groupId: 5,
      userId: 8,
      role: 0,
      muted: false,
    });

    await expect(
      messageService.sendGroupMessage(8, { groupId: 5, content: '冒泡' }),
    ).rejects.toThrow(ForbiddenException);
  });
});
