import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNumber, IsOptional } from 'class-validator';
import { TestDriveStatus } from '@prisma/client';
import { Type } from 'class-transformer';

export class TestDriveQueryDto {
  @ApiPropertyOptional({ enum: TestDriveStatus, description: 'Filter by test drive status' })
  @IsOptional()
  @IsEnum(TestDriveStatus)
  status?: TestDriveStatus;

  @ApiPropertyOptional({ example: 1, description: 'Filter by vehicle ID' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  vehicleId?: number;

  @ApiPropertyOptional({ example: 1, description: 'Filter by customer ID' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  customerId?: number;

  @ApiPropertyOptional({ example: 3, description: 'Filter by assigned sales representative ID' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  assignedSalesId?: number;
}
