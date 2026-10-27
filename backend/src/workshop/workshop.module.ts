import { Module } from '@nestjs/common';
import { WorkshopService } from './workshop.service';
import { WorkshopController } from './workshop.controller';
import { PrismaService } from '../database/prisma.service';

/**
 * Modul Workshop & Work Order Bengkel (Modul 9).
 */
@Module({
  controllers: [WorkshopController],
  providers: [WorkshopService, PrismaService],
  exports: [WorkshopService],
})
export class WorkshopModule {}
