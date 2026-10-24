import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { TestDriveStatus } from '@prisma/client';

export class UpdateTestDriveStatusDto {
  @ApiProperty({
    enum: TestDriveStatus,
    example: TestDriveStatus.CONFIRMED,
    description: 'Status jadwal test drive',
  })
  @IsNotEmpty({ message: 'status tidak boleh kosong' })
  @IsEnum(TestDriveStatus)
  status: TestDriveStatus;

  @ApiPropertyOptional({
    example: 'Unit disiapkan di SCBD Flagship Hub jam 14:00 WIB',
    description: 'Catatan operasional sales',
  })
  @IsOptional()
  @IsString()
  salesNotes?: string;

  @ApiPropertyOptional({
    example: 'SIM-A-31710928374',
    description: 'Nomor SIM A driver (wajib saat konfirmasi)',
  })
  @IsOptional()
  @IsString()
  driverLicenseNo?: string;
}
