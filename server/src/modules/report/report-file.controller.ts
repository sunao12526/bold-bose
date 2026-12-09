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
  CreateReportFileDto,
  ReportFileQueryDto,
  UpdateReportFileDto,
} from './dto/report.dto';
import { ReportFileService } from './report-file.service';

@ApiTags('报表 - 报表模板文件')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('report/file')
export class ReportFileController {
  constructor(private readonly service: ReportFileService) {}

  @Get('page')
  @RequirePermissions('report:file:query')
  @ApiOperation({ summary: '分页查询报表文件' })
  async page(@Query() query: ReportFileQueryDto) {
    return this.service.findAll(query);
  }

  @Get(':id')
  @RequirePermissions('report:file:query')
  @ApiOperation({ summary: '获取报表文件详情' })
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }

  @Post()
  @RequirePermissions('report:file:create')
  @Log({ module: '报表文件', type: 'CREATE', description: '创建报表文件' })
  @ApiOperation({ summary: '创建报表文件' })
  async create(@Req() req: any, @Body() body: CreateReportFileDto) {
    return this.service.create(req.user.id, body);
  }

  @Put(':id')
  @RequirePermissions('report:file:update')
  @Log({ module: '报表文件', type: 'UPDATE', description: '更新报表文件' })
  @ApiOperation({ summary: '更新报表文件' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateReportFileDto,
  ) {
    return this.service.update(id, body);
  }

  @Delete(':id')
  @RequirePermissions('report:file:delete')
  @Log({ module: '报表文件', type: 'DELETE', description: '删除报表文件' })
  @ApiOperation({ summary: '删除报表文件' })
  async remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.remove(id);
  }
}
