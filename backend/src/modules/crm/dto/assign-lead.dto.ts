import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber } from 'class-validator';

export class AssignLeadDto {
  @ApiProperty({ example: 3, description: 'ID User Sales yang ditugaskan' })
  @IsNotEmpty({ message: 'assignedSalesId tidak boleh kosong' })
  @IsNumber()
  assignedSalesId: number;
}
