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
import { CommonStatus } from '@prisma/client';
import { JwtAuthGuard } from '../../../shared/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../../shared/guards/permissions.guard';
import { RequirePermissions } from '../../../shared/decorators/require-permissions.decorator';
import { Public } from '../../../shared/decorators/public.decorator';
import { MemberAuthGuard } from '../../member/app/member-auth.guard';
import {
  CreateMallBargainDto,
  CreateMallBargainRecordDto,
  CreateMallCombinationDto,
  HelpMallBargainDto,
  JoinMallCombinationDto,
  MallBargainQueryDto,
  MallCombinationQueryDto,
  UpdateMallBargainDto,
  UpdateMallCombinationDto,
} from './dto/marketing.dto';
import { MallGroupBargainService } from './group-bargain.service';

@ApiTags('商城中心 - 拼团管理')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('mall/combination')
export class MallCombinationController {
  constructor(private readonly service: MallGroupBargainService) {}

  @Get('activity/page')
  @RequirePermissions('mall:combination-activity:query')
  @ApiOperation({ summary: '分页查询拼团活动' })
  async activityPage(@Query() query: MallCombinationQueryDto) {
    return this.service.findCombinationActivities(query);
  }

  @Get('activity/:id')
  @RequirePermissions('mall:combination-activity:query')
  @ApiOperation({ summary: '获取拼团活动详情' })
  async activityOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOneCombinationActivity(id);
  }

  @Post('activity')
  @RequirePermissions('mall:combination-activity:create')
  @ApiOperation({ summary: '创建拼团活动' })
  async createActivity(@Body() body: CreateMallCombinationDto) {
    return this.service.createCombinationActivity(body);
  }

  @Put('activity/:id/close')
  @RequirePermissions('mall:combination-activity:close')
  @ApiOperation({ summary: '关闭拼团活动' })
  async closeActivity(@Param('id', ParseIntPipe) id: number) {
    return this.service.closeCombinationActivity(id);
  }

  @Put('activity/:id')
  @RequirePermissions('mall:combination-activity:update')
  @ApiOperation({ summary: '更新拼团活动' })
  async updateActivity(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateMallCombinationDto,
  ) {
    return this.service.updateCombinationActivity(id, body);
  }

  @Get('record/page')
  @RequirePermissions('mall:combination-record:query')
  @ApiOperation({ summary: '分页查询拼团记录' })
  async recordPage(
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
    @Query('activityId') activityId?: string,
    @Query('status') status?: string,
  ) {
    return this.service.findCombinationRecords({
      page,
      pageSize,
      activityId,
      status,
    });
  }
}

@ApiTags('C端 - 拼团活动')
@Public()
@Controller('app-api/mall/combination')
export class AppCombinationController {
  constructor(private readonly service: MallGroupBargainService) {}

  @Get('activity/page')
  @ApiOperation({ summary: '分页查询拼团活动' })
  async activityPage(@Query() query: MallCombinationQueryDto) {
    return this.service.findCombinationActivities({
      ...query,
      status: CommonStatus.ENABLE,
    });
  }

  @Get('activity/:id')
  @ApiOperation({ summary: '获取拼团活动详情' })
  async activityDetail(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOneCombinationActivity(id);
  }

  @UseGuards(MemberAuthGuard)
  @Post('record/join')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: '开团或参与拼团' })
  async join(@Req() req: any, @Body() body: JoinMallCombinationDto) {
    return this.service.joinOrCreateGroup(req.user.id, body);
  }

  @UseGuards(MemberAuthGuard)
  @Get('record/my-page')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: '分页查询我的拼团记录' })
  async myPage(
    @Req() req: any,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.service.findCombinationRecords({
      page,
      pageSize,
      userId: req.user.id,
    });
  }
}

@ApiTags('商城中心 - 砍价管理')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('mall/bargain')
export class MallBargainController {
  constructor(private readonly service: MallGroupBargainService) {}

  @Get('activity/page')
  @RequirePermissions('mall:bargain-activity:query')
  @ApiOperation({ summary: '分页查询砍价活动' })
  async activityPage(@Query() query: MallBargainQueryDto) {
    return this.service.findBargainActivities(query);
  }

  @Get('activity/:id')
  @RequirePermissions('mall:bargain-activity:query')
  @ApiOperation({ summary: '获取砍价活动详情' })
  async activityOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOneBargainActivity(id);
  }

  @Post('activity')
  @RequirePermissions('mall:bargain-activity:create')
  @ApiOperation({ summary: '创建砍价活动' })
  async createActivity(@Body() body: CreateMallBargainDto) {
    return this.service.createBargainActivity(body);
  }

  @Put('activity/:id/close')
  @RequirePermissions('mall:bargain-activity:close')
  @ApiOperation({ summary: '关闭砍价活动' })
  async closeActivity(@Param('id', ParseIntPipe) id: number) {
    return this.service.closeBargainActivity(id);
  }

  @Put('activity/:id')
  @RequirePermissions('mall:bargain-activity:update')
  @ApiOperation({ summary: '更新砍价活动' })
  async updateActivity(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateMallBargainDto,
  ) {
    return this.service.updateBargainActivity(id, body);
  }

  @Get('record/page')
  @RequirePermissions('mall:bargain-record:query')
  @ApiOperation({ summary: '分页查询砍价记录' })
  async recordPage(
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
    @Query('activityId') activityId?: string,
    @Query('status') status?: string,
  ) {
    return this.service.findBargainRecords({
      page,
      pageSize,
      activityId,
      status,
    });
  }
}

@ApiTags('C端 - 砍价活动')
@Public()
@Controller('app-api/mall/bargain')
export class AppBargainController {
  constructor(private readonly service: MallGroupBargainService) {}

  @Get('activity/page')
  @ApiOperation({ summary: '分页查询砍价活动' })
  async activityPage(@Query() query: MallBargainQueryDto) {
    return this.service.findBargainActivities({
      ...query,
      status: CommonStatus.ENABLE,
    });
  }

  @Get('activity/:id')
  @ApiOperation({ summary: '获取砍价活动详情' })
  async activityDetail(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOneBargainActivity(id);
  }

  @UseGuards(MemberAuthGuard)
  @Post('record/create')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: '发起砍价任务' })
  async createRecord(
    @Req() req: any,
    @Body() body: CreateMallBargainRecordDto,
  ) {
    return this.service.createBargainRecord(req.user.id, body.activityId);
  }

  @UseGuards(MemberAuthGuard)
  @Post('help/create')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: '好友砍价助力一刀' })
  async help(@Req() req: any, @Body() body: HelpMallBargainDto) {
    return this.service.helpBargain(req.user.id, body.recordId);
  }

  @UseGuards(MemberAuthGuard)
  @Get('record/my-page')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: '分页查询我的砍价记录' })
  async myPage(
    @Req() req: any,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.service.findBargainRecords({
      page,
      pageSize,
      userId: req.user.id,
    });
  }
}
