import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { WorkOrderStatus } from '@prisma/client';

export class CreateWorkOrderDto {
  @ApiPropertyOptional({ example: 'Bambang Sutrisno', description: 'Nama customer pemohon servis' })
  @IsOptional()
  @IsString()
  customerName?: string;

  @ApiPropertyOptional({ example: '081234567890', description: 'Nomor telepon / WA customer' })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional({ example: 1, description: 'ID customer terdaftar' })
  @IsOptional()
  @IsInt()
  customerId?: number;

  @ApiPropertyOptional({ example: 1, description: 'ID kendaraan yang diservis' })
  @IsOptional()
  @IsInt()
  vehicleId?: number;

  @ApiPropertyOptional({ example: 10000, description: 'Angka odometer saat masuk bengkel (KM)' })
  @IsOptional()
  @IsInt()
  @Min(0)
  currentMileage?: number;

  @ApiProperty({
    example: 'Servis berkala 10.000 KM dan pemeriksaan bunyi rem depan',
    description: 'Keluhan konsumen atau deskripsi paket servis',
  })
  @IsString()
  @IsNotEmpty({ message: 'customerComplaint tidak boleh kosong' })
  customerComplaint: string;

  @ApiPropertyOptional({
    example: 'Pemeriksaan visual kampas rem dan uji OBD-II ECU',
    description: 'Hasil diagnosa teknisi awal',
  })
  @IsOptional()
  @IsString()
  diagnosticResult?: string;

  @ApiPropertyOptional({ example: 250000, description: 'Estimasi biaya jasa teknisi (labor cost)' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  laborCost?: number;

  @ApiPropertyOptional({ example: 5, description: 'ID mekanik yang ditugaskan' })
  @IsOptional()
  @IsInt()
  assignedMechanicId?: number;

  @ApiPropertyOptional({ example: '2026-10-25T08:30:00Z', description: 'Jadwal servis berkala' })
  @IsOptional()
  @IsDateString()
  scheduledDate?: string;

  @ApiPropertyOptional({
    enum: WorkOrderStatus,
    default: WorkOrderStatus.IN_PROGRESS,
    description: 'Status awal Work Order (REQUESTED | IN_PROGRESS)',
  })
  @IsOptional()
  @IsEnum(WorkOrderStatus)
  status?: WorkOrderStatus;
}
