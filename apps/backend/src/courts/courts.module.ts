import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { Court } from './models/court.model.js';
import { Booking } from '../bookings/models/booking.model.js';
import { CourtsController } from './courts.controller.js';
import { CourtsService } from './courts.service.js';

@Module({
  imports: [SequelizeModule.forFeature([Court, Booking])],
  controllers: [CourtsController],
  providers: [CourtsService],
  exports: [CourtsService],
})
export class CourtsModule {}
