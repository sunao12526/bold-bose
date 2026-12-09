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
  CreateCrmBusinessDto,
  CreateCrmClueDto,
  CreateCrmContactDto,
  CreateCrmContractDto,
  CreateCrmCustomerDto,
  CreateCrmFollowUpDto,
  CreateCrmProductCategoryDto,
  CreateCrmProductDto,
  CreateCrmReceivableDto,
  CreateCrmReceivablePlanDto,
  CrmAuditDto,
  CrmBusinessQueryDto,
  CrmClueQueryDto,
  CrmContactQueryDto,
  CrmContractQueryDto,
  CrmCustomerPoolIdsDto,
  CrmCustomerQueryDto,
  CrmFollowUpQueryDto,
  CrmProductQueryDto,
  CrmReceivablePlanQueryDto,
  CrmReceivableQueryDto,
  UpdateCrmBusinessDto,
  UpdateCrmBusinessStatusDto,
  UpdateCrmClueDto,
  UpdateCrmContactDto,
  UpdateCrmContractDto,
  UpdateCrmCustomerDto,
  UpdateCrmProductCategoryDto,
  UpdateCrmProductDto,
  UpdateCrmReceivablePlanDto,
} from './dto/crm.dto';
import { CrmBaseService } from './crm-base.service';
import { CrmDealService } from './crm-deal.service';

@ApiTags('CRM - 线索管理')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('crm/clue')
export class CrmClueController {
  constructor(private readonly service: CrmBaseService) {}

  @Get('page')
  @RequirePermissions('crm:clue:query')
  @ApiOperation({ summary: '分页查询线索' })
  page(@Query() query: CrmClueQueryDto) {
    return this.service.findClues(query);
  }

  @Get(':id')
  @RequirePermissions('crm:clue:query')
  @ApiOperation({ summary: '获取线索详情' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOneClue(id);
  }

  @Post()
  @RequirePermissions('crm:clue:create')
  @ApiOperation({ summary: '创建线索' })
  create(@Req() req: any, @Body() body: CreateCrmClueDto) {
    return this.service.createClue(req.user.id, body);
  }

  @Put(':id/transform')
  @RequirePermissions('crm:clue:update')
  @ApiOperation({ summary: '将线索转化为正式客户' })
  transform(@Req() req: any, @Param('id', ParseIntPipe) id: number) {
    return this.service.transformClueToCustomer(req.user.id, id);
  }

  @Put(':id')
  @RequirePermissions('crm:clue:update')
  @ApiOperation({ summary: '更新线索' })
  update(@Param('id', ParseIntPipe) id: number, @Body() body: UpdateCrmClueDto) {
    return this.service.updateClue(id, body);
  }

  @Delete(':id')
  @RequirePermissions('crm:clue:delete')
  @ApiOperation({ summary: '删除线索' })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeClue(id);
  }
}

@ApiTags('CRM - 客户与公海管理')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('crm/customer')
export class CrmCustomerController {
  constructor(private readonly service: CrmBaseService) {}

  @Get('page')
  @RequirePermissions('crm:customer:query')
  @ApiOperation({ summary: '分页查询客户（支持 pool=true 查询公海）' })
  page(@Query() query: CrmCustomerQueryDto) {
    return this.service.findCustomers(query);
  }

  @Put('receive')
  @RequirePermissions('crm:customer:receive')
  @ApiOperation({ summary: '从公海批量领取客户' })
  receive(@Req() req: any, @Body() body: CrmCustomerPoolIdsDto) {
    return this.service.receiveCustomer(req.user.id, body.ids);
  }

  @Get(':id')
  @RequirePermissions('crm:customer:query')
  @ApiOperation({ summary: '获取客户详情' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOneCustomer(id);
  }

  @Post()
  @RequirePermissions('crm:customer:create')
  @ApiOperation({ summary: '创建客户' })
  create(@Req() req: any, @Body() body: CreateCrmCustomerDto) {
    return this.service.createCustomer(req.user.id, body);
  }

  @Put(':id/put-pool')
  @RequirePermissions('crm:customer:update')
  @ApiOperation({ summary: '将客户放入公海' })
  putPool(@Param('id', ParseIntPipe) id: number) {
    return this.service.putCustomerPool(id);
  }

  @Put(':id/lock')
  @RequirePermissions('crm:customer:update')
  @ApiOperation({ summary: '锁定或解锁客户' })
  toggleLock(@Param('id', ParseIntPipe) id: number) {
    return this.service.toggleCustomerLock(id);
  }

  @Put(':id')
  @RequirePermissions('crm:customer:update')
  @ApiOperation({ summary: '更新客户' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateCrmCustomerDto,
  ) {
    return this.service.updateCustomer(id, body);
  }

  @Delete(':id')
  @RequirePermissions('crm:customer:delete')
  @ApiOperation({ summary: '删除客户' })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeCustomer(id);
  }
}

@ApiTags('CRM - 联系人')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('crm/contact')
export class CrmContactController {
  constructor(private readonly service: CrmBaseService) {}

  @Get('page')
  @RequirePermissions('crm:contact:query')
  @ApiOperation({ summary: '分页查询联系人' })
  page(@Query() query: CrmContactQueryDto) {
    return this.service.findContacts(query);
  }

  @Get(':id')
  @RequirePermissions('crm:contact:query')
  @ApiOperation({ summary: '获取联系人详情' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOneContact(id);
  }

  @Post()
  @RequirePermissions('crm:contact:create')
  @ApiOperation({ summary: '创建联系人' })
  create(@Req() req: any, @Body() body: CreateCrmContactDto) {
    return this.service.createContact(req.user.id, body);
  }

  @Put(':id')
  @RequirePermissions('crm:contact:update')
  @ApiOperation({ summary: '更新联系人' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateCrmContactDto,
  ) {
    return this.service.updateContact(id, body);
  }

  @Delete(':id')
  @RequirePermissions('crm:contact:delete')
  @ApiOperation({ summary: '删除联系人' })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeContact(id);
  }
}

@ApiTags('CRM - 产品分类与产品')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('crm')
export class CrmProductController {
  constructor(private readonly service: CrmBaseService) {}

  @Get('product-category/list')
  @RequirePermissions('crm:product-category:query')
  @ApiOperation({ summary: '获取 CRM 产品分类列表' })
  categoryList() {
    return this.service.findProductCategories();
  }

  @Post('product-category')
  @RequirePermissions('crm:product-category:create')
  @ApiOperation({ summary: '创建 CRM 产品分类' })
  createCategory(@Body() body: CreateCrmProductCategoryDto) {
    return this.service.createProductCategory(body);
  }

  @Put('product-category/:id')
  @RequirePermissions('crm:product-category:update')
  @ApiOperation({ summary: '更新 CRM 产品分类' })
  updateCategory(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateCrmProductCategoryDto,
  ) {
    return this.service.updateProductCategory(id, body);
  }

  @Delete('product-category/:id')
  @RequirePermissions('crm:product-category:delete')
  @ApiOperation({ summary: '删除 CRM 产品分类' })
  removeCategory(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeProductCategory(id);
  }

  @Get('product/page')
  @RequirePermissions('crm:product:query')
  @ApiOperation({ summary: '分页查询 CRM 产品' })
  productPage(@Query() query: CrmProductQueryDto) {
    return this.service.findProducts(query);
  }

  @Post('product')
  @RequirePermissions('crm:product:create')
  @ApiOperation({ summary: '创建 CRM 产品' })
  createProduct(@Req() req: any, @Body() body: CreateCrmProductDto) {
    return this.service.createProduct(req.user.id, body);
  }

  @Put('product/:id')
  @RequirePermissions('crm:product:update')
  @ApiOperation({ summary: '更新 CRM 产品' })
  updateProduct(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateCrmProductDto,
  ) {
    return this.service.updateProduct(id, body);
  }

  @Delete('product/:id')
  @RequirePermissions('crm:product:delete')
  @ApiOperation({ summary: '删除 CRM 产品' })
  removeProduct(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeProduct(id);
  }
}

@ApiTags('CRM - 商机/合同/回款与统计')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('crm')
export class CrmDealController {
  constructor(
    private readonly baseService: CrmBaseService,
    private readonly dealService: CrmDealService,
  ) {}

  // ---- Business ----
  @Get('business/page')
  @RequirePermissions('crm:business:query')
  @ApiOperation({ summary: '分页查询商机' })
  businessPage(@Query() query: CrmBusinessQueryDto) {
    return this.dealService.findBusinesses(query);
  }

  @Get('business/:id')
  @RequirePermissions('crm:business:query')
  @ApiOperation({ summary: '获取商机详情' })
  businessOne(@Param('id', ParseIntPipe) id: number) {
    return this.dealService.findOneBusiness(id);
  }

  @Post('business')
  @RequirePermissions('crm:business:create')
  @ApiOperation({ summary: '创建商机' })
  createBusiness(@Req() req: any, @Body() body: CreateCrmBusinessDto) {
    return this.dealService.createBusiness(req.user.id, body);
  }

  @Put('business/:id/status')
  @RequirePermissions('crm:business:update')
  @ApiOperation({ summary: '推进商机阶段或标记赢单/输单' })
  updateBusinessStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateCrmBusinessStatusDto,
  ) {
    return this.dealService.updateBusinessStatus(id, body);
  }

  @Put('business/:id')
  @RequirePermissions('crm:business:update')
  @ApiOperation({ summary: '更新商机' })
  updateBusiness(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateCrmBusinessDto,
  ) {
    return this.dealService.updateBusiness(id, body);
  }

  @Delete('business/:id')
  @RequirePermissions('crm:business:delete')
  @ApiOperation({ summary: '删除商机' })
  removeBusiness(@Param('id', ParseIntPipe) id: number) {
    return this.dealService.removeBusiness(id);
  }

  // ---- Contract ----
  @Get('contract/page')
  @RequirePermissions('crm:contract:query')
  @ApiOperation({ summary: '分页查询合同' })
  contractPage(@Query() query: CrmContractQueryDto) {
    return this.dealService.findContracts(query);
  }

  @Get('contract/:id')
  @RequirePermissions('crm:contract:query')
  @ApiOperation({ summary: '获取合同详情' })
  contractOne(@Param('id', ParseIntPipe) id: number) {
    return this.dealService.findOneContract(id);
  }

  @Post('contract')
  @RequirePermissions('crm:contract:create')
  @ApiOperation({ summary: '创建合同' })
  createContract(@Req() req: any, @Body() body: CreateCrmContractDto) {
    return this.dealService.createContract(req.user.id, body);
  }

  @Put('contract/:id/audit')
  @RequirePermissions('crm:contract:update')
  @ApiOperation({ summary: '审批合同（通过后自动将客户标为已成交）' })
  auditContract(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: CrmAuditDto,
  ) {
    return this.dealService.auditContract(id, body.approved);
  }

  @Put('contract/:id')
  @RequirePermissions('crm:contract:update')
  @ApiOperation({ summary: '更新合同' })
  updateContract(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateCrmContractDto,
  ) {
    return this.dealService.updateContract(id, body);
  }

  @Delete('contract/:id')
  @RequirePermissions('crm:contract:delete')
  @ApiOperation({ summary: '删除合同' })
  removeContract(@Param('id', ParseIntPipe) id: number) {
    return this.dealService.removeContract(id);
  }

  // ---- Receivable Plan & Receivable ----
  @Get('receivable-plan/page')
  @RequirePermissions('crm:receivable-plan:query')
  @ApiOperation({ summary: '分页查询回款计划' })
  receivablePlanPage(@Query() query: CrmReceivablePlanQueryDto) {
    return this.dealService.findReceivablePlans(query);
  }

  @Post('receivable-plan')
  @RequirePermissions('crm:receivable-plan:create')
  @ApiOperation({ summary: '创建回款计划' })
  createReceivablePlan(
    @Req() req: any,
    @Body() body: CreateCrmReceivablePlanDto,
  ) {
    return this.dealService.createReceivablePlan(req.user.id, body);
  }

  @Put('receivable-plan/:id')
  @RequirePermissions('crm:receivable-plan:update')
  @ApiOperation({ summary: '更新回款计划' })
  updateReceivablePlan(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateCrmReceivablePlanDto,
  ) {
    return this.dealService.updateReceivablePlan(id, body);
  }

  @Delete('receivable-plan/:id')
  @RequirePermissions('crm:receivable-plan:delete')
  @ApiOperation({ summary: '删除回款计划' })
  removeReceivablePlan(@Param('id', ParseIntPipe) id: number) {
    return this.dealService.removeReceivablePlan(id);
  }

  @Get('receivable/page')
  @RequirePermissions('crm:receivable:query')
  @ApiOperation({ summary: '分页查询回款记录' })
  receivablePage(@Query() query: CrmReceivableQueryDto) {
    return this.dealService.findReceivables(query);
  }

  @Post('receivable')
  @RequirePermissions('crm:receivable:create')
  @ApiOperation({ summary: '创建回款记录' })
  createReceivable(@Req() req: any, @Body() body: CreateCrmReceivableDto) {
    return this.dealService.createReceivable(req.user.id, body);
  }

  @Put('receivable/:id/audit')
  @RequirePermissions('crm:receivable:update')
  @ApiOperation({ summary: '审批回款记录（通过后自动回写关联回款计划）' })
  auditReceivable(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: CrmAuditDto,
  ) {
    return this.dealService.auditReceivable(id, body.approved);
  }

  @Delete('receivable/:id')
  @RequirePermissions('crm:receivable:delete')
  @ApiOperation({ summary: '删除回款记录' })
  removeReceivable(@Param('id', ParseIntPipe) id: number) {
    return this.dealService.removeReceivable(id);
  }

  // ---- Follow Up & Statistics ----
  @Get('follow-up-record/page')
  @RequirePermissions('crm:follow-up-record:query')
  @ApiOperation({ summary: '分页查询跟进记录' })
  followUpPage(@Query() query: CrmFollowUpQueryDto) {
    return this.baseService.findFollowUpRecords(query);
  }

  @Post('follow-up-record')
  @RequirePermissions('crm:follow-up-record:create')
  @ApiOperation({ summary: '创建跟进记录（自动更新业务对象最近联系时间）' })
  createFollowUp(@Req() req: any, @Body() body: CreateCrmFollowUpDto) {
    return this.baseService.createFollowUpRecord(req.user.id, body);
  }

  @Get('statistics/summary')
  @RequirePermissions('crm:statistics:query')
  @ApiOperation({ summary: '获取 CRM 客户/线索/商机/合同回款统计概览' })
  statisticsSummary() {
    return this.dealService.getStatisticsSummary();
  }
}
