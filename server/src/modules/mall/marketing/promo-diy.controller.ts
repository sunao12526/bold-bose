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
import {
  CreateMallDiyPageDto,
  CreateMallDiyTemplateDto,
  CreateMallPromoActivityDto,
  MallDiyQueryDto,
  MallPromoActivityQueryDto,
  UpdateMallDiyPageDto,
  UpdateMallDiyTemplateDto,
  UpdateMallPromoActivityDto,
} from './dto/marketing.dto';
import { MallPromoDiyService } from './promo-diy.service';

@ApiTags('商城中心 - 满减/折扣/积分活动')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('mall/promotion/activity')
export class MallPromoActivityController {
  constructor(private readonly service: MallPromoDiyService) {}

  @Get('page')
  @RequirePermissions('mall:promotion-activity:query')
  @ApiOperation({ summary: '分页查询满减/折扣/积分活动' })
  async page(@Query() query: MallPromoActivityQueryDto) {
    return this.service.findActivities(query);
  }

  @Get(':id')
  @RequirePermissions('mall:promotion-activity:query')
  @ApiOperation({ summary: '获取营销活动详情' })
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOneActivity(id);
  }

  @Post()
  @RequirePermissions('mall:promotion-activity:create')
  @ApiOperation({ summary: '创建营销活动' })
  async create(@Body() body: CreateMallPromoActivityDto) {
    return this.service.createActivity(body);
  }

  @Put(':id/close')
  @RequirePermissions('mall:promotion-activity:update')
  @ApiOperation({ summary: '关闭营销活动' })
  async close(@Param('id', ParseIntPipe) id: number) {
    return this.service.closeActivity(id);
  }

  @Put(':id')
  @RequirePermissions('mall:promotion-activity:update')
  @ApiOperation({ summary: '更新营销活动' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateMallPromoActivityDto,
  ) {
    return this.service.updateActivity(id, body);
  }

  @Delete(':id')
  @RequirePermissions('mall:promotion-activity:delete')
  @ApiOperation({ summary: '删除营销活动' })
  async remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeActivity(id);
  }
}

@ApiTags('C端 - 满减/折扣/积分活动')
@Public()
@Controller('app-api/mall/promotion/activity')
export class AppPromoActivityController {
  constructor(private readonly service: MallPromoDiyService) {}

  @Get('page')
  @ApiOperation({ summary: '分页查询启用中的营销活动' })
  async page(@Query() query: MallPromoActivityQueryDto) {
    return this.service.findActivities({
      ...query,
      status: CommonStatus.ENABLE,
    });
  }

  @Get(':id')
  @ApiOperation({ summary: '获取营销活动详情' })
  async detail(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOneActivity(id);
  }
}

@ApiTags('商城中心 - 装修模板')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('mall/diy/template')
export class MallDiyTemplateController {
  constructor(private readonly service: MallPromoDiyService) {}

  @Get('page')
  @RequirePermissions('mall:diy-template:query')
  @ApiOperation({ summary: '分页查询装修模板' })
  async page(@Query() query: MallDiyQueryDto) {
    return this.service.findTemplates(query);
  }

  @Get(':id')
  @RequirePermissions('mall:diy-template:query')
  @ApiOperation({ summary: '获取装修模板详情' })
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOneTemplate(id);
  }

  @Post()
  @RequirePermissions('mall:diy-template:create')
  @ApiOperation({ summary: '创建装修模板' })
  async create(@Body() body: CreateMallDiyTemplateDto) {
    return this.service.createTemplate(body);
  }

  @Put(':id/use')
  @RequirePermissions('mall:diy-template:use')
  @ApiOperation({ summary: '启用指定装修模板' })
  async use(@Param('id', ParseIntPipe) id: number) {
    return this.service.useTemplate(id);
  }

  @Put(':id')
  @RequirePermissions('mall:diy-template:update')
  @ApiOperation({ summary: '更新装修模板' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateMallDiyTemplateDto,
  ) {
    return this.service.updateTemplate(id, body);
  }

  @Delete(':id')
  @RequirePermissions('mall:diy-template:delete')
  @ApiOperation({ summary: '删除装修模板' })
  async remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeTemplate(id);
  }
}

@ApiTags('商城中心 - 装修页面')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('mall/diy/page')
export class MallDiyPageController {
  constructor(private readonly service: MallPromoDiyService) {}

  @Get('page')
  @RequirePermissions('mall:diy-page:query')
  @ApiOperation({ summary: '分页查询装修页面' })
  async page(@Query() query: MallDiyQueryDto) {
    return this.service.findPages(query);
  }

  @Get(':id')
  @RequirePermissions('mall:diy-page:query')
  @ApiOperation({ summary: '获取装修页面详情' })
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOnePage(id);
  }

  @Post()
  @RequirePermissions('mall:diy-page:create')
  @ApiOperation({ summary: '创建装修页面' })
  async create(@Body() body: CreateMallDiyPageDto) {
    return this.service.createPage(body);
  }

  @Put(':id')
  @RequirePermissions('mall:diy-page:update')
  @ApiOperation({ summary: '更新装修页面' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateMallDiyPageDto,
  ) {
    return this.service.updatePage(id, body);
  }

  @Delete(':id')
  @RequirePermissions('mall:diy-page:delete')
  @ApiOperation({ summary: '删除装修页面' })
  async remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.removePage(id);
  }
}

@ApiTags('C端 - 商城装修')
@Public()
@Controller('app-api/mall/diy')
export class AppDiyController {
  constructor(private readonly service: MallPromoDiyService) {}

  @Get('template/used')
  @ApiOperation({ summary: '获取当前生效的商城首页装修模板及页面配置' })
  async usedTemplate() {
    return this.service.getUsedTemplate();
  }

  @Get('page/:id')
  @ApiOperation({ summary: '获取指定装修页面详情' })
  async getPage(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOnePage(id);
  }
}
