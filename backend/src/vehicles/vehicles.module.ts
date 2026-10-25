import { Module } from '@nestjs/common';
import { VehiclesService } from './vehicles.service';
import { VehiclesController } from './vehicles.controller';
import { MasterDataService } from './master-data.service';
import { MasterDataController } from './master-data.controller';
import { PrismaService } from '../database/prisma.service';
import { AuthModule } from '../auth/auth.module';

/**
 * Modul Kendaraan & Inventaris Showroom AutoMobil IMS.
 */
@Module({
  imports: [AuthModule],
  controllers: [VehiclesController, MasterDataController],
  providers: [VehiclesService, MasterDataService, PrismaService],
  exports: [VehiclesService, MasterDataService],
})
export class VehiclesModule {}
