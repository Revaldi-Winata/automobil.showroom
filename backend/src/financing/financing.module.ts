import { Module } from '@nestjs/common';
import { FinancingController } from './financing.controller';
import { FinancingService } from './financing.service';
import { PrismaService } from '../database/prisma.service';

@Module({
  controllers: [FinancingController],
  providers: [FinancingService, PrismaService],
  exports: [FinancingService],
})
export class FinancingModule {}
