import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsUUID, Matches, Max, Min } from 'class-validator';
import { UTC_DATE_TIME } from '../../common/date-time.js';

export class CreateBookingDto {
  @ApiProperty({
    example: 'c56a4180-65aa-42ec-a945-5fd21dec0538',
    description: 'ID of the court to book',
  })
  @IsUUID()
  courtId: string;

  @ApiProperty({
    example: '2026-12-10T10:00:00.000Z',
    description: 'Booking start time as a UTC ISO 8601 timestamp',
  })
  @Matches(UTC_DATE_TIME, {
    message: 'startTime must be a valid UTC ISO 8601 timestamp',
  })
  startTime: string;

  @ApiProperty({
    example: 1,
    description: 'Duration of the booking in hours',
    minimum: 1,
    maximum: 2,
  })
  @IsInt()
  @Min(1)
  @Max(2)
  durationHours: number;
}
