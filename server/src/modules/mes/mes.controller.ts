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
  CreateMesAndonDto,
  CreateMesBomDto,
  CreateMesFeedbackDto,
  CreateMesItemDto,
  CreateMesMachineryDto,
  CreateMesQcDto,
  CreateMesRepairDto,
  CreateMesWorkOrderDto,
  CreateMesWorkshopDto,
  CreateMesWorkstationDto,
  FinishMesRepairDto,
  HandleMesAndonDto,
  MesItemQueryDto,
  MesQcQueryDto,
  MesWorkOrderQueryDto,
  UpdateMesItemDto,
  UpdateMesMachineryDto,
  UpdateMesWorkshopDto,
  UpdateMesWorkstationDto,
} from './dto/mes.dto';
import { MesBaseService } from './mes-base.service';
import { MesProductionService } from './mes-production.service';

@ApiTags('MES - 车间/工站/物料/BOM与设备')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('mes')
export class MesBaseController {
  constructor(private readonly service: MesBaseService) {}

  @Get('workshop/list')
  @RequirePermissions('mes:workshop:query')
  @ApiOperation({ summary: '查询车间列表' })
  workshops() {
    return this.service.findWorkshops();
  }

  @Post('workshop')
  @RequirePermissions('mes:workshop:create')
  @ApiOperation({ summary: '创建车间' })
  createWorkshop(@Body() body: CreateMesWorkshopDto) {
    return this.service.createWorkshop(body);
  }

  @Put('workshop/:id')
  @RequirePermissions('mes:workshop:update')
  @ApiOperation({ summary: '更新车间' })
  updateWorkshop(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateMesWorkshopDto,
  ) {
    return this.service.updateWorkshop(id, body);
  }

  @Delete('workshop/:id')
  @RequirePermissions('mes:workshop:delete')
  @ApiOperation({ summary: '删除车间' })
  removeWorkshop(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeWorkshop(id);
  }

  @Get('workstation/list')
  @RequirePermissions('mes:workstation:query')
  @ApiOperation({ summary: '查询工作站列表' })
  workstations(@Query('workshopId') workshopId?: string) {
    return this.service.findWorkstations(
      workshopId ? Number(workshopId) : undefined,
    );
  }

  @Post('workstation')
  @RequirePermissions('mes:workstation:create')
  @ApiOperation({ summary: '创建工作站' })
  createWorkstation(@Body() body: CreateMesWorkstationDto) {
    return this.service.createWorkstation(body);
  }

  @Put('workstation/:id')
  @RequirePermissions('mes:workstation:update')
  @ApiOperation({ summary: '更新工作站' })
  updateWorkstation(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateMesWorkstationDto,
  ) {
    return this.service.updateWorkstation(id, body);
  }

  @Delete('workstation/:id')
  @RequirePermissions('mes:workstation:delete')
  @ApiOperation({ summary: '删除工作站' })
  removeWorkstation(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeWorkstation(id);
  }

  @Get('item/page')
  @RequirePermissions('mes:item:query')
  @ApiOperation({ summary: '分页查询 MES 物料与产品' })
  items(@Query() query: MesItemQueryDto) {
    return this.service.findItems(query);
  }

  @Post('item')
  @RequirePermissions('mes:item:create')
  @ApiOperation({ summary: '创建 MES 物料与产品' })
  createItem(@Body() body: CreateMesItemDto) {
    return this.service.createItem(body);
  }

  @Put('item/:id')
  @RequirePermissions('mes:item:update')
  @ApiOperation({ summary: '更新 MES 物料' })
  updateItem(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateMesItemDto,
  ) {
    return this.service.updateItem(id, body);
  }

  @Delete('item/:id')
  @RequirePermissions('mes:item:delete')
  @ApiOperation({ summary: '删除 MES 物料' })
  removeItem(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeItem(id);
  }

  @Get('bom/list')
  @RequirePermissions('mes:bom:query')
  @ApiOperation({ summary: '查询指定产品的 BOM 清单' })
  boms(@Query('productItemId', ParseIntPipe) productItemId: number) {
    return this.service.findBomByProduct(productItemId);
  }

  @Get('bom/explode')
  @RequirePermissions('mes:bom:query')
  @ApiOperation({ summary: '根据计划产量展开物料需求明细' })
  explodeBom(
    @Query('productItemId', ParseIntPipe) productItemId: number,
    @Query('quantity', ParseIntPipe) quantity: number,
  ) {
    return this.service.explodeBom(productItemId, quantity);
  }

  @Post('bom')
  @RequirePermissions('mes:bom:create')
  @ApiOperation({ summary: '配置/更新产品 BOM 项' })
  createBom(@Body() body: CreateMesBomDto) {
    return this.service.createBom(body);
  }

  @Delete('bom/:id')
  @RequirePermissions('mes:bom:delete')
  @ApiOperation({ summary: '删除产品 BOM 项' })
  removeBom(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeBom(id);
  }

  @Get('machinery/list')
  @RequirePermissions('mes:machinery:query')
  @ApiOperation({ summary: '查询设备台账列表' })
  machineries() {
    return this.service.findMachineries();
  }

  @Post('machinery')
  @RequirePermissions('mes:machinery:create')
  @ApiOperation({ summary: '创建生产设备' })
  createMachinery(@Body() body: CreateMesMachineryDto) {
    return this.service.createMachinery(body);
  }

  @Put('machinery/:id')
  @RequirePermissions('mes:machinery:update')
  @ApiOperation({ summary: '更新生产设备' })
  updateMachinery(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateMesMachineryDto,
  ) {
    return this.service.updateMachinery(id, body);
  }

  @Delete('machinery/:id')
  @RequirePermissions('mes:machinery:delete')
  @ApiOperation({ summary: '删除生产设备' })
  removeMachinery(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeMachinery(id);
  }
}

@ApiTags('MES - 工单/报工/质检/安灯与维保')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('mes')
export class MesProductionController {
  constructor(private readonly service: MesProductionService) {}

  @Get('work-order/page')
  @RequirePermissions('mes:work-order:query')
  @ApiOperation({ summary: '分页查询生产工单' })
  workOrders(@Query() query: MesWorkOrderQueryDto) {
    return this.service.findWorkOrders(query);
  }

  @Post('work-order')
  @RequirePermissions('mes:work-order:create')
  @ApiOperation({ summary: '创建生产工单' })
  createWorkOrder(@Req() req: any, @Body() body: CreateMesWorkOrderDto) {
    return this.service.createWorkOrder(req.user.id, body);
  }

  @Put('work-order/:id/confirm')
  @RequirePermissions('mes:work-order:update')
  @ApiOperation({ summary: '确认下达生产工单' })
  confirmWorkOrder(@Param('id', ParseIntPipe) id: number) {
    return this.service.confirmWorkOrder(id);
  }

  @Put('work-order/:id/cancel')
  @RequirePermissions('mes:work-order:update')
  @ApiOperation({ summary: '取消生产工单' })
  cancelWorkOrder(@Param('id', ParseIntPipe) id: number) {
    return this.service.cancelWorkOrder(id);
  }

  @Get('feedback/list')
  @RequirePermissions('mes:feedback:query')
  @ApiOperation({ summary: '查询报工记录' })
  feedbacks(@Query('workOrderId') workOrderId?: string) {
    return this.service.findFeedbacks(
      workOrderId ? Number(workOrderId) : undefined,
    );
  }

  @Post('feedback')
  @RequirePermissions('mes:feedback:create')
  @ApiOperation({ summary: '提交生产报工' })
  createFeedback(@Req() req: any, @Body() body: CreateMesFeedbackDto) {
    return this.service.createFeedback(req.user.id, body);
  }

  @Put('feedback/:id/approve')
  @RequirePermissions('mes:feedback:update')
  @ApiOperation({ summary: '审核报工单并自动更新工单进度与完工状态' })
  approveFeedback(@Param('id', ParseIntPipe) id: number) {
    return this.service.approveFeedback(id);
  }

  @Get('qc/page')
  @RequirePermissions('mes:qc:query')
  @ApiOperation({ summary: '分页查询质量检验单（IQC/IPQC/OQC）' })
  qcRecords(@Query() query: MesQcQueryDto) {
    return this.service.findQcRecords(query);
  }

  @Post('qc')
  @RequirePermissions('mes:qc:create')
  @ApiOperation({ summary: '录入质量检验单' })
  createQc(@Req() req: any, @Body() body: CreateMesQcDto) {
    return this.service.createQcRecord(req.user.id, body);
  }

  @Get('andon/list')
  @RequirePermissions('mes:andon:query')
  @ApiOperation({ summary: '查询安灯呼叫记录' })
  andons(@Query('status') status?: string) {
    return this.service.findAndons(
      status !== undefined && status !== '' ? Number(status) : undefined,
    );
  }

  @Post('andon')
  @RequirePermissions('mes:andon:create')
  @ApiOperation({ summary: '触发产线安灯呼叫（SSE 实时告警）' })
  createAndon(@Req() req: any, @Body() body: CreateMesAndonDto) {
    return this.service.createAndon(req.user.id, body);
  }

  @Put('andon/:id/handle')
  @RequirePermissions('mes:andon:update')
  @ApiOperation({ summary: '处理闭环安灯异常' })
  handleAndon(
    @Req() req: any,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: HandleMesAndonDto,
  ) {
    return this.service.handleAndon(req.user.id, id, body.handleRemark);
  }

  @Get('repair/list')
  @RequirePermissions('mes:repair:query')
  @ApiOperation({ summary: '查询设备维修工单' })
  repairs() {
    return this.service.findRepairs();
  }

  @Post('repair')
  @RequirePermissions('mes:repair:create')
  @ApiOperation({ summary: '提交设备故障报修（自动置设备为维修中）' })
  createRepair(@Req() req: any, @Body() body: CreateMesRepairDto) {
    return this.service.createRepair(req.user.id, body);
  }

  @Put('repair/:id/finish')
  @RequirePermissions('mes:repair:update')
  @ApiOperation({ summary: '完成设备维修并恢复设备正常运行状态' })
  finishRepair(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: FinishMesRepairDto,
  ) {
    return this.service.finishRepair(id, body.result);
  }

  @Get('statistics/summary')
  @RequirePermissions('mes:statistics:query')
  @ApiOperation({ summary: '获取 MES 产线工单、质检良率与安灯统计' })
  statisticsSummary() {
    return this.service.getStatisticsSummary();
  }
}
