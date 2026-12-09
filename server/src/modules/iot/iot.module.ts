import { Module } from '@nestjs/common';
import { IotDeviceService } from './iot-device.service';
import { IotOpsService } from './iot-ops.service';
import { IotDeviceController, IotOpsController } from './iot.controller';

@Module({
  controllers: [IotOpsController, IotDeviceController],
  providers: [IotDeviceService, IotOpsService],
  exports: [IotDeviceService, IotOpsService],
})
export class IotModule {}
