import { Module } from '@nestjs/common';
import { AfterSalesService } from './after-sales.service';
import { AfterSalesController } from './after-sales.controller';
import { PrismaService } from '@/database/prisma.service';

@Module({
  controllers: [AfterSalesController],
  providers: [AfterSalesService, PrismaService],
  exports: [AfterSalesService],
})
export class AfterSalesModule {}
