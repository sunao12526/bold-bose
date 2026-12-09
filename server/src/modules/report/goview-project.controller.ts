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
import { Log } from '../../shared/decorators/log.decorator';
import {
  CreateGoViewProjectDto,
  GoViewProjectQueryDto,
  UpdateGoViewProjectDto,
} from './dto/report.dto';
import { GoViewProjectService } from './goview-project.service';

@ApiTags('报表 - GoView 大屏项目')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('report/go-view/project')
export class GoViewProjectController {
  constructor(private readonly service: GoViewProjectService) {}

  @Post('create')
  @RequirePermissions('report:go-view-project:create')
  @Log({ module: 'GoView大屏', type: 'CREATE', description: '创建大屏项目' })
  @ApiOperation({ summary: '创建 GoView 大屏项目' })
  async create(@Req() req: any, @Body() body: CreateGoViewProjectDto) {
    return this.service.create(req.user.id, body);
  }

  @Put('update')
  @RequirePermissions('report:go-view-project:update')
  @Log({ module: 'GoView大屏', type: 'UPDATE', description: '更新大屏项目' })
  @ApiOperation({ summary: '更新 GoView 大屏项目' })
  async update(@Req() req: any, @Body() body: UpdateGoViewProjectDto) {
    return this.service.update(req.user.id, body);
  }

  @Get('my-page')
  @RequirePermissions('report:go-view-project:query')
  @ApiOperation({ summary: '分页查询我的 GoView 大屏项目' })
  async myPage(@Req() req: any, @Query() query: GoViewProjectQueryDto) {
    return this.service.findPage(query, req.user.id);
  }

  @Get('page')
  @RequirePermissions('report:go-view-project:query')
  @ApiOperation({ summary: '管理端分页查询所有 GoView 大屏项目' })
  async page(@Query() query: GoViewProjectQueryDto) {
    return this.service.findPage(query);
  }

  @Get(':id')
  @RequirePermissions('report:go-view-project:query')
  @ApiOperation({ summary: '获取 GoView 大屏项目详情' })
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }

  @Delete(':id')
  @RequirePermissions('report:go-view-project:delete')
  @Log({ module: 'GoView大屏', type: 'DELETE', description: '删除大屏项目' })
  @ApiOperation({ summary: '删除 GoView 大屏项目' })
  async remove(@Req() req: any, @Param('id', ParseIntPipe) id: number) {
    return this.service.remove(req.user.id, id);
  }
}
