import {
  Controller,
  Post,
  Get,
  Patch,
  Body,
  Param,
  Query,
  Req,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';

import { BookingsService } from './bookings.service.js';
import { CreateBookingDto } from './dto/create-booking.dto.js';
import { GetBookingsDto, GetDailyBookingsDto } from './dto/get-bookings.dto.js';
import { UserRole } from '../users/models/user.model.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import type { AuthenticatedRequest } from '../auth/interfaces/auth.interface.js';

@Controller('bookings')
@UseGuards(JwtAuthGuard)
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Post()
  createBooking(
    @Req() req: AuthenticatedRequest,
    @Body() dto: CreateBookingDto,
  ) {
    return this.bookingsService.createBooking(req.user.id, dto);
  }

  @Get('me')
  getMyBookings(
    @Req() req: AuthenticatedRequest,
    @Query() filters: GetBookingsDto,
  ) {
    return this.bookingsService.getMyBookings(req.user.id, filters);
  }

  @Get('admin/day')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  getDailyBookings(@Query() query: GetDailyBookingsDto) {
    return this.bookingsService.getDailyBookings(query);
  }

  @Get('admin')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  getAllBookings(@Query() filters: GetBookingsDto) {
    return this.bookingsService.getAllBookings(filters);
  }

  @Get(':id')
  getBookingById(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) bookingId: string,
  ) {
    return this.bookingsService.getBookingById(bookingId, req.user.id);
  }

  @Patch(':id/cancel')
  cancelBooking(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) bookingId: string,
  ) {
    return this.bookingsService.cancelBooking(bookingId, req.user.id);
  }
}
