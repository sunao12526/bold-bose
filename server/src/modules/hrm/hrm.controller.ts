import {
  Body,
  Controller,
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
  AuditHrmLeaveDto,
  CalculateHrmPayrollDto,
  CreateHrmContractDto,
  CreateHrmEmployeeDto,
  CreateHrmInsuranceSchemeDto,
  CreateHrmLeaveDto,
  CreateHrmPerformanceDto,
  EvaluateHrmPerformanceDto,
  HrmClockDto,
  HrmEmployeeQueryDto,
  HrmPayrollQueryDto,
  QuitHrmEmployeeDto,
  UpdateHrmEmployeeDto,
} from './dto/hrm.dto';
import { HrmService } from './hrm.service';

@ApiTags('HRM - 人力资源管理')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('hrm')
export class HrmController {
  constructor(private readonly service: HrmService) {}

  // ---- Employee & Contract ----
  @Get('employee/page')
  @RequirePermissions('hrm:employee:query')
  @ApiOperation({ summary: '分页查询员工档案' })
  employeePage(@Query() query: HrmEmployeeQueryDto) {
    return this.service.findEmployees(query);
  }

  @Get('employee/:id')
  @RequirePermissions('hrm:employee:query')
  @ApiOperation({ summary: '获取员工详情' })
  employeeOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOneEmployee(id);
  }

  @Post('employee')
  @RequirePermissions('hrm:employee:create')
  @ApiOperation({ summary: '办理员工入职建档' })
  createEmployee(@Body() body: CreateHrmEmployeeDto) {
    return this.service.createEmployee(body);
  }

  @Put('employee/:id/regular')
  @RequirePermissions('hrm:employee:update')
  @ApiOperation({ summary: '员工转正' })
  regularize(@Param('id', ParseIntPipe) id: number) {
    return this.service.regularizeEmployee(id);
  }

  @Put('employee/:id/quit')
  @RequirePermissions('hrm:employee:update')
  @ApiOperation({ summary: '办理员工离职并终止生效合同' })
  quit(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: QuitHrmEmployeeDto,
  ) {
    return this.service.quitEmployee(id, body.quitDate, body.quitReason);
  }

  @Put('employee/:id')
  @RequirePermissions('hrm:employee:update')
  @ApiOperation({ summary: '更新员工档案' })
  updateEmployee(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateHrmEmployeeDto,
  ) {
    return this.service.updateEmployee(id, body);
  }

  @Get('contract/list')
  @RequirePermissions('hrm:employee:query')
  @ApiOperation({ summary: '查询劳动合同列表' })
  contracts(@Query('employeeId') employeeId?: string) {
    return this.service.findContracts(
      employeeId ? Number(employeeId) : undefined,
    );
  }

  @Post('contract')
  @RequirePermissions('hrm:employee:create')
  @ApiOperation({ summary: '签署员工劳动合同' })
  createContract(@Body() body: CreateHrmContractDto) {
    return this.service.createContract(body);
  }

  // ---- Attendance ----
  @Get('attendance/clock/list')
  @RequirePermissions('hrm:attendance:query')
  @ApiOperation({ summary: '查询考勤打卡记录' })
  clocks(@Query('employeeId') employeeId?: string) {
    return this.service.findClocks(employeeId ? Number(employeeId) : undefined);
  }

  @Post('attendance/clock')
  @ApiOperation({ summary: '员工上下班考勤打卡' })
  clock(@Body() body: HrmClockDto) {
    return this.service.clockInOut(
      body.employeeId,
      body.clockDate,
      body.location,
    );
  }

  @Get('attendance/leave/list')
  @RequirePermissions('hrm:attendance:query')
  @ApiOperation({ summary: '查询员工请假记录' })
  leaves(@Query('employeeId') employeeId?: string) {
    return this.service.findLeaves(employeeId ? Number(employeeId) : undefined);
  }

  @Post('attendance/leave')
  @ApiOperation({ summary: '提交员工请假申请' })
  createLeave(@Body() body: CreateHrmLeaveDto) {
    return this.service.createLeave(body);
  }

  @Put('attendance/leave/:id/audit')
  @RequirePermissions('hrm:attendance:update')
  @ApiOperation({ summary: '审批员工请假申请' })
  auditLeave(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: AuditHrmLeaveDto,
  ) {
    return this.service.auditLeave(id, body.approved);
  }

  // ---- Insurance / Payroll / Performance ----
  @Get('insurance-scheme/list')
  @RequirePermissions('hrm:insurance:query')
  @ApiOperation({ summary: '查询社保方案列表' })
  schemes() {
    return this.service.findInsuranceSchemes();
  }

  @Post('insurance-scheme')
  @RequirePermissions('hrm:insurance:create')
  @ApiOperation({ summary: '创建社保缴纳方案' })
  createScheme(@Body() body: CreateHrmInsuranceSchemeDto) {
    return this.service.createInsuranceScheme(body);
  }

  @Get('payroll/page')
  @RequirePermissions('hrm:payroll:query')
  @ApiOperation({ summary: '分页查询月度薪资台账' })
  payrolls(@Query() query: HrmPayrollQueryDto) {
    return this.service.findPayrolls(query);
  }

  @Post('payroll/calculate')
  @RequirePermissions('hrm:payroll:create')
  @ApiOperation({ summary: '自动核算员工月度薪资（含社保与个税计算）' })
  calculatePayroll(@Body() body: CalculateHrmPayrollDto) {
    return this.service.calculateMonthlyPayroll(body);
  }

  @Put('payroll/:id/pay')
  @RequirePermissions('hrm:payroll:update')
  @ApiOperation({ summary: '确认发放员工月度薪资' })
  paySalary(@Param('id', ParseIntPipe) id: number) {
    return this.service.paySalary(id);
  }

  @Get('performance/list')
  @RequirePermissions('hrm:performance:query')
  @ApiOperation({ summary: '查询绩效评估列表' })
  performances(@Query('employeeId') employeeId?: string) {
    return this.service.findPerformances(
      employeeId ? Number(employeeId) : undefined,
    );
  }

  @Post('performance')
  @RequirePermissions('hrm:performance:create')
  @ApiOperation({ summary: '发起员工绩效考核' })
  createPerformance(@Body() body: CreateHrmPerformanceDto) {
    return this.service.createPerformance(body);
  }

  @Put('performance/:id/evaluate')
  @RequirePermissions('hrm:performance:update')
  @ApiOperation({ summary: '评分并自动评定 S/A/B/C/D 绩效等级' })
  evaluatePerformance(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: EvaluateHrmPerformanceDto,
  ) {
    return this.service.evaluatePerformance(id, body.score, body.comment);
  }

  @Get('statistics/summary')
  @RequirePermissions('hrm:statistics:query')
  @ApiOperation({ summary: '获取 HRM 员工分布与薪资统计概览' })
  statisticsSummary() {
    return this.service.getStatisticsSummary();
  }
}
