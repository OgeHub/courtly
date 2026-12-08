import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';

import { BookingsController } from './bookings.controller.js';
import { BookingsService } from './bookings.service.js';

import { Booking } from './models/booking.model.js';
import { Court } from '../courts/models/court.model.js';
import { User } from '../users/models/user.model.js';

@Module({
  imports: [SequelizeModule.forFeature([Booking, Court, User])],
  controllers: [BookingsController],
  providers: [BookingsService],
  exports: [BookingsService],
})
export class BookingsModule {}
