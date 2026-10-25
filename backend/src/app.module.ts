import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaService } from './database/prisma.service';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { VehiclesModule } from './vehicles/vehicles.module';
import { CrmModule } from './crm/crm.module';
import { TestDrivesModule } from './test-drives/test-drives.module';
import { SalesModule } from './sales/sales.module';

/**
 * Root Module aplikasi AutoMobil IMS Backend.
 * Mengintegrasikan modul konfigurasi, database, IAM/Auth, Users, Vehicles,
 * CRM, Test Drive, dan Sales Management.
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
  ],
  controllers: [],
  providers: [PrismaService],
  exports: [PrismaService],
})
export class AppModule {}
