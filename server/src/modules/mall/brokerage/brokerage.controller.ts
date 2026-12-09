import {
  Body,
  Controller,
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
import { JwtAuthGuard } from '../../../shared/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../../shared/guards/permissions.guard';
import { RequirePermissions } from '../../../shared/decorators/require-permissions.decorator';
import { Public } from '../../../shared/decorators/public.decorator';
import { Log } from '../../../shared/decorators/log.decorator';
import { MemberAuthGuard } from '../../member/app/member-auth.guard';
import {
  AuditMallBrokerageWithdrawDto,
  BindMallBrokerageUserDto,
  CreateMallBrokerageWithdrawDto,
  MallBrokerageRecordQueryDto,
  MallBrokerageUserQueryDto,
  MallBrokerageWithdrawQueryDto,
  UpdateMallBrokerageBindDto,
  UpdateMallBrokerageEnabledDto,
} from './dto/brokerage.dto';
import { MallBrokerageService } from './brokerage.service';

@ApiTags('商城中心 - 分销推广管理')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('mall/brokerage')
export class MallBrokerageController {
  constructor(private readonly service: MallBrokerageService) {}

  @Get('user/page')
  @RequirePermissions('mall:brokerage-user:query')
  @ApiOperation({ summary: '分页查询分销推广员列表' })
  async userPage(@Query() query: MallBrokerageUserQueryDto) {
    return this.service.findUsers(query);
  }

  @Put('user/update-enabled')
  @RequirePermissions('mall:brokerage-user:update-brokerage-enable')
  @Log({ module: '分销管理', type: 'UPDATE', description: '更新分销资格' })
  @ApiOperation({ summary: '开通或关闭会员分销推广资格' })
  async updateEnabled(@Body() body: UpdateMallBrokerageEnabledDto) {
    return this.service.updateBrokerageEnabled(body.userId, body.enabled);
  }

  @Put('user/update-bind')
  @RequirePermissions('mall:brokerage-user:update-bind-user')
  @Log({ module: '分销管理', type: 'UPDATE', description: '修改分销绑定关系' })
  @ApiOperation({ summary: '修改分销推广员上级绑定关系' })
  async updateBind(@Body() body: UpdateMallBrokerageBindDto) {
    return this.service.updateBindUser(body.userId, body.bindUserId);
  }

  @Get('record/page')
  @RequirePermissions('mall:brokerage-record:query')
  @ApiOperation({ summary: '分页查询佣金流水记录' })
  async recordPage(@Query() query: MallBrokerageRecordQueryDto) {
    return this.service.findRecords(query);
  }

  @Put('record/:id/unfreeze')
  @RequirePermissions('mall:brokerage-record:query')
  @Log({ module: '分销管理', type: 'UPDATE', description: '解冻佣金流水' })
  @ApiOperation({ summary: '手动解冻待结算佣金并转入可用余额' })
  async unfreeze(@Param('id', ParseIntPipe) id: number) {
    return this.service.unfreezeRecord(id);
  }

  @Get('withdraw/page')
  @RequirePermissions('mall:brokerage-withdraw:query')
  @ApiOperation({ summary: '分页查询佣金提现申请' })
  async withdrawPage(@Query() query: MallBrokerageWithdrawQueryDto) {
    return this.service.findWithdraws(query);
  }

  @Put('withdraw/:id/audit')
  @RequirePermissions('mall:brokerage-withdraw:audit')
  @Log({ module: '分销提现', type: 'UPDATE', description: '审核佣金提现' })
  @ApiOperation({ summary: '审核佣金提现申请（通过/驳回退回余额）' })
  async audit(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: AuditMallBrokerageWithdrawDto,
  ) {
    return this.service.auditWithdraw(id, body.approved, body.auditReason);
  }
}

@ApiTags('C端 - 分销中心')
@Public()
@UseGuards(MemberAuthGuard)
@ApiBearerAuth('JWT-auth')
@Controller('app-api/mall/brokerage')
export class AppBrokerageController {
  constructor(private readonly service: MallBrokerageService) {}

  @Get('summary')
  @ApiOperation({ summary: '获取我的分销佣金统计概览' })
  async summary(@Req() req: any) {
    return this.service.getUserSummary(req.user.id);
  }

  @Put('bind-user')
  @ApiOperation({ summary: '绑定上级分销推广人' })
  async bindUser(@Req() req: any, @Body() body: BindMallBrokerageUserDto) {
    return this.service.bindUser(req.user.id, body.bindUserId);
  }

  @Get('record/page')
  @ApiOperation({ summary: '分页查询我的佣金流水记录' })
  async recordPage(
    @Req() req: any,
    @Query() query: MallBrokerageRecordQueryDto,
  ) {
    return this.service.findRecords({ ...query, userId: req.user.id });
  }

  @Post('withdraw/create')
  @ApiOperation({ summary: '发起佣金提现申请' })
  async createWithdraw(
    @Req() req: any,
    @Body() body: CreateMallBrokerageWithdrawDto,
  ) {
    return this.service.createWithdraw(req.user.id, body);
  }

  @Get('withdraw/page')
  @ApiOperation({ summary: '分页查询我的提现记录' })
  async withdrawPage(
    @Req() req: any,
    @Query() query: MallBrokerageWithdrawQueryDto,
  ) {
    return this.service.findWithdraws({ ...query, userId: req.user.id });
  }
}
