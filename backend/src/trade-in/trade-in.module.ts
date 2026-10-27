import { Module } from '@nestjs/common';
import { TradeInController } from './trade-in.controller';
import { TradeInService } from './trade-in.service';
import { PrismaService } from '../database/prisma.service';

@Module({
  controllers: [TradeInController],
  providers: [TradeInService, PrismaService],
  exports: [TradeInService],
})
export class TradeInModule {}
