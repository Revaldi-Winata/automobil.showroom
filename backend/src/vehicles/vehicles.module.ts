import { Module } from '@nestjs/common';
import { VehiclesService } from './vehicles.service';
import { VehiclesController } from './vehicles.controller';
import { MasterDataService } from './master-data.service';
import { MasterDataController } from './master-data.controller';
import { ProcurementsService } from './procurements.service';
import { ProcurementsController } from './procurements.controller';
import { PrismaService } from '../database/prisma.service';
import { AuthModule } from '../auth/auth.module';

/**
 * Modul Kendaraan, Inventaris Showroom & Pengadaan Unit Masuk (Modul 01).
 */
@Module({
  imports: [AuthModule],
  controllers: [
    VehiclesController,
    MasterDataController,
    ProcurementsController,
  ],
  providers: [
    VehiclesService,
    MasterDataService,
    ProcurementsService,
    PrismaService,
  ],
  exports: [VehiclesService, MasterDataService, ProcurementsService],
})
export class VehiclesModule {}
