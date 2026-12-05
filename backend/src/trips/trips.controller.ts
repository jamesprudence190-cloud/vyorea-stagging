import { Body, Controller, Get, Post, Query, Param } from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { CreateRouteDto } from './dto/create-route.dto';
import { CreateTripDto } from './dto/create-trip.dto';
import { TripsService } from './trips.service';

@Controller()
export class TripsController {
  constructor(private readonly trips: TripsService) {}
  @Post('vehicles') createVehicle(@CurrentUser() user: { id: string }, @Body() dto: CreateVehicleDto) { return this.trips.createVehicle(user.id, dto); }
  @Post('routes') createRoute(@CurrentUser() user: { id: string }, @Body() dto: CreateRouteDto) { return this.trips.createRoute(user.id, dto); }
  @Post('trips') createTrip(@CurrentUser() user: { id: string }, @Body() dto: CreateTripDto) { return this.trips.createTrip(user.id, dto); }
  @Public() @Get('trips') searchTrips(@Query('from') from?: string, @Query('to') to?: string, @Query('date') date?: string) { return this.trips.searchTrips(from, to, date); }
  @Public() @Get('trips/:id/seats') getTripSeats(@Param('id') id: string) { return this.trips.getTripSeats(id); }
}