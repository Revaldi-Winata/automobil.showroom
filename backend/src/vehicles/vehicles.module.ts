import { Module } from '@nestjs/common';
import { VehiclesService } from './vehicles.service';
import { VehiclesController } from './vehicles.controller';
import { MasterDataService } from './master-data.service';
import { MasterDataController } from './master-data.controller';
import { PrismaService } from '../database/prisma.service';

/**
 * Modul Kendaraan & Inventaris Showroom AutoMobil IMS.
 */
@Module({
  controllers: [VehiclesController, MasterDataController],
  providers: [VehiclesService, MasterDataService, PrismaService],
  exports: [VehiclesService, MasterDataService],
})
export class VehiclesModule {}
