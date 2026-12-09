import {
  BadRequestException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { CommonStatus } from '@prisma/client';
import * as crypto from 'crypto';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { paginateQuery } from '../../shared/pagination';
import { SseService } from '../../shared/sse/sse.service';

@Injectable()
export class IotDeviceService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly sseService?: SseService,
  ) {}

  private genToken(prefix: string, bytes = 8): string {
    return `${prefix}_${crypto.randomBytes(bytes).toString('hex')}`;
  }

  // ================= Category / Product / ThingModel =================

  async findCategories(query: any) {
    const where: any = {};
    if (query?.name) where.name = { contains: query.name };
    if (query?.status) where.status = query.status;

    return paginateQuery(this.prisma, 'iotProductCategory', query || {}, {
      where,
      orderBy: [{ sort: 'asc' }, { id: 'desc' }],
    });
  }

  async createCategory(data: any) {
    return this.prisma.iotProductCategory.create({ data });
  }

  async updateCategory(id: number, data: any) {
    const existing = await this.prisma.iotProductCategory.findUnique({
      where: { id },
    });
    if (!existing) throw new NotFoundException('IoT 产品分类不存在');
    return this.prisma.iotProductCategory.update({ where: { id }, data });
  }

  async removeCategory(id: number) {
    const existing = await this.prisma.iotProductCategory.findUnique({
      where: { id },
    });
    if (!existing) throw new NotFoundException('IoT 产品分类不存在');
    return this.prisma.iotProductCategory.delete({ where: { id } });
  }

  async findProducts(query: any) {
    const where: any = {};
    if (query?.name) where.name = { contains: query.name };
    if (query?.productKey) where.productKey = query.productKey;
    if (query?.categoryId) where.categoryId = Number(query.categoryId);
    if (query?.status !== undefined && query?.status !== '') {
      where.status = Number(query.status);
    }

    return paginateQuery(this.prisma, 'iotProduct', query || {}, {
      where,
      orderBy: { id: 'desc' },
    });
  }

  async findOneProduct(id: number) {
    const product = await this.prisma.iotProduct.findUnique({ where: { id } });
    if (!product) throw new NotFoundException('IoT 产品不存在');
    return product;
  }

  async createProduct(data: any) {
    return this.prisma.iotProduct.create({
      data: {
        name: data.name,
        productKey: this.genToken('pk', 6),
        categoryId: data.categoryId,
        deviceType: data.deviceType ?? 0,
        netType: data.netType ?? 0,
        protocolType: data.protocolType ?? 'MQTT',
        picUrl: data.picUrl ?? null,
        description: data.description ?? null,
      },
    });
  }

  async updateProduct(id: number, data: any) {
    await this.findOneProduct(id);
    return this.prisma.iotProduct.update({ where: { id }, data });
  }

  async updateProductStatus(id: number, status: number) {
    await this.findOneProduct(id);
    return this.prisma.iotProduct.update({
      where: { id },
      data: { status },
    });
  }

  async removeProduct(id: number) {
    await this.findOneProduct(id);
    const devCount = await this.prisma.iotDevice.count({
      where: { productId: id },
    });
    if (devCount > 0) {
      throw new BadRequestException('该产品下仍绑定设备，无法删除');
    }
    return this.prisma.iotProduct.delete({ where: { id } });
  }

  async findThingModels(query: any) {
    const where: any = { productId: Number(query.productId) };
    if (query?.type) where.type = Number(query.type);

    return paginateQuery(this.prisma, 'iotThingModel', query || {}, {
      where,
      orderBy: { id: 'asc' },
    });
  }

  async createThingModel(data: any) {
    const product = await this.findOneProduct(data.productId);
    const dup = await this.prisma.iotThingModel.findUnique({
      where: {
        productId_identifier: {
          productId: product.id,
          identifier: data.identifier,
        },
      },
    });
    if (dup) {
      throw new BadRequestException(`物模型标识符 [${data.identifier}] 已存在`);
    }

    return this.prisma.iotThingModel.create({
      data: {
        productId: product.id,
        productKey: product.productKey,
        identifier: data.identifier,
        name: data.name,
        type: data.type ?? 1,
        dataType: data.dataType ?? 'int',
        property: data.property ?? {},
        description: data.description ?? null,
      },
    });
  }

  async updateThingModel(id: number, data: any) {
    const tm = await this.prisma.iotThingModel.findUnique({ where: { id } });
    if (!tm) throw new NotFoundException('物模型功能点不存在');
    return this.prisma.iotThingModel.update({ where: { id }, data });
  }

  async removeThingModel(id: number) {
    const tm = await this.prisma.iotThingModel.findUnique({ where: { id } });
    if (!tm) throw new NotFoundException('物模型功能点不存在');
    return this.prisma.iotThingModel.delete({ where: { id } });
  }

  // ================= Device Group & Device =================

  async findDeviceGroups() {
    return this.prisma.iotDeviceGroup.findMany({ orderBy: { id: 'desc' } });
  }

  async createDeviceGroup(data: any) {
    return this.prisma.iotDeviceGroup.create({ data });
  }

  async updateDeviceGroup(id: number, data: any) {
    const group = await this.prisma.iotDeviceGroup.findUnique({ where: { id } });
    if (!group) throw new NotFoundException('设备分组不存在');
    return this.prisma.iotDeviceGroup.update({ where: { id }, data });
  }

  async removeDeviceGroup(id: number) {
    const group = await this.prisma.iotDeviceGroup.findUnique({ where: { id } });
    if (!group) throw new NotFoundException('设备分组不存在');
    return this.prisma.iotDeviceGroup.delete({ where: { id } });
  }

  async findDevices(query: any) {
    const where: any = {};
    if (query?.deviceName) where.deviceName = { contains: query.deviceName };
    if (query?.productId) where.productId = Number(query.productId);
    if (query?.groupId) where.groupId = Number(query.groupId);
    if (query?.state !== undefined && query?.state !== '') {
      where.state = Number(query.state);
    }

    return paginateQuery(this.prisma, 'iotDevice', query || {}, {
      where,
      orderBy: { id: 'desc' },
    });
  }

  async findOneDevice(id: number) {
    const device = await this.prisma.iotDevice.findUnique({ where: { id } });
    if (!device) throw new NotFoundException('IoT 设备不存在');
    return device;
  }

  async createDevice(data: any) {
    const product = await this.findOneProduct(data.productId);
    const dup = await this.prisma.iotDevice.findUnique({
      where: {
        productKey_deviceName: {
          productKey: product.productKey,
          deviceName: data.deviceName,
        },
      },
    });
    if (dup) {
      throw new BadRequestException(
        `产品 [${product.name}] 下设备名 [${data.deviceName}] 已存在`,
      );
    }

    return this.prisma.iotDevice.create({
      data: {
        deviceName: data.deviceName,
        nickname: data.nickname ?? data.deviceName,
        productId: product.id,
        productKey: product.productKey,
        deviceSecret: this.genToken('ds', 12),
        groupId: data.groupId ?? null,
        latitude: data.latitude ?? null,
        longitude: data.longitude ?? null,
        shadow: {},
      },
    });
  }

  async updateDevice(id: number, data: any) {
    await this.findOneDevice(id);
    return this.prisma.iotDevice.update({ where: { id }, data });
  }

  async updateDeviceState(id: number, state: number) {
    await this.findOneDevice(id);
    const now = new Date();
    return this.prisma.iotDevice.update({
      where: { id },
      data: {
        state,
        ...(state === 1 ? { onlineTime: now } : {}),
        ...(state === 2 ? { offlineTime: now } : {}),
      },
    });
  }

  async removeDevice(id: number) {
    await this.findOneDevice(id);
    return this.prisma.iotDevice.delete({ where: { id } });
  }

  // ================= Property Report, Shadow, Command & Alert Eval =================

  evaluateAlertRule(
    actualVal: unknown,
    operator: string,
    threshold: string,
  ): boolean {
    if (actualVal === undefined || actualVal === null) return false;
    const actualNum = Number(actualVal);
    const thresholdNum = Number(threshold);
    const bothNumeric = !Number.isNaN(actualNum) && !Number.isNaN(thresholdNum);

    if (bothNumeric) {
      switch (operator) {
        case '>':
          return actualNum > thresholdNum;
        case '>=':
          return actualNum >= thresholdNum;
        case '<':
          return actualNum < thresholdNum;
        case '<=':
          return actualNum <= thresholdNum;
        case '==':
          return actualNum === thresholdNum;
        case '!=':
          return actualNum !== thresholdNum;
        default:
          return false;
      }
    }

    const actualStr = String(actualVal);
    if (operator === '==') return actualStr === threshold;
    if (operator === '!=') return actualStr !== threshold;
    return false;
  }

  async reportDeviceProperty(
    deviceId: number,
    properties: Record<string, any>,
  ) {
    const device = await this.findOneDevice(deviceId);
    const currentShadow =
      device.shadow && typeof device.shadow === 'object'
        ? (device.shadow as Record<string, any>)
        : {};
    const nextShadow = {
      ...currentShadow,
      ...properties,
      _updatedAt: new Date().toISOString(),
    };

    const updatedDevice = await this.prisma.iotDevice.update({
      where: { id: deviceId },
      data: {
        state: 1,
        onlineTime: device.onlineTime ?? new Date(),
        shadow: nextShadow,
      },
    });

    const msg = await this.prisma.iotDeviceMessage.create({
      data: {
        deviceId: device.id,
        productKey: device.productKey,
        deviceName: device.deviceName,
        type: 'property',
        method: 'thing.event.property.post',
        upstream: true,
        params: properties,
      },
    });

    const alertConfigs = await this.prisma.iotAlertConfig.findMany({
      where: { productId: device.productId, status: CommonStatus.ENABLE },
    });

    const triggeredAlerts: any[] = [];
    for (const cfg of alertConfigs) {
      if (!(cfg.identifier in properties)) continue;
      const actual = properties[cfg.identifier];
      if (this.evaluateAlertRule(actual, cfg.operator, cfg.threshold)) {
        const record = await this.prisma.iotAlertRecord.create({
          data: {
            configId: cfg.id,
            configName: cfg.name,
            level: cfg.level,
            productId: device.productId,
            deviceId: device.id,
            deviceName: device.deviceName,
            identifier: cfg.identifier,
            actualValue: String(actual),
            processStatus: false,
          },
        });
        triggeredAlerts.push(record);
        this.sseService?.broadcast('iot_alert', record, 2);
      }
    }

    return {
      device: updatedDevice,
      message: msg,
      triggeredAlerts,
    };
  }

  async sendDeviceCommand(
    deviceId: number,
    method: string,
    params: Record<string, any> = {},
  ) {
    const device = await this.findOneDevice(deviceId);
    return this.prisma.iotDeviceMessage.create({
      data: {
        deviceId: device.id,
        productKey: device.productKey,
        deviceName: device.deviceName,
        type: 'service',
        method,
        upstream: false,
        params,
        reply: { code: 200, message: 'dispatched' },
      },
    });
  }
}
