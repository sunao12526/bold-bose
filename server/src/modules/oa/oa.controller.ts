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
  AuditOaApplyDto,
  BookOaMeetingRoomDto,
  CreateOaAnnouncementDto,
  CreateOaMeetingRoomDto,
  CreateOaOfficialDocDto,
  CreateOaReimbursementDto,
  CreateOaScheduleDto,
  CreateOaSealApplyDto,
  CreateOaSealDto,
  CreateOaVehicleApplyDto,
  CreateOaVehicleDto,
  OaAnnouncementQueryDto,
  ReturnOaVehicleDto,
  UpdateOaAnnouncementDto,
} from './dto/oa.dto';
import { OaService } from './oa.service';

@ApiTags('OA - 企业协同办公')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('oa')
export class OaController {
  constructor(private readonly service: OaService) {}

  // ---- Announcement & Schedule ----
  @Get('announcement/page')
  @ApiOperation({ summary: '分页查询 OA 通知公告' })
  announcementPage(@Query() query: OaAnnouncementQueryDto) {
    return this.service.findAnnouncements(query);
  }

  @Post('announcement')
  @RequirePermissions('oa:announcement:create')
  @ApiOperation({ summary: '发布 OA 公告' })
  createAnnouncement(
    @Req() req: any,
    @Body() body: CreateOaAnnouncementDto,
  ) {
    return this.service.createAnnouncement(req.user.id, body);
  }

  @Put('announcement/:id')
  @RequirePermissions('oa:announcement:update')
  @ApiOperation({ summary: '更新 OA 公告' })
  updateAnnouncement(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateOaAnnouncementDto,
  ) {
    return this.service.updateAnnouncement(id, body);
  }

  @Delete('announcement/:id')
  @RequirePermissions('oa:announcement:delete')
  @ApiOperation({ summary: '删除 OA 公告' })
  removeAnnouncement(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeAnnouncement(id);
  }

  @Get('schedule/my-list')
  @ApiOperation({ summary: '获取我的日程列表' })
  mySchedules(@Req() req: any) {
    return this.service.findMySchedules(req.user.id);
  }

  @Post('schedule')
  @ApiOperation({ summary: '创建个人日程' })
  createSchedule(@Req() req: any, @Body() body: CreateOaScheduleDto) {
    return this.service.createSchedule(req.user.id, body);
  }

  @Delete('schedule/:id')
  @ApiOperation({ summary: '删除个人日程' })
  removeSchedule(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeSchedule(id);
  }

  // ---- Meeting Room ----
  @Get('meeting-room/list')
  @ApiOperation({ summary: '查询会议室列表' })
  meetingRooms() {
    return this.service.findMeetingRooms();
  }

  @Post('meeting-room')
  @RequirePermissions('oa:meeting-room:create')
  @ApiOperation({ summary: '创建会议室' })
  createMeetingRoom(@Body() body: CreateOaMeetingRoomDto) {
    return this.service.createMeetingRoom(body);
  }

  @Get('meeting-room/booking/list')
  @ApiOperation({ summary: '查询会议室预定记录' })
  bookings(@Query('roomId') roomId?: string) {
    return this.service.findMeetingBookings(
      roomId ? Number(roomId) : undefined,
    );
  }

  @Post('meeting-room/booking')
  @ApiOperation({ summary: '预定会议室（自动检测时间段冲突）' })
  bookRoom(@Req() req: any, @Body() body: BookOaMeetingRoomDto) {
    return this.service.bookMeetingRoom(req.user.id, body);
  }

  @Put('meeting-room/booking/:id/cancel')
  @ApiOperation({ summary: '取消会议室预定' })
  cancelBooking(@Param('id', ParseIntPipe) id: number) {
    return this.service.cancelBooking(id);
  }

  // ---- Vehicle / Seal / Reimbursement / OfficialDoc ----
  @Get('vehicle/list')
  @ApiOperation({ summary: '查询公司车辆列表' })
  vehicles() {
    return this.service.findVehicles();
  }

  @Post('vehicle')
  @RequirePermissions('oa:vehicle:create')
  @ApiOperation({ summary: '登记公车档案' })
  createVehicle(@Body() body: CreateOaVehicleDto) {
    return this.service.createVehicle(body);
  }

  @Get('vehicle/apply/list')
  @ApiOperation({ summary: '查询用车申请记录' })
  vehicleApplies() {
    return this.service.findVehicleApplies();
  }

  @Post('vehicle/apply')
  @ApiOperation({ summary: '提交用车申请' })
  createVehicleApply(
    @Req() req: any,
    @Body() body: CreateOaVehicleApplyDto,
  ) {
    return this.service.createVehicleApply(req.user.id, body);
  }

  @Put('vehicle/apply/:id/audit')
  @RequirePermissions('oa:vehicle:audit')
  @ApiOperation({ summary: '审批用车申请' })
  auditVehicleApply(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: AuditOaApplyDto,
  ) {
    return this.service.auditVehicleApply(id, body.approved);
  }

  @Put('vehicle/apply/:id/return')
  @ApiOperation({ summary: '归还公车并登记行驶里程' })
  returnVehicle(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: ReturnOaVehicleDto,
  ) {
    return this.service.returnVehicle(id, body.returnMileage);
  }

  @Get('seal/list')
  @ApiOperation({ summary: '查询印章台账' })
  seals() {
    return this.service.findSeals();
  }

  @Post('seal')
  @RequirePermissions('oa:seal:create')
  @ApiOperation({ summary: '登记印章档案' })
  createSeal(@Body() body: CreateOaSealDto) {
    return this.service.createSeal(body);
  }

  @Get('seal/apply/list')
  @ApiOperation({ summary: '查询用印申请记录' })
  sealApplies() {
    return this.service.findSealApplies();
  }

  @Post('seal/apply')
  @ApiOperation({ summary: '提交用印申请' })
  createSealApply(@Req() req: any, @Body() body: CreateOaSealApplyDto) {
    return this.service.createSealApply(req.user.id, body);
  }

  @Put('seal/apply/:id/audit')
  @RequirePermissions('oa:seal:audit')
  @ApiOperation({ summary: '审批用印申请' })
  auditSealApply(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: AuditOaApplyDto,
  ) {
    return this.service.auditSealApply(id, body.approved);
  }

  @Get('reimbursement/list')
  @ApiOperation({ summary: '查询费用/差旅报销单' })
  reimbursements(@Query('userId') userId?: string) {
    return this.service.findReimbursements(
      userId ? Number(userId) : undefined,
    );
  }

  @Post('reimbursement')
  @ApiOperation({ summary: '提交费用/差旅报销单' })
  createReimbursement(
    @Req() req: any,
    @Body() body: CreateOaReimbursementDto,
  ) {
    return this.service.createReimbursement(req.user.id, body);
  }

  @Put('reimbursement/:id/audit')
  @RequirePermissions('oa:reimbursement:audit')
  @ApiOperation({ summary: '审批报销单' })
  auditReimbursement(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: AuditOaApplyDto,
  ) {
    return this.service.auditReimbursement(id, body.approved);
  }

  @Put('reimbursement/:id/pay')
  @RequirePermissions('oa:reimbursement:audit')
  @ApiOperation({ summary: '确认报销打款' })
  payReimbursement(@Param('id', ParseIntPipe) id: number) {
    return this.service.payReimbursement(id);
  }

  @Get('official-doc/list')
  @ApiOperation({ summary: '查询收发文公文列表' })
  officialDocs(@Query('direction') direction?: string) {
    return this.service.findOfficialDocs(
      direction ? Number(direction) : undefined,
    );
  }

  @Post('official-doc')
  @RequirePermissions('oa:official-doc:create')
  @ApiOperation({ summary: '拟稿收/发公文' })
  createOfficialDoc(@Req() req: any, @Body() body: CreateOaOfficialDocDto) {
    return this.service.createOfficialDoc(req.user.id, body);
  }

  @Put('official-doc/:id/handle')
  @RequirePermissions('oa:official-doc:update')
  @ApiOperation({ summary: '签发或签收公文' })
  handleOfficialDoc(@Param('id', ParseIntPipe) id: number) {
    return this.service.handleOfficialDoc(id);
  }

  @Get('statistics/summary')
  @RequirePermissions('oa:statistics:query')
  @ApiOperation({ summary: '获取 OA 协同办公待办与资源概览' })
  statisticsSummary() {
    return this.service.getStatisticsSummary();
  }
}
