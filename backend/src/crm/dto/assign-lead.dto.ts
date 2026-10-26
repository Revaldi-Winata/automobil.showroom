import { IsNotEmpty, IsInt } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';

/**
 * Data Transfer Object untuk penugasan Staf Sales pada prospek oleh Sales Manager atau Administrator.
 */
export class AssignLeadDto {
  @ApiProperty({ description: 'ID user staf sales yang ditugaskan', example: 4 })
  @IsNotEmpty({ message: 'Assigned Sales ID wajib disertakan.' })
  @Type(() => Number)
  @IsInt({ message: 'Assigned Sales ID harus berupa bilangan bulat.' })
  assignedSalesId: number;
}
