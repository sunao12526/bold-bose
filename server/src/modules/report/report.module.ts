import { Module } from '@nestjs/common';
import { GoViewProjectService } from './goview-project.service';
import { GoViewProjectController } from './goview-project.controller';
import { GoViewDataService } from './goview-data.service';
import { GoViewDataController } from './goview-data.controller';
import { ReportFileService } from './report-file.service';
import { ReportFileController } from './report-file.controller';

@Module({
  controllers: [
    GoViewProjectController,
    GoViewDataController,
    ReportFileController,
  ],
  providers: [GoViewProjectService, GoViewDataService, ReportFileService],
  exports: [GoViewProjectService, GoViewDataService, ReportFileService],
})
export class ReportModule {}
