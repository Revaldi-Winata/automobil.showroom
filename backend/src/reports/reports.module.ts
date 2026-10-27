import { Module } from '@nestjs/common';
import { ReportsController } from './reports.controller';
import { ReportsService } from './reports.service';
import { PrismaService } from '../database/prisma.service';

/**
 * Modul Laporan & Analitik Bisnis (Modul 11)
 * Menyajikan Executive Dashboard telemetry KPI dan 15 varian laporan operasional.
 */
@Module({
  controllers: [ReportsController],
  providers: [ReportsService, PrismaService],
  exports: [ReportsService],
})
export class ReportsModule {}
