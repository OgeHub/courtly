import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsNotEmpty } from 'class-validator';

export class GetAvailabilityDto {
  @ApiProperty({
    example: '2024-06-15',
    type: String,
    format: 'date',
    description:
      "Calendar date in the court's timezone, in YYYY-MM-DD format",
  })
  @IsNotEmpty()
  @IsDateString()
  date: string;
}
