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
import { CommonStatus } from '@prisma/client';
import { JwtAuthGuard } from '../../../shared/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../../shared/guards/permissions.guard';
import { RequirePermissions } from '../../../shared/decorators/require-permissions.decorator';
import { Public } from '../../../shared/decorators/public.decorator';
import { Log } from '../../../shared/decorators/log.decorator';
import {
  CreateMallSeckillActivityDto,
  CreateMallSeckillConfigDto,
  MallSeckillActivityQueryDto,
  MallSeckillConfigQueryDto,
  UpdateMallSeckillActivityDto,
  UpdateMallSeckillConfigDto,
} from './dto/marketing.dto';
import { MallSeckillService } from './seckill.service';

@ApiTags('商城中心 - 秒杀时段配置')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('mall/seckill/config')
export class MallSeckillConfigController {
  constructor(private readonly service: MallSeckillService) {}

  @Get('simple-list')
  @ApiOperation({ summary: '获取启用的秒杀时段列表' })
  async simpleList() {
    return this.service.findEnabledConfigs();
  }

  @Get('page')
  @RequirePermissions('mall:seckill-config:query')
  @ApiOperation({ summary: '分页查询秒杀时段配置' })
  async page(@Query() query: MallSeckillConfigQueryDto) {
    return this.service.findAllConfigs(query);
  }

  @Get(':id')
  @RequirePermissions('mall:seckill-config:query')
  @ApiOperation({ summary: '获取秒杀时段详情' })
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOneConfig(id);
  }

  @Post()
  @RequirePermissions('mall:seckill-config:create')
  @Log({ module: '秒杀配置', type: 'CREATE', description: '创建秒杀时段' })
  @ApiOperation({ summary: '创建秒杀时段配置' })
  async create(@Body() body: CreateMallSeckillConfigDto) {
    return this.service.createConfig(body);
  }

  @Put(':id')
  @RequirePermissions('mall:seckill-config:update')
  @Log({ module: '秒杀配置', type: 'UPDATE', description: '更新秒杀时段' })
  @ApiOperation({ summary: '更新秒杀时段配置' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateMallSeckillConfigDto,
  ) {
    return this.service.updateConfig(id, body);
  }

  @Delete(':id')
  @RequirePermissions('mall:seckill-config:delete')
  @Log({ module: '秒杀配置', type: 'DELETE', description: '删除秒杀时段' })
  @ApiOperation({ summary: '删除秒杀时段配置' })
  async remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeConfig(id);
  }
}

@ApiTags('商城中心 - 秒杀活动')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('mall/seckill/activity')
export class MallSeckillActivityController {
  constructor(private readonly service: MallSeckillService) {}

  @Get('page')
  @RequirePermissions('mall:seckill-activity:query')
  @ApiOperation({ summary: '分页查询秒杀活动' })
  async page(@Query() query: MallSeckillActivityQueryDto) {
    return this.service.findAllActivities(query);
  }

  @Get(':id')
  @RequirePermissions('mall:seckill-activity:query')
  @ApiOperation({ summary: '获取秒杀活动详情' })
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOneActivity(id);
  }

  @Post()
  @RequirePermissions('mall:seckill-activity:create')
  @Log({ module: '秒杀活动', type: 'CREATE', description: '创建秒杀活动' })
  @ApiOperation({ summary: '创建秒杀活动' })
  async create(@Body() body: CreateMallSeckillActivityDto) {
    return this.service.createActivity(body);
  }

  @Put(':id/close')
  @RequirePermissions('mall:seckill-activity:close')
  @ApiOperation({ summary: '关闭秒杀活动' })
  async close(@Param('id', ParseIntPipe) id: number) {
    return this.service.closeActivity(id);
  }

  @Put(':id')
  @RequirePermissions('mall:seckill-activity:update')
  @ApiOperation({ summary: '更新秒杀活动' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateMallSeckillActivityDto,
  ) {
    return this.service.updateActivity(id, body);
  }

  @Delete(':id')
  @RequirePermissions('mall:seckill-activity:delete')
  @ApiOperation({ summary: '删除秒杀活动' })
  async remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeActivity(id);
  }
}

@ApiTags('C端 - 秒杀活动')
@Public()
@Controller('app-api/mall/seckill')
export class AppSeckillController {
  constructor(private readonly service: MallSeckillService) {}

  @Get('config/list')
  @ApiOperation({ summary: '获取当前启用的秒杀时段列表' })
  async configList() {
    return this.service.findEnabledConfigs();
  }

  @Get('activity/page')
  @ApiOperation({ summary: '分页查询秒杀活动' })
  async activityPage(@Query() query: MallSeckillActivityQueryDto) {
    return this.service.findAllActivities({
      ...query,
      status: CommonStatus.ENABLE,
    });
  }

  @Get('activity/:id')
  @ApiOperation({ summary: '获取秒杀活动详情' })
  async activityDetail(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOneActivity(id);
  }
}
