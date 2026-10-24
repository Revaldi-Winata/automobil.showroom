import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNumber, IsOptional, IsString } from 'class-validator';
import { LeadSource, LeadStatus } from '@prisma/client';
import { Type } from 'class-transformer';

export class LeadQueryDto {
  @ApiPropertyOptional({ enum: LeadStatus, description: 'Filter by lead pipeline status' })
  @IsOptional()
  @IsEnum(LeadStatus)
  status?: LeadStatus;

  @ApiPropertyOptional({ example: 3, description: 'Filter by assigned sales representative ID' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  assignedSalesId?: number;

  @ApiPropertyOptional({ enum: LeadSource, description: 'Filter by lead origin source' })
  @IsOptional()
  @IsEnum(LeadSource)
  source?: LeadSource;

  @ApiPropertyOptional({ example: 'Bambang', description: 'Search customer name, phone, or notes' })
  @IsOptional()
  @IsString()
  search?: string;
}
