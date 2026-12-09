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
  CreateWmsItemCategoryDto,
  CreateWmsItemDto,
  CreateWmsMerchantDto,
  CreateWmsOrderDto,
  CreateWmsWarehouseDto,
  UpdateWmsItemCategoryDto,
  UpdateWmsItemDto,
  UpdateWmsMerchantDto,
  UpdateWmsWarehouseDto,
  WmsInventoryQueryDto,
  WmsItemQueryDto,
  WmsMerchantQueryDto,
  WmsOrderQueryDto,
  WmsWarehouseQueryDto,
} from './dto/wms.dto';
import { WmsService } from './wms.service';

@ApiTags('WMS - 仓储物流管理')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('wms')
export class WmsController {
  constructor(private readonly service: WmsService) {}

  // ---- Warehouse ----
  @Get('warehouse/page')
  @RequirePermissions('wms:warehouse:query')
  @ApiOperation({ summary: '分页查询 WMS 仓库' })
  warehousePage(@Query() query: WmsWarehouseQueryDto) {
    return this.service.findWarehouses(query);
  }

  @Post('warehouse')
  @RequirePermissions('wms:warehouse:create')
  @ApiOperation({ summary: '创建 WMS 仓库' })
  createWarehouse(@Body() body: CreateWmsWarehouseDto) {
    return this.service.createWarehouse(body);
  }

  @Put('warehouse/:id')
  @RequirePermissions('wms:warehouse:update')
  @ApiOperation({ summary: '更新 WMS 仓库' })
  updateWarehouse(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateWmsWarehouseDto,
  ) {
    return this.service.updateWarehouse(id, body);
  }

  @Delete('warehouse/:id')
  @RequirePermissions('wms:warehouse:delete')
  @ApiOperation({ summary: '删除 WMS 仓库' })
  removeWarehouse(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeWarehouse(id);
  }

  // ---- Merchant ----
  @Get('merchant/page')
  @RequirePermissions('wms:merchant:query')
  @ApiOperation({ summary: '分页查询往来单位' })
  merchantPage(@Query() query: WmsMerchantQueryDto) {
    return this.service.findMerchants(query);
  }

  @Post('merchant')
  @RequirePermissions('wms:merchant:create')
  @ApiOperation({ summary: '创建往来单位' })
  createMerchant(@Body() body: CreateWmsMerchantDto) {
    return this.service.createMerchant(body);
  }

  @Put('merchant/:id')
  @RequirePermissions('wms:merchant:update')
  @ApiOperation({ summary: '更新往来单位' })
  updateMerchant(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateWmsMerchantDto,
  ) {
    return this.service.updateMerchant(id, body);
  }

  @Delete('merchant/:id')
  @RequirePermissions('wms:merchant:delete')
  @ApiOperation({ summary: '删除往来单位' })
  removeMerchant(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeMerchant(id);
  }

  // ---- Item Category & Item ----
  @Get('item-category/list')
  @RequirePermissions('wms:item-category:query')
  @ApiOperation({ summary: '获取 WMS 物料分类列表' })
  categoryList() {
    return this.service.findItemCategories();
  }

  @Post('item-category')
  @RequirePermissions('wms:item-category:create')
  @ApiOperation({ summary: '创建 WMS 物料分类' })
  createCategory(@Body() body: CreateWmsItemCategoryDto) {
    return this.service.createItemCategory(body);
  }

  @Put('item-category/:id')
  @RequirePermissions('wms:item-category:update')
  @ApiOperation({ summary: '更新 WMS 物料分类' })
  updateCategory(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateWmsItemCategoryDto,
  ) {
    return this.service.updateItemCategory(id, body);
  }

  @Delete('item-category/:id')
  @RequirePermissions('wms:item-category:delete')
  @ApiOperation({ summary: '删除 WMS 物料分类' })
  removeCategory(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeItemCategory(id);
  }

  @Get('item/page')
  @RequirePermissions('wms:item:query')
  @ApiOperation({ summary: '分页查询 WMS 货品' })
  itemPage(@Query() query: WmsItemQueryDto) {
    return this.service.findItems(query);
  }

  @Post('item')
  @RequirePermissions('wms:item:create')
  @ApiOperation({ summary: '创建 WMS 货品' })
  createItem(@Body() body: CreateWmsItemDto) {
    return this.service.createItem(body);
  }

  @Put('item/:id')
  @RequirePermissions('wms:item:update')
  @ApiOperation({ summary: '更新 WMS 货品' })
  updateItem(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateWmsItemDto,
  ) {
    return this.service.updateItem(id, body);
  }

  @Delete('item/:id')
  @RequirePermissions('wms:item:delete')
  @ApiOperation({ summary: '删除 WMS 货品' })
  removeItem(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeItem(id);
  }

  // ---- Inventory & Orders ----
  @Get('inventory/page')
  @RequirePermissions('wms:inventory:query')
  @ApiOperation({ summary: '分页查询 WMS 实时库存' })
  inventoryPage(@Query() query: WmsInventoryQueryDto) {
    return this.service.findInventories(query);
  }

  @Get('inventory/history-page')
  @RequirePermissions('wms:inventory-history:query')
  @ApiOperation({ summary: '分页查询 WMS 库存变动历史' })
  historyPage(@Query() query: WmsInventoryQueryDto) {
    return this.service.findInventoryHistories(query);
  }

  @Get('order/page')
  @RequirePermissions('wms:order:query')
  @ApiOperation({ summary: '分页查询入库/出库/移库/盘点单据' })
  orderPage(@Query() query: WmsOrderQueryDto) {
    return this.service.findOrders(query);
  }

  @Post('order')
  @RequirePermissions('wms:order:create')
  @ApiOperation({ summary: '创建 WMS 作业单据' })
  createOrder(@Req() req: any, @Body() body: CreateWmsOrderDto) {
    return this.service.createOrder(req.user.id, body);
  }

  @Put('order/:id/execute')
  @RequirePermissions('wms:order:update')
  @ApiOperation({ summary: '执行单据过账（增减实时库存并生成流水）' })
  executeOrder(@Param('id', ParseIntPipe) id: number) {
    return this.service.executeOrder(id);
  }

  @Put('order/:id/void')
  @RequirePermissions('wms:order:update')
  @ApiOperation({ summary: '作废待执行单据' })
  voidOrder(@Param('id', ParseIntPipe) id: number) {
    return this.service.voidOrder(id);
  }

  @Get('statistics/summary')
  @RequirePermissions('wms:statistics:query')
  @ApiOperation({ summary: '获取 WMS 仓储概览统计' })
  statisticsSummary() {
    return this.service.getStatisticsSummary();
  }
}
