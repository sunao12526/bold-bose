import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../shared/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../shared/guards/permissions.guard';
import { RequirePermissions } from '../../shared/decorators/require-permissions.decorator';
import { GoViewDataBySqlDto } from './dto/report.dto';
import { GoViewDataService } from './goview-data.service';

@ApiTags('报表 - GoView 数据源')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('report/go-view/data')
export class GoViewDataController {
  constructor(private readonly service: GoViewDataService) {}

  @Post('get-by-sql')
  @RequirePermissions('report:go-view-data:get-by-sql')
  @ApiOperation({ summary: '通过只读 SELECT SQL 获取 GoView 图表数据' })
  async getBySql(@Body() body: GoViewDataBySqlDto) {
    return this.service.getDataBySQL(body.sql);
  }

  @Get('order-summary')
  @RequirePermissions('report:go-view-data:get-by-http')
  @ApiOperation({ summary: '获取商城订单与会员趋势数据（GoView 标准格式）' })
  async getOrderSummary(@Query('days') days?: string) {
    return this.service.getOrderSummaryData(days ? Number(days) : 7);
  }

  @Post('get-by-http')
  @RequirePermissions('report:go-view-data:get-by-http')
  @ApiOperation({ summary: 'HTTP 动态数据源（支持按天数返回趋势聚合数据）' })
  async getByHttp(@Query('days') days?: string) {
    return this.service.getOrderSummaryData(days ? Number(days) : 30);
  }
}
