import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { paginateQuery } from '../../shared/pagination';

@Injectable()
export class CrmBaseService {
  constructor(private readonly prisma: PrismaService) {}

  // ================= Clue =================

  async findClues(query: any) {
    const where: any = {};
    if (query?.name) where.name = { contains: query.name };
    if (query?.mobile) where.mobile = { contains: query.mobile };
    if (query?.transformStatus !== undefined) {
      where.transformStatus =
        query.transformStatus === true || query.transformStatus === 'true';
    }

    return paginateQuery(this.prisma, 'crmClue', query || {}, {
      where,
      orderBy: { id: 'desc' },
    });
  }

  async findOneClue(id: number) {
    const clue = await this.prisma.crmClue.findUnique({ where: { id } });
    if (!clue) throw new NotFoundException('线索不存在');
    return clue;
  }

  async createClue(userId: number, data: any) {
    return this.prisma.crmClue.create({
      data: {
        name: data.name,
        ownerUserId: data.ownerUserId ?? userId,
        contactNextTime: data.contactNextTime ? new Date(data.contactNextTime) : null,
        mobile: data.mobile ?? null,
        telephone: data.telephone ?? null,
        qq: data.qq ?? null,
        wechat: data.wechat ?? null,
        email: data.email ?? null,
        areaId: data.areaId ?? null,
        detailAddress: data.detailAddress ?? null,
        industryId: data.industryId ?? null,
        level: data.level ?? null,
        source: data.source ?? null,
        remark: data.remark ?? null,
      },
    });
  }

  async updateClue(id: number, data: any) {
    await this.findOneClue(id);
    const updateData: any = { ...data };
    if (data.contactNextTime !== undefined) {
      updateData.contactNextTime = data.contactNextTime
        ? new Date(data.contactNextTime)
        : null;
    }
    return this.prisma.crmClue.update({ where: { id }, data: updateData });
  }

  async removeClue(id: number) {
    await this.findOneClue(id);
    return this.prisma.crmClue.delete({ where: { id } });
  }

  async transformClueToCustomer(userId: number, clueId: number) {
    const clue = await this.findOneClue(clueId);
    if (clue.transformStatus) {
      throw new BadRequestException('该线索已转化为客户，请勿重复操作');
    }

    return this.prisma.$transaction(async (tx) => {
      const customer = await tx.crmCustomer.create({
        data: {
          name: clue.name,
          ownerUserId: clue.ownerUserId || userId,
          ownerTime: new Date(),
          contactLastTime: clue.contactLastTime,
          contactNextTime: clue.contactNextTime,
          followUpStatus: clue.followUpStatus,
          mobile: clue.mobile,
          telephone: clue.telephone,
          qq: clue.qq,
          wechat: clue.wechat,
          email: clue.email,
          areaId: clue.areaId,
          detailAddress: clue.detailAddress,
          industryId: clue.industryId,
          level: clue.level,
          source: clue.source,
          remark: clue.remark,
        },
      });

      const updatedClue = await tx.crmClue.update({
        where: { id: clueId },
        data: {
          transformStatus: true,
          customerId: customer.id,
        },
      });

      return { clue: updatedClue, customer };
    });
  }

  // ================= Customer =================

  async findCustomers(query: any) {
    const where: any = {};
    if (query?.name) where.name = { contains: query.name };
    if (query?.mobile) where.mobile = { contains: query.mobile };
    if (query?.pool === true || query?.pool === 'true') {
      where.ownerUserId = null;
    }
    if (query?.dealStatus !== undefined) {
      where.dealStatus =
        query.dealStatus === true || query.dealStatus === 'true';
    }

    return paginateQuery(this.prisma, 'crmCustomer', query || {}, {
      where,
      orderBy: { id: 'desc' },
    });
  }

  async findOneCustomer(id: number) {
    const customer = await this.prisma.crmCustomer.findUnique({ where: { id } });
    if (!customer) throw new NotFoundException('客户不存在');
    return customer;
  }

  async createCustomer(userId: number, data: any) {
    const ownerUserId =
      data.ownerUserId === null ? null : (data.ownerUserId ?? userId);
    return this.prisma.crmCustomer.create({
      data: {
        name: data.name,
        ownerUserId,
        ownerTime: ownerUserId ? new Date() : null,
        contactNextTime: data.contactNextTime ? new Date(data.contactNextTime) : null,
        mobile: data.mobile ?? null,
        telephone: data.telephone ?? null,
        website: data.website ?? null,
        qq: data.qq ?? null,
        wechat: data.wechat ?? null,
        email: data.email ?? null,
        areaId: data.areaId ?? null,
        detailAddress: data.detailAddress ?? null,
        industryId: data.industryId ?? null,
        level: data.level ?? null,
        source: data.source ?? null,
        remark: data.remark ?? null,
      },
    });
  }

  async updateCustomer(id: number, data: any) {
    await this.findOneCustomer(id);
    const updateData: any = { ...data };
    if (data.contactNextTime !== undefined) {
      updateData.contactNextTime = data.contactNextTime
        ? new Date(data.contactNextTime)
        : null;
    }
    return this.prisma.crmCustomer.update({ where: { id }, data: updateData });
  }

  async putCustomerPool(id: number) {
    const customer = await this.findOneCustomer(id);
    if (customer.lockStatus) {
      throw new BadRequestException('已锁定客户无法放入公海');
    }
    return this.prisma.crmCustomer.update({
      where: { id },
      data: { ownerUserId: null, ownerTime: null },
    });
  }

  async receiveCustomer(userId: number, ids: number[]) {
    const res = await this.prisma.crmCustomer.updateMany({
      where: { id: { in: ids }, ownerUserId: null },
      data: { ownerUserId: userId, ownerTime: new Date() },
    });
    if (res.count === 0) {
      throw new BadRequestException('所选客户不在公海或已被他人领取');
    }
    return { receivedCount: res.count };
  }

  async toggleCustomerLock(id: number) {
    const customer = await this.findOneCustomer(id);
    return this.prisma.crmCustomer.update({
      where: { id },
      data: { lockStatus: !customer.lockStatus },
    });
  }

  async removeCustomer(id: number) {
    await this.findOneCustomer(id);
    return this.prisma.crmCustomer.delete({ where: { id } });
  }

  // ================= Contact =================

  async findContacts(query: any) {
    const where: any = {};
    if (query?.name) where.name = { contains: query.name };
    if (query?.customerId) where.customerId = Number(query.customerId);
    if (query?.mobile) where.mobile = { contains: query.mobile };

    return paginateQuery(this.prisma, 'crmContact', query || {}, {
      where,
      orderBy: { id: 'desc' },
    });
  }

  async findOneContact(id: number) {
    const contact = await this.prisma.crmContact.findUnique({ where: { id } });
    if (!contact) throw new NotFoundException('联系人不存在');
    return contact;
  }

  async createContact(userId: number, data: any) {
    return this.prisma.crmContact.create({
      data: {
        name: data.name,
        customerId: data.customerId ?? null,
        ownerUserId: data.ownerUserId ?? userId,
        contactNextTime: data.contactNextTime ? new Date(data.contactNextTime) : null,
        mobile: data.mobile ?? null,
        telephone: data.telephone ?? null,
        email: data.email ?? null,
        qq: data.qq ?? null,
        wechat: data.wechat ?? null,
        areaId: data.areaId ?? null,
        detailAddress: data.detailAddress ?? null,
        sex: data.sex ?? null,
        master: data.master ?? false,
        post: data.post ?? null,
        parentId: data.parentId ?? null,
        remark: data.remark ?? null,
      },
    });
  }

  async updateContact(id: number, data: any) {
    await this.findOneContact(id);
    const updateData: any = { ...data };
    if (data.contactNextTime !== undefined) {
      updateData.contactNextTime = data.contactNextTime
        ? new Date(data.contactNextTime)
        : null;
    }
    return this.prisma.crmContact.update({ where: { id }, data: updateData });
  }

  async removeContact(id: number) {
    await this.findOneContact(id);
    return this.prisma.crmContact.delete({ where: { id } });
  }

  // ================= Product & Category =================

  async findProductCategories() {
    return this.prisma.crmProductCategory.findMany({ orderBy: { id: 'asc' } });
  }

  async createProductCategory(data: { name: string; parentId?: number }) {
    return this.prisma.crmProductCategory.create({
      data: { name: data.name, parentId: data.parentId ?? 0 },
    });
  }

  async updateProductCategory(id: number, data: any) {
    const existing = await this.prisma.crmProductCategory.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('CRM 产品分类不存在');
    return this.prisma.crmProductCategory.update({ where: { id }, data });
  }

  async removeProductCategory(id: number) {
    const existing = await this.prisma.crmProductCategory.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('CRM 产品分类不存在');
    return this.prisma.crmProductCategory.delete({ where: { id } });
  }

  async findProducts(query: any) {
    const where: any = {};
    if (query?.name) where.name = { contains: query.name };
    if (query?.no) where.no = { contains: query.no };
    if (query?.status !== undefined && query?.status !== '') {
      where.status = Number(query.status);
    }

    return paginateQuery(this.prisma, 'crmProduct', query || {}, {
      where,
      orderBy: { id: 'desc' },
    });
  }

  async createProduct(userId: number, data: any) {
    const dup = await this.prisma.crmProduct.findUnique({ where: { no: data.no } });
    if (dup) throw new BadRequestException(`产品编码 [${data.no}] 已存在`);

    return this.prisma.crmProduct.create({
      data: {
        name: data.name,
        no: data.no,
        unit: data.unit ?? 1,
        price: data.price ?? 0,
        status: data.status ?? 1,
        categoryId: data.categoryId,
        description: data.description ?? null,
        ownerUserId: userId,
      },
    });
  }

  async updateProduct(id: number, data: any) {
    const existing = await this.prisma.crmProduct.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('CRM 产品不存在');
    return this.prisma.crmProduct.update({ where: { id }, data });
  }

  async removeProduct(id: number) {
    const existing = await this.prisma.crmProduct.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('CRM 产品不存在');
    return this.prisma.crmProduct.delete({ where: { id } });
  }

  // ================= Follow Up Record =================

  async findFollowUpRecords(query: {
    bizType: number | string;
    bizId: number | string;
    page?: number | string;
    pageSize?: number | string;
  }) {
    return paginateQuery(this.prisma, 'crmFollowUpRecord', query || {}, {
      where: {
        bizType: Number(query.bizType),
        bizId: Number(query.bizId),
      },
      orderBy: { id: 'desc' },
    });
  }

  async createFollowUpRecord(userId: number, data: any) {
    const nextTime = data.nextTime ? new Date(data.nextTime) : null;
    const now = new Date();

    const record = await this.prisma.crmFollowUpRecord.create({
      data: {
        bizType: data.bizType,
        bizId: data.bizId,
        type: data.type ?? 1,
        content: data.content,
        nextTime,
        picUrls: data.picUrls ?? [],
        fileUrls: data.fileUrls ?? [],
        businessIds: data.businessIds ?? [],
        contactIds: data.contactIds ?? [],
        creatorUserId: userId,
      },
    });

    if (data.bizType === 1) {
      await this.prisma.crmClue.updateMany({
        where: { id: data.bizId },
        data: {
          followUpStatus: true,
          contactLastTime: now,
          ...(nextTime ? { contactNextTime: nextTime } : {}),
        },
      });
    } else if (data.bizType === 2) {
      await this.prisma.crmCustomer.updateMany({
        where: { id: data.bizId },
        data: {
          followUpStatus: true,
          contactLastTime: now,
          ...(nextTime ? { contactNextTime: nextTime } : {}),
        },
      });
    } else if (data.bizType === 4) {
      await this.prisma.crmBusiness.updateMany({
        where: { id: data.bizId },
        data: {
          followUpStatus: true,
          contactLastTime: now,
          ...(nextTime ? { contactNextTime: nextTime } : {}),
        },
      });
    }

    return record;
  }
}
