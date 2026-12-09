import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CommonStatus } from '@prisma/client';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { paginateQuery } from '../../shared/pagination';

@Injectable()
export class IotOpsService {
  constructor(private readonly prisma: PrismaService) {}

  // ================= Device Messages =================

  async findDeviceMessages(query: any) {
    const where: any = {};
    if (query?.deviceId) where.deviceId = Number(query.deviceId);
    if (query?.type) where.type = query.type;

    return paginateQuery(this.prisma, 'iotDeviceMessage', query || {}, {
      where,
      orderBy: { id: 'desc' },
    });
  }

  // ================= Alert Config & Record =================

  async findAlertConfigs(query: any) {
    const where: any = {};
    if (query?.productId) where.productId = Number(query.productId);
    if (query?.status) where.status = query.status;

    return paginateQuery(this.prisma, 'iotAlertConfig', query || {}, {
      where,
      orderBy: { id: 'desc' },
    });
  }

  async createAlertConfig(data: any) {
    return this.prisma.iotAlertConfig.create({
      data: {
        name: data.name,
        productId: data.productId,
        identifier: data.identifier,
        operator: data.operator,
        threshold: data.threshold,
        level: data.level ?? 2,
        status: data.status ?? CommonStatus.ENABLE,
        remark: data.remark ?? null,
      },
    });
  }

  async updateAlertConfig(id: number, data: any) {
    const cfg = await this.prisma.iotAlertConfig.findUnique({ where: { id } });
    if (!cfg) throw new NotFoundException('告警规则不存在');
    return this.prisma.iotAlertConfig.update({ where: { id }, data });
  }

  async removeAlertConfig(id: number) {
    const cfg = await this.prisma.iotAlertConfig.findUnique({ where: { id } });
    if (!cfg) throw new NotFoundException('告警规则不存在');
    return this.prisma.iotAlertConfig.delete({ where: { id } });
  }

  async findAlertRecords(query: any) {
    const where: any = {};
    if (query?.deviceId) where.deviceId = Number(query.deviceId);
    if (query?.processStatus !== undefined) {
      where.processStatus =
        query.processStatus === true || query.processStatus === 'true';
    }

    return paginateQuery(this.prisma, 'iotAlertRecord', query || {}, {
      where,
      orderBy: { id: 'desc' },
    });
  }

  async processAlertRecord(id: number, processRemark: string) {
    const record = await this.prisma.iotAlertRecord.findUnique({
      where: { id },
    });
    if (!record) throw new NotFoundException('告警记录不存在');
    return this.prisma.iotAlertRecord.update({
      where: { id },
      data: {
        processStatus: true,
        processRemark,
        processTime: new Date(),
      },
    });
  }

  // ================= OTA Firmware & Task =================

  async findOtaFirmwares(query: any) {
    const where: any = {};
    if (query?.productId) where.productId = Number(query.productId);
    if (query?.name) where.name = { contains: query.name };

    return paginateQuery(this.prisma, 'iotOtaFirmware', query || {}, {
      where,
      orderBy: { id: 'desc' },
    });
  }

  async createOtaFirmware(data: any) {
    return this.prisma.iotOtaFirmware.create({ data });
  }

  async removeOtaFirmware(id: number) {
    const fw = await this.prisma.iotOtaFirmware.findUnique({ where: { id } });
    if (!fw) throw new NotFoundException('OTA 固件不存在');
    return this.prisma.iotOtaFirmware.delete({ where: { id } });
  }

  async findOtaTasks(query: any) {
    const where: any = {};
    if (query?.firmwareId) where.firmwareId = Number(query.firmwareId);
    if (query?.status !== undefined && query?.status !== '') {
      where.status = Number(query.status);
    }

    return paginateQuery(this.prisma, 'iotOtaTask', query || {}, {
      where,
      orderBy: { id: 'desc' },
    });
  }

  async createOtaTask(data: any) {
    const firmware = await this.prisma.iotOtaFirmware.findUnique({
      where: { id: data.firmwareId },
    });
    if (!firmware) throw new NotFoundException('关联的 OTA 固件不存在');

    let totalCount = 0;
    if (data.deviceScope === 2) {
      totalCount = Array.isArray(data.deviceIds) ? data.deviceIds.length : 0;
    } else {
      totalCount = await this.prisma.iotDevice.count({
        where: { productId: firmware.productId },
      });
    }

    return this.prisma.iotOtaTask.create({
      data: {
        name: data.name,
        firmwareId: firmware.id,
        productId: firmware.productId,
        deviceScope: data.deviceScope ?? 1,
        deviceIds: data.deviceIds ?? [],
        status: 10,
        totalCount,
      },
    });
  }

  async cancelOtaTask(id: number) {
    const task = await this.prisma.iotOtaTask.findUnique({ where: { id } });
    if (!task) throw new NotFoundException('OTA 升级任务不存在');
    if (task.status !== 10) {
      throw new BadRequestException('仅进行中的 OTA 任务允许取消');
    }
    return this.prisma.iotOtaTask.update({
      where: { id },
      data: { status: 30 },
    });
  }

  // ================= Statistics =================

  async getStatisticsSummary() {
    const [
      productCount,
      deviceCount,
      onlineDeviceCount,
      offlineDeviceCount,
      unhandledAlertCount,
      messageCount,
    ] = await Promise.all([
      this.prisma.iotProduct.count(),
      this.prisma.iotDevice.count(),
      this.prisma.iotDevice.count({ where: { state: 1 } }),
      this.prisma.iotDevice.count({ where: { state: 2 } }),
      this.prisma.iotAlertRecord.count({ where: { processStatus: false } }),
      this.prisma.iotDeviceMessage.count(),
    ]);

    return {
      productCount,
      deviceCount,
      onlineDeviceCount,
      offlineDeviceCount,
      unhandledAlertCount,
      messageCount,
    };
  }
}
