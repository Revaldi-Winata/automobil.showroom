import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaService } from './database/prisma.service';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { VehiclesModule } from './vehicles/vehicles.module';
import { CrmModule } from './crm/crm.module';
import { TestDrivesModule } from './test-drives/test-drives.module';
import { SalesModule } from './sales/sales.module';
import { FinancingModule } from './financing/financing.module';
import { TradeInModule } from './trade-in/trade-in.module';
import { PaymentsModule } from './payments/payments.module';
import { AfterSalesModule } from './after-sales/after-sales.module';
import { WorkshopModule } from './workshop/workshop.module';
import { SparePartsModule } from './spare-parts/spare-parts.module';
import { ReportsModule } from './reports/reports.module';
import { AiModule } from './ai/ai.module';

/**
 * Root Module aplikasi AutoMobil IMS Backend.
 * Mengintegrasikan modul konfigurasi, database, IAM/Auth, Users, Vehicles,
 * CRM, Test Drive, Sales Management, Financing, Trade-In, Payments,
 * After-Sales, Workshop, Spare Parts, Executive Reports, dan AI Assistant.
 */
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    AuthModule,
    UsersModule,
    VehiclesModule,
    CrmModule,
    TestDrivesModule,
    SalesModule,
    FinancingModule,
    TradeInModule,
    PaymentsModule,
    AfterSalesModule,
    WorkshopModule,
    SparePartsModule,
    ReportsModule,
    AiModule,
  ],
  controllers: [],
  providers: [PrismaService],
  exports: [PrismaService],
})
export class AppModule {}
