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
  CreateErpAccountDto,
  CreateErpFinanceOrderDto,
  CreateErpPartnerDto,
  CreateErpProductCategoryDto,
  CreateErpProductDto,
  CreateErpProductUnitDto,
  CreateErpTradeOrderDto,
  CreateErpWarehouseDto,
  ErpAccountQueryDto,
  ErpFinanceOrderQueryDto,
  ErpPartnerQueryDto,
  ErpProductQueryDto,
  ErpStockQueryDto,
  ErpStockRecordQueryDto,
  ErpTradeOrderQueryDto,
  ErpUpdateOrderStatusDto,
  ErpWarehouseQueryDto,
  UpdateErpAccountDto,
  UpdateErpPartnerDto,
  UpdateErpProductCategoryDto,
  UpdateErpProductDto,
  UpdateErpProductUnitDto,
  UpdateErpTradeOrderDto,
  UpdateErpWarehouseDto,
} from './dto/erp.dto';
import { ErpBaseService } from './erp-base.service';
import { ErpStockTradeService } from './erp-stock-trade.service';

@ApiTags('ERP - 产品/仓库/往来与账户')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('erp')
export class ErpBaseController {
  constructor(private readonly service: ErpBaseService) {}

  // ---- Product Category & Unit & Product ----
  @Get('product-category/list')
  @RequirePermissions('erp:product-category:query')
  @ApiOperation({ summary: '获取 ERP 产品分类列表' })
  categoryList() {
    return this.service.findCategories();
  }

  @Post('product-category')
  @RequirePermissions('erp:product-category:create')
  @ApiOperation({ summary: '创建 ERP 产品分类' })
  createCategory(@Body() body: CreateErpProductCategoryDto) {
    return this.service.createCategory(body);
  }

  @Put('product-category/:id')
  @RequirePermissions('erp:product-category:update')
  @ApiOperation({ summary: '更新 ERP 产品分类' })
  updateCategory(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateErpProductCategoryDto,
  ) {
    return this.service.updateCategory(id, body);
  }

  @Delete('product-category/:id')
  @RequirePermissions('erp:product-category:delete')
  @ApiOperation({ summary: '删除 ERP 产品分类' })
  removeCategory(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeCategory(id);
  }

  @Get('product-unit/list')
  @RequirePermissions('erp:product-unit:query')
  @ApiOperation({ summary: '获取 ERP 产品计量单位列表' })
  unitList() {
    return this.service.findUnits();
  }

  @Post('product-unit')
  @RequirePermissions('erp:product-unit:create')
  @ApiOperation({ summary: '创建 ERP 计量单位' })
  createUnit(@Body() body: CreateErpProductUnitDto) {
    return this.service.createUnit(body);
  }

  @Put('product-unit/:id')
  @RequirePermissions('erp:product-unit:update')
  @ApiOperation({ summary: '更新 ERP 计量单位' })
  updateUnit(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateErpProductUnitDto,
  ) {
    return this.service.updateUnit(id, body);
  }

  @Delete('product-unit/:id')
  @RequirePermissions('erp:product-unit:delete')
  @ApiOperation({ summary: '删除 ERP 计量单位' })
  removeUnit(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeUnit(id);
  }

  @Get('product/simple-list')
  @ApiOperation({ summary: '获取启用中的 ERP 产品精简列表' })
  productSimpleList() {
    return this.service.findSimpleProducts();
  }

  @Get('product/page')
  @RequirePermissions('erp:product:query')
  @ApiOperation({ summary: '分页查询 ERP 产品' })
  productPage(@Query() query: ErpProductQueryDto) {
    return this.service.findProducts(query);
  }

  @Post('product')
  @RequirePermissions('erp:product:create')
  @ApiOperation({ summary: '创建 ERP 产品' })
  createProduct(@Body() body: CreateErpProductDto) {
    return this.service.createProduct(body);
  }

  @Put('product/:id')
  @RequirePermissions('erp:product:update')
  @ApiOperation({ summary: '更新 ERP 产品' })
  updateProduct(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateErpProductDto,
  ) {
    return this.service.updateProduct(id, body);
  }

  @Delete('product/:id')
  @RequirePermissions('erp:product:delete')
  @ApiOperation({ summary: '删除 ERP 产品' })
  removeProduct(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeProduct(id);
  }

  // ---- Warehouse ----
  @Get('warehouse/simple-list')
  @ApiOperation({ summary: '获取启用中的仓库精简列表' })
  warehouseSimpleList() {
    return this.service.findSimpleWarehouses();
  }

  @Get('warehouse/page')
  @RequirePermissions('erp:warehouse:query')
  @ApiOperation({ summary: '分页查询仓库' })
  warehousePage(@Query() query: ErpWarehouseQueryDto) {
    return this.service.findWarehouses(query);
  }

  @Post('warehouse')
  @RequirePermissions('erp:warehouse:create')
  @ApiOperation({ summary: '创建仓库' })
  createWarehouse(@Body() body: CreateErpWarehouseDto) {
    return this.service.createWarehouse(body);
  }

  @Put('warehouse/:id')
  @RequirePermissions('erp:warehouse:update')
  @ApiOperation({ summary: '更新仓库' })
  updateWarehouse(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateErpWarehouseDto,
  ) {
    return this.service.updateWarehouse(id, body);
  }

  @Delete('warehouse/:id')
  @RequirePermissions('erp:warehouse:delete')
  @ApiOperation({ summary: '删除仓库' })
  removeWarehouse(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeWarehouse(id);
  }

  // ---- Supplier / Customer / Account ----
  @Get('supplier/page')
  @RequirePermissions('erp:supplier:query')
  @ApiOperation({ summary: '分页查询供应商' })
  supplierPage(@Query() query: ErpPartnerQueryDto) {
    return this.service.findSuppliers(query);
  }

  @Post('supplier')
  @RequirePermissions('erp:supplier:create')
  @ApiOperation({ summary: '创建供应商' })
  createSupplier(@Body() body: CreateErpPartnerDto) {
    return this.service.createSupplier(body);
  }

  @Put('supplier/:id')
  @RequirePermissions('erp:supplier:update')
  @ApiOperation({ summary: '更新供应商' })
  updateSupplier(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateErpPartnerDto,
  ) {
    return this.service.updateSupplier(id, body);
  }

  @Delete('supplier/:id')
  @RequirePermissions('erp:supplier:delete')
  @ApiOperation({ summary: '删除供应商' })
  removeSupplier(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeSupplier(id);
  }

  @Get('customer/page')
  @RequirePermissions('erp:customer:query')
  @ApiOperation({ summary: '分页查询 ERP 客户' })
  customerPage(@Query() query: ErpPartnerQueryDto) {
    return this.service.findCustomers(query);
  }

  @Post('customer')
  @RequirePermissions('erp:customer:create')
  @ApiOperation({ summary: '创建 ERP 客户' })
  createCustomer(@Body() body: CreateErpPartnerDto) {
    return this.service.createCustomer(body);
  }

  @Put('customer/:id')
  @RequirePermissions('erp:customer:update')
  @ApiOperation({ summary: '更新 ERP 客户' })
  updateCustomer(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateErpPartnerDto,
  ) {
    return this.service.updateCustomer(id, body);
  }

  @Delete('customer/:id')
  @RequirePermissions('erp:customer:delete')
  @ApiOperation({ summary: '删除 ERP 客户' })
  removeCustomer(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeCustomer(id);
  }

  @Get('account/page')
  @RequirePermissions('erp:account:query')
  @ApiOperation({ summary: '分页查询结算账户' })
  accountPage(@Query() query: ErpAccountQueryDto) {
    return this.service.findAccounts(query);
  }

  @Post('account')
  @RequirePermissions('erp:account:create')
  @ApiOperation({ summary: '创建结算账户' })
  createAccount(@Body() body: CreateErpAccountDto) {
    return this.service.createAccount(body);
  }

  @Put('account/:id')
  @RequirePermissions('erp:account:update')
  @ApiOperation({ summary: '更新结算账户' })
  updateAccount(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateErpAccountDto,
  ) {
    return this.service.updateAccount(id, body);
  }

  @Delete('account/:id')
  @RequirePermissions('erp:account:delete')
  @ApiOperation({ summary: '删除结算账户' })
  removeAccount(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeAccount(id);
  }
}

@ApiTags('ERP - 库存/采销出入库与财务单据')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('erp')
export class ErpStockTradeController {
  constructor(private readonly service: ErpStockTradeService) {}

  @Get('stock/page')
  @RequirePermissions('erp:stock:query')
  @ApiOperation({ summary: '分页查询实时库存' })
  stockPage(@Query() query: ErpStockQueryDto) {
    return this.service.findStocks(query);
  }

  @Get('stock/record-page')
  @RequirePermissions('erp:stock-record:query')
  @ApiOperation({ summary: '分页查询库存变动流水' })
  stockRecordPage(@Query() query: ErpStockRecordQueryDto) {
    return this.service.findStockRecords(query);
  }

  @Get('trade-order/page')
  @RequirePermissions('erp:trade-order:query')
  @ApiOperation({ summary: '分页查询采销/出入库/调拨/盘点单据' })
  tradeOrderPage(@Query() query: ErpTradeOrderQueryDto) {
    return this.service.findTradeOrders(query);
  }

  @Get('trade-order/:id')
  @RequirePermissions('erp:trade-order:query')
  @ApiOperation({ summary: '获取 ERP 业务单据详情' })
  tradeOrderOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOneTradeOrder(id);
  }

  @Post('trade-order')
  @RequirePermissions('erp:trade-order:create')
  @ApiOperation({ summary: '创建 ERP 采销/出入库/调拨/盘点单据' })
  createTradeOrder(@Req() req: any, @Body() body: CreateErpTradeOrderDto) {
    return this.service.createTradeOrder(req.user.id, body);
  }

  @Put('trade-order/:id/status')
  @RequirePermissions('erp:trade-order:update-status')
  @ApiOperation({ summary: '审核/反审核单据（自动联动实时库存与流水）' })
  updateTradeOrderStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: ErpUpdateOrderStatusDto,
  ) {
    return this.service.updateTradeOrderStatus(id, body.status);
  }

  @Put('trade-order/:id')
  @RequirePermissions('erp:trade-order:update')
  @ApiOperation({ summary: '更新未审核 ERP 单据' })
  updateTradeOrder(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateErpTradeOrderDto,
  ) {
    return this.service.updateTradeOrder(id, body);
  }

  @Delete('trade-order/:id')
  @RequirePermissions('erp:trade-order:delete')
  @ApiOperation({ summary: '删除未审核 ERP 单据' })
  removeTradeOrder(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeTradeOrder(id);
  }

  @Get('finance-order/page')
  @RequirePermissions('erp:finance-order:query')
  @ApiOperation({ summary: '分页查询财务收款/付款单' })
  financeOrderPage(@Query() query: ErpFinanceOrderQueryDto) {
    return this.service.findFinanceOrders(query);
  }

  @Post('finance-order')
  @RequirePermissions('erp:finance-order:create')
  @ApiOperation({ summary: '创建财务收款/付款单' })
  createFinanceOrder(@Req() req: any, @Body() body: CreateErpFinanceOrderDto) {
    return this.service.createFinanceOrder(req.user.id, body);
  }

  @Put('finance-order/:id/status')
  @RequirePermissions('erp:finance-order:update-status')
  @ApiOperation({ summary: '审核/反审核财务收付款单' })
  updateFinanceOrderStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: ErpUpdateOrderStatusDto,
  ) {
    return this.service.updateFinanceOrderStatus(id, body.status);
  }

  @Delete('finance-order/:id')
  @RequirePermissions('erp:finance-order:delete')
  @ApiOperation({ summary: '删除未审核财务收付款单' })
  removeFinanceOrder(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeFinanceOrder(id);
  }

  @Get('statistics/summary')
  @RequirePermissions('erp:statistics:query')
  @ApiOperation({ summary: '获取 ERP 采销、库存与收付款统计概览' })
  statisticsSummary() {
    return this.service.getStatisticsSummary();
  }
}
