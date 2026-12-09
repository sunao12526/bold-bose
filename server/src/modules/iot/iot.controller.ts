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
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../shared/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../shared/guards/permissions.guard';
import { RequirePermissions } from '../../shared/decorators/require-permissions.decorator';
import {
  CreateIotAlertConfigDto,
  CreateIotDeviceDto,
  CreateIotDeviceGroupDto,
  CreateIotOtaFirmwareDto,
  CreateIotOtaTaskDto,
  CreateIotProductCategoryDto,
  CreateIotProductDto,
  CreateIotThingModelDto,
  IotAlertConfigQueryDto,
  IotAlertRecordQueryDto,
  IotDeviceQueryDto,
  IotDeviceStateDto,
  IotOtaFirmwareQueryDto,
  IotOtaTaskQueryDto,
  IotProductCategoryQueryDto,
  IotProductQueryDto,
  IotProductStatusDto,
  IotReportPropertyDto,
  IotSendCommandDto,
  IotThingModelQueryDto,
  ProcessIotAlertRecordDto,
  UpdateIotAlertConfigDto,
  UpdateIotDeviceDto,
  UpdateIotDeviceGroupDto,
  UpdateIotProductCategoryDto,
  UpdateIotProductDto,
  UpdateIotThingModelDto,
} from './dto/iot.dto';
import { IotDeviceService } from './iot-device.service';
import { IotOpsService } from './iot-ops.service';

@ApiTags('IoT - 产品/物模型与设备')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('iot')
export class IotDeviceController {
  constructor(private readonly service: IotDeviceService) {}

  // ---- Category ----
  @Get('product-category/page')
  @RequirePermissions('iot:product-category:query')
  @ApiOperation({ summary: '分页查询 IoT 产品分类' })
  categoryPage(@Query() query: IotProductCategoryQueryDto) {
    return this.service.findCategories(query);
  }

  @Post('product-category')
  @RequirePermissions('iot:product-category:create')
  @ApiOperation({ summary: '创建 IoT 产品分类' })
  createCategory(@Body() body: CreateIotProductCategoryDto) {
    return this.service.createCategory(body);
  }

  @Put('product-category/:id')
  @RequirePermissions('iot:product-category:update')
  @ApiOperation({ summary: '更新 IoT 产品分类' })
  updateCategory(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateIotProductCategoryDto,
  ) {
    return this.service.updateCategory(id, body);
  }

  @Delete('product-category/:id')
  @RequirePermissions('iot:product-category:delete')
  @ApiOperation({ summary: '删除 IoT 产品分类' })
  removeCategory(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeCategory(id);
  }

  // ---- Product ----
  @Get('product/page')
  @RequirePermissions('iot:product:query')
  @ApiOperation({ summary: '分页查询 IoT 产品' })
  productPage(@Query() query: IotProductQueryDto) {
    return this.service.findProducts(query);
  }

  @Get('product/:id')
  @RequirePermissions('iot:product:query')
  @ApiOperation({ summary: '获取 IoT 产品详情' })
  productOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOneProduct(id);
  }

  @Post('product')
  @RequirePermissions('iot:product:create')
  @ApiOperation({ summary: '创建 IoT 产品（自动生成 ProductKey）' })
  createProduct(@Body() body: CreateIotProductDto) {
    return this.service.createProduct(body);
  }

  @Put('product/:id/status')
  @RequirePermissions('iot:product:update')
  @ApiOperation({ summary: '发布或撤销发布 IoT 产品' })
  updateProductStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: IotProductStatusDto,
  ) {
    return this.service.updateProductStatus(id, body.status);
  }

  @Put('product/:id')
  @RequirePermissions('iot:product:update')
  @ApiOperation({ summary: '更新 IoT 产品' })
  updateProduct(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateIotProductDto,
  ) {
    return this.service.updateProduct(id, body);
  }

  @Delete('product/:id')
  @RequirePermissions('iot:product:delete')
  @ApiOperation({ summary: '删除 IoT 产品' })
  removeProduct(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeProduct(id);
  }

  // ---- ThingModel ----
  @Get('thing-model/page')
  @RequirePermissions('iot:thing-model:query')
  @ApiOperation({ summary: '分页查询产品物模型功能点' })
  thingModelPage(@Query() query: IotThingModelQueryDto) {
    return this.service.findThingModels(query);
  }

  @Post('thing-model')
  @RequirePermissions('iot:thing-model:create')
  @ApiOperation({ summary: '创建产品物模型功能点' })
  createThingModel(@Body() body: CreateIotThingModelDto) {
    return this.service.createThingModel(body);
  }

  @Put('thing-model/:id')
  @RequirePermissions('iot:thing-model:update')
  @ApiOperation({ summary: '更新产品物模型' })
  updateThingModel(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateIotThingModelDto,
  ) {
    return this.service.updateThingModel(id, body);
  }

  @Delete('thing-model/:id')
  @RequirePermissions('iot:thing-model:delete')
  @ApiOperation({ summary: '删除产品物模型' })
  removeThingModel(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeThingModel(id);
  }

  // ---- Device Group & Device ----
  @Get('device-group/list')
  @RequirePermissions('iot:device-group:query')
  @ApiOperation({ summary: '获取设备分组列表' })
  groupList() {
    return this.service.findDeviceGroups();
  }

  @Post('device-group')
  @RequirePermissions('iot:device-group:create')
  @ApiOperation({ summary: '创建设备分组' })
  createGroup(@Body() body: CreateIotDeviceGroupDto) {
    return this.service.createDeviceGroup(body);
  }

  @Put('device-group/:id')
  @RequirePermissions('iot:device-group:update')
  @ApiOperation({ summary: '更新设备分组' })
  updateGroup(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateIotDeviceGroupDto,
  ) {
    return this.service.updateDeviceGroup(id, body);
  }

  @Delete('device-group/:id')
  @RequirePermissions('iot:device-group:delete')
  @ApiOperation({ summary: '删除设备分组' })
  removeGroup(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeDeviceGroup(id);
  }

  @Get('device/page')
  @RequirePermissions('iot:device:query')
  @ApiOperation({ summary: '分页查询 IoT 设备' })
  devicePage(@Query() query: IotDeviceQueryDto) {
    return this.service.findDevices(query);
  }

  @Get('device/:id')
  @RequirePermissions('iot:device:query')
  @ApiOperation({ summary: '获取 IoT 设备详情及属性影子' })
  deviceOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOneDevice(id);
  }

  @Post('device')
  @RequirePermissions('iot:device:create')
  @ApiOperation({ summary: '注册 IoT 设备（自动生成 DeviceSecret）' })
  createDevice(@Body() body: CreateIotDeviceDto) {
    return this.service.createDevice(body);
  }

  @Put('device/:id/state')
  @RequirePermissions('iot:device:update')
  @ApiOperation({ summary: '更新设备上下线状态' })
  updateDeviceState(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: IotDeviceStateDto,
  ) {
    return this.service.updateDeviceState(id, body.state);
  }

  @Post('device/:id/property/report')
  @RequirePermissions('iot:device:update')
  @ApiOperation({ summary: '模拟/上报设备属性（更新影子并评估告警规则）' })
  reportProperty(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: IotReportPropertyDto,
  ) {
    return this.service.reportDeviceProperty(id, body.properties);
  }

  @Post('device/:id/command')
  @RequirePermissions('iot:device:update')
  @ApiOperation({ summary: '向设备下发控制服务指令' })
  sendCommand(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: IotSendCommandDto,
  ) {
    return this.service.sendDeviceCommand(id, body.method, body.params);
  }

  @Put('device/:id')
  @RequirePermissions('iot:device:update')
  @ApiOperation({ summary: '更新 IoT 设备信息' })
  updateDevice(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateIotDeviceDto,
  ) {
    return this.service.updateDevice(id, body);
  }

  @Delete('device/:id')
  @RequirePermissions('iot:device:delete')
  @ApiOperation({ summary: '删除 IoT 设备' })
  removeDevice(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeDevice(id);
  }
}

@ApiTags('IoT - 告警/消息/OTA与统计')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('iot')
export class IotOpsController {
  constructor(private readonly service: IotOpsService) {}

  @Get('device/message/page')
  @RequirePermissions('iot:device:query')
  @ApiOperation({ summary: '分页查询设备上下行通信日志' })
  messagePage(
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
    @Query('deviceId') deviceId?: string,
    @Query('type') type?: string,
  ) {
    return this.service.findDeviceMessages({ page, pageSize, deviceId, type });
  }

  @Get('alert-config/page')
  @RequirePermissions('iot:alert-config:query')
  @ApiOperation({ summary: '分页查询告警规则配置' })
  alertConfigPage(@Query() query: IotAlertConfigQueryDto) {
    return this.service.findAlertConfigs(query);
  }

  @Post('alert-config')
  @RequirePermissions('iot:alert-config:create')
  @ApiOperation({ summary: '创建告警规则配置' })
  createAlertConfig(@Body() body: CreateIotAlertConfigDto) {
    return this.service.createAlertConfig(body);
  }

  @Put('alert-config/:id')
  @RequirePermissions('iot:alert-config:update')
  @ApiOperation({ summary: '更新告警规则配置' })
  updateAlertConfig(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateIotAlertConfigDto,
  ) {
    return this.service.updateAlertConfig(id, body);
  }

  @Delete('alert-config/:id')
  @RequirePermissions('iot:alert-config:delete')
  @ApiOperation({ summary: '删除告警规则配置' })
  removeAlertConfig(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeAlertConfig(id);
  }

  @Get('alert-record/page')
  @RequirePermissions('iot:alert-record:query')
  @ApiOperation({ summary: '分页查询设备告警触发记录' })
  alertRecordPage(@Query() query: IotAlertRecordQueryDto) {
    return this.service.findAlertRecords(query);
  }

  @Put('alert-record/:id/process')
  @RequirePermissions('iot:alert-record:process')
  @ApiOperation({ summary: '标记告警记录为已处理' })
  processAlertRecord(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: ProcessIotAlertRecordDto,
  ) {
    return this.service.processAlertRecord(id, body.processRemark);
  }

  @Get('ota/firmware/page')
  @RequirePermissions('iot:ota-firmware:query')
  @ApiOperation({ summary: '分页查询 OTA 固件包' })
  firmwarePage(@Query() query: IotOtaFirmwareQueryDto) {
    return this.service.findOtaFirmwares(query);
  }

  @Post('ota/firmware')
  @RequirePermissions('iot:ota-firmware:create')
  @ApiOperation({ summary: '上传登记 OTA 固件' })
  createFirmware(@Body() body: CreateIotOtaFirmwareDto) {
    return this.service.createOtaFirmware(body);
  }

  @Delete('ota/firmware/:id')
  @RequirePermissions('iot:ota-firmware:delete')
  @ApiOperation({ summary: '删除 OTA 固件' })
  removeFirmware(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeOtaFirmware(id);
  }

  @Get('ota/task/page')
  @RequirePermissions('iot:ota-task:query')
  @ApiOperation({ summary: '分页查询 OTA 升级任务' })
  taskPage(@Query() query: IotOtaTaskQueryDto) {
    return this.service.findOtaTasks(query);
  }

  @Post('ota/task')
  @RequirePermissions('iot:ota-task:create')
  @ApiOperation({ summary: '创建 OTA 升级任务' })
  createTask(@Body() body: CreateIotOtaTaskDto) {
    return this.service.createOtaTask(body);
  }

  @Put('ota/task/:id/cancel')
  @RequirePermissions('iot:ota-task:cancel')
  @ApiOperation({ summary: '取消进行中的 OTA 升级任务' })
  cancelTask(@Param('id', ParseIntPipe) id: number) {
    return this.service.cancelOtaTask(id);
  }

  @Get('statistics/summary')
  @RequirePermissions('iot:statistics:query')
  @ApiOperation({ summary: '获取 IoT 平台设备在线率、告警与消息概览' })
  statisticsSummary() {
    return this.service.getStatisticsSummary();
  }
}
