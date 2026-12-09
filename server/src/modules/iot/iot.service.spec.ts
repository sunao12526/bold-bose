import { Test, TestingModule } from '@nestjs/testing';
import { CommonStatus } from '@prisma/client';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { SseService } from '../../shared/sse/sse.service';
import { IotDeviceService } from './iot-device.service';

describe('IotDeviceService', () => {
  let service: IotDeviceService;

  const mockPrisma = {
    iotDevice: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    iotDeviceMessage: {
      create: jest.fn(),
    },
    iotAlertConfig: {
      findMany: jest.fn(),
    },
    iotAlertRecord: {
      create: jest.fn(),
    },
  };

  const mockSse = {
    broadcast: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IotDeviceService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: SseService, useValue: mockSse },
      ],
    }).compile();

    service = module.get<IotDeviceService>(IotDeviceService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('evaluateAlertRule 应正确比较数值与字符串阈值', () => {
    expect(service.evaluateAlertRule(42, '>', '40')).toBe(true);
    expect(service.evaluateAlertRule(38, '>', '40')).toBe(false);
    expect(service.evaluateAlertRule('ERROR', '==', 'ERROR')).toBe(true);
    expect(service.evaluateAlertRule(null, '>', '0')).toBe(false);
  });

  it('reportDeviceProperty 应合并属性影子、记录消息并触发命中的告警规则及 SSE 推送', async () => {
    mockPrisma.iotDevice.findUnique.mockResolvedValueOnce({
      id: 7,
      productId: 2,
      productKey: 'pk_123',
      deviceName: 'sensor_01',
      onlineTime: null,
      shadow: { humidity: 55 },
    });
    mockPrisma.iotDevice.update.mockResolvedValueOnce({
      id: 7,
      state: 1,
      shadow: { humidity: 55, temperature: 45 },
    });
    mockPrisma.iotDeviceMessage.create.mockResolvedValueOnce({ id: 101 });
    mockPrisma.iotAlertConfig.findMany.mockResolvedValueOnce([
      {
        id: 1,
        name: '高温告警',
        productId: 2,
        identifier: 'temperature',
        operator: '>',
        threshold: '40',
        level: 3,
        status: CommonStatus.ENABLE,
      },
      {
        id: 2,
        name: '高湿告警',
        productId: 2,
        identifier: 'humidity',
        operator: '>',
        threshold: '80',
        level: 2,
        status: CommonStatus.ENABLE,
      },
    ]);
    mockPrisma.iotAlertRecord.create.mockResolvedValueOnce({
      id: 501,
      configName: '高温告警',
      actualValue: '45',
    });

    const result = await service.reportDeviceProperty(7, {
      temperature: 45,
      humidity: 55,
    });

    expect(result.triggeredAlerts).toHaveLength(1);
    expect(result.triggeredAlerts[0].configName).toBe('高温告警');
    expect(mockPrisma.iotDevice.update).toHaveBeenCalledWith({
      where: { id: 7 },
      data: expect.objectContaining({
        state: 1,
        shadow: expect.objectContaining({
          humidity: 55,
          temperature: 45,
        }),
      }),
    });
    expect(mockSse.broadcast).toHaveBeenCalledWith(
      'iot_alert',
      expect.objectContaining({ configName: '高温告警' }),
      2,
    );
  });
});
