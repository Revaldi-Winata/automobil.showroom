import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaService } from './database/prisma.service';
import { AuthModule } from './modules/auth/auth.module';
import { UserModule } from './modules/user/user.module';
import { VehicleModule } from './modules/vehicle/vehicle.module';
import { CrmModule } from './modules/crm/crm.module';
import { TestDriveModule } from './modules/test-drive/test-drive.module';
import { SalesModule } from './modules/sales/sales.module';
import { FinanceModule } from './modules/finance/finance.module';
import { TransactionModule } from './modules/transaction/transaction.module';
import { AfterSalesModule } from './modules/after-sales/after-sales.module';
import { WorkshopModule } from './modules/workshop/workshop.module';
import { SparePartsModule } from './modules/spare-parts/spare-parts.module';
import { ReportingModule } from './modules/reporting/reporting.module';
import { ReportsModule } from './modules/reports/reports.module';
import { AIAssistantModule } from './modules/ai-assistant/ai-assistant.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    AuthModule,
    UserModule,
    VehicleModule,
    CrmModule,
    TestDriveModule,
    SalesModule,
    FinanceModule,
    TransactionModule,
    AfterSalesModule,
    WorkshopModule,
    SparePartsModule,
    ReportingModule,
    ReportsModule,
    AIAssistantModule,
  ],
  providers: [PrismaService],
  exports: [PrismaService],
})
export class AppModule {}
