import { Module } from '@nestjs/common';
import { SalesController } from './sales.controller';
import { SalesService } from './sales.service';
import { PrismaService } from '../database/prisma.service';

/**
 * Modul Penjualan (Sales, Quotation, Booking & Sales Order) AutoMobil IMS.
 * Mengintegrasikan penegakan invariant TC-FIN-01 dan TC-INV-01/02.
 */
@Module({
  controllers: [SalesController],
  providers: [SalesService, PrismaService],
  exports: [SalesService],
})
export class SalesModule {}
