import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { VehicleStatus } from '@prisma/client';

export class UpdateVehicleStatusDto {
  @ApiProperty({
    enum: VehicleStatus,
    example: VehicleStatus.INACTIVE,
    description: 'Status baru unit kendaraan',
  })
  @IsEnum(VehicleStatus)
  @IsNotEmpty()
  status: VehicleStatus;

  @ApiPropertyOptional({
    example: 'Unit dikirim untuk perawatan berkala dan detailing eksterior',
    description: 'Catatan alasan mutasi status kendaraan',
  })
  @IsString()
  @IsOptional()
  notes?: string;
}
