import {
  IsEnum,
  IsNumber,
  IsPositive,
  IsString,
  IsNotEmpty,
  IsTimeZone,
  MaxLength,
  Matches,
  IsOptional,
} from 'class-validator';
import { CourtCurrency } from '../models/court.model.js';
import { Type } from 'class-transformer';
import { SportType } from '../models/court.model.js';
import { ApiProperty } from '@nestjs/swagger';

export class CreateCourtDto {
  @ApiProperty({ description: 'Name of the court' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;

  @ApiProperty({ description: 'Sport type of the court', enum: SportType })
  @IsEnum(SportType)
  sportType: SportType;

  @ApiProperty({ description: 'Hourly price of the court', type: Number })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  hourlyPrice: number;

  @ApiProperty({
    description:
      'Opening time of the court in the court timezone (HH:mm or HH:mm:ss)',
  })
  @IsString()
  @Matches(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/, {
    message: 'openingTime must be a valid time in HH:mm format',
  })
  openingTime: string;

  @ApiProperty({
    description:
      'Closing time of the court in the court timezone (HH:mm or HH:mm:ss)',
  })
  @IsString()
  @Matches(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/, {
    message: 'closingTime must be a valid time in HH:mm format',
  })
  closingTime: string;

  @ApiProperty({
    description: 'IANA timezone of the court, e.g. Africa/Lagos',
    example: 'Africa/Lagos',
  })
  @IsTimeZone()
  timeZone: string;

  @ApiProperty({ description: 'Currency of the court', enum: Object.values(CourtCurrency) })
  @IsOptional()
  @IsEnum(CourtCurrency)
  currency: CourtCurrency;
}
