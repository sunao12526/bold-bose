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
  CreateFmsAccountSetDto,
  CreateFmsCurrencyDto,
  CreateFmsSubjectDto,
  CreateFmsVoucherDto,
  CreateFmsVoucherWordDto,
  FmsClosePeriodDto,
  FmsVoucherQueryDto,
  UpdateFmsSubjectDto,
} from './dto/fms.dto';
import { FmsService } from './fms.service';

@ApiTags('FMS - 财务会计核算与报表')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('fms')
export class FmsController {
  constructor(private readonly service: FmsService) {}

  @Get('account-set/list')
  @RequirePermissions('fms:account-set:query')
  @ApiOperation({ summary: '获取财务账套列表' })
  accountSets() {
    return this.service.findAccountSets();
  }

  @Post('account-set')
  @RequirePermissions('fms:account-set:create')
  @ApiOperation({ summary: '创建财务账套' })
  createAccountSet(@Body() body: CreateFmsAccountSetDto) {
    return this.service.createAccountSet(body);
  }

  @Get('currency/list')
  @RequirePermissions('fms:currency:query')
  @ApiOperation({ summary: '查询账套币别汇率列表' })
  currencies(@Query('accountSetId', ParseIntPipe) accountSetId: number) {
    return this.service.findCurrencies(accountSetId);
  }

  @Post('currency')
  @RequirePermissions('fms:currency:create')
  @ApiOperation({ summary: '新增账套币别' })
  createCurrency(@Body() body: CreateFmsCurrencyDto) {
    return this.service.createCurrency(body);
  }

  @Get('subject/list')
  @RequirePermissions('fms:subject:query')
  @ApiOperation({ summary: '查询账套会计科目表' })
  subjects(@Query('accountSetId', ParseIntPipe) accountSetId: number) {
    return this.service.findSubjects(accountSetId);
  }

  @Post('subject')
  @RequirePermissions('fms:subject:create')
  @ApiOperation({ summary: '新增会计科目' })
  createSubject(@Body() body: CreateFmsSubjectDto) {
    return this.service.createSubject(body);
  }

  @Put('subject/:id')
  @RequirePermissions('fms:subject:update')
  @ApiOperation({ summary: '更新会计科目' })
  updateSubject(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateFmsSubjectDto,
  ) {
    return this.service.updateSubject(id, body);
  }

  @Get('voucher-word/list')
  @RequirePermissions('fms:voucher-word:query')
  @ApiOperation({ summary: '查询凭证字配置' })
  voucherWords(@Query('accountSetId', ParseIntPipe) accountSetId: number) {
    return this.service.findVoucherWords(accountSetId);
  }

  @Post('voucher-word')
  @RequirePermissions('fms:voucher-word:create')
  @ApiOperation({ summary: '创建凭证字配置' })
  createVoucherWord(@Body() body: CreateFmsVoucherWordDto) {
    return this.service.createVoucherWord(body);
  }

  @Get('voucher/page')
  @RequirePermissions('fms:voucher:query')
  @ApiOperation({ summary: '分页查询记账凭证' })
  vouchers(@Query() query: FmsVoucherQueryDto) {
    return this.service.findVouchers(query);
  }

  @Get('voucher/:id')
  @RequirePermissions('fms:voucher:query')
  @ApiOperation({ summary: '获取记账凭证及分录详情' })
  voucherOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOneVoucher(id);
  }

  @Post('voucher')
  @RequirePermissions('fms:voucher:create')
  @ApiOperation({ summary: '录入记账凭证（强制校验借贷平衡与期间未结账）' })
  createVoucher(@Req() req: any, @Body() body: CreateFmsVoucherDto) {
    return this.service.createVoucher(req.user.id, body);
  }

  @Put('voucher/:id/audit')
  @RequirePermissions('fms:voucher:audit')
  @ApiOperation({ summary: '审核记账凭证' })
  auditVoucher(@Req() req: any, @Param('id', ParseIntPipe) id: number) {
    return this.service.auditVoucher(id, req.user.id);
  }

  @Put('voucher/:id/post')
  @RequirePermissions('fms:voucher:post')
  @ApiOperation({ summary: '过账记入总账' })
  postVoucher(@Req() req: any, @Param('id', ParseIntPipe) id: number) {
    return this.service.postVoucher(id, req.user.id);
  }

  @Put('voucher/:id/unpost')
  @RequirePermissions('fms:voucher:post')
  @ApiOperation({ summary: '反过账凭证' })
  unpostVoucher(@Param('id', ParseIntPipe) id: number) {
    return this.service.unpostVoucher(id);
  }

  @Delete('voucher/:id')
  @RequirePermissions('fms:voucher:delete')
  @ApiOperation({ summary: '删除草稿凭证' })
  removeVoucher(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeVoucher(id);
  }

  @Get('ledger/trial-balance')
  @RequirePermissions('fms:ledger:query')
  @ApiOperation({ summary: '查询总账与科目试算平衡表' })
  trialBalance(
    @Query('accountSetId', ParseIntPipe) accountSetId: number,
    @Query('period') period?: string,
  ) {
    return this.service.getTrialBalance(accountSetId, period);
  }

  @Get('report/statements')
  @RequirePermissions('fms:report:query')
  @ApiOperation({ summary: '获取资产负债表与利润表汇总数据' })
  statements(
    @Query('accountSetId', ParseIntPipe) accountSetId: number,
    @Query('period') period?: string,
  ) {
    return this.service.getFinancialStatements(accountSetId, period);
  }

  @Post('closing/close')
  @RequirePermissions('fms:closing:close')
  @ApiOperation({ summary: '执行会计期间期末结账' })
  closePeriod(@Req() req: any, @Body() body: FmsClosePeriodDto) {
    return this.service.closePeriod(
      body.accountSetId,
      body.period,
      req.user.id,
    );
  }
}
