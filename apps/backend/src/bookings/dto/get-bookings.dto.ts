import { IsDateString, IsIn, IsNotEmpty, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { BookingPeriod } from '../models/booking.model.js';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto.js';

export class GetBookingsDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    example: BookingPeriod.UPCOMING,
    description: 'Filter bookings by period',
    enum: BookingPeriod,
  })
  @IsOptional()
  @IsIn([BookingPeriod.UPCOMING, BookingPeriod.PAST])
  period?: BookingPeriod;

  @ApiPropertyOptional({
    example: '2024-06-01',
    description:
      "Filter by the booking's start date in the court timezone (YYYY-MM-DD)",
  })
  @IsOptional()
  @IsDateString()
  date?: string;
}

export class GetDailyBookingsDto extends PaginationQueryDto {
  @ApiProperty({
    example: '2024-06-01',
    description:
      "Calendar date in each court's timezone (YYYY-MM-DD). A 22:00 New York booking is listed on that local date, not the following UTC date.",
  })
  @IsNotEmpty()
  @IsDateString()
  date: string;
}
