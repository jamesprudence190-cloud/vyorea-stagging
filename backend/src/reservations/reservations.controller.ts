import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { CreateReservationDto } from './dto/create-reservation.dto';
import { ReservationsService } from './reservations.service';

@Controller('reservations')
export class ReservationsController {
  constructor(private readonly reservations: ReservationsService) {}
  @Post() create(@CurrentUser() user: { id: string }, @Body() dto: CreateReservationDto) {
    return this.reservations.create(user.id, dto);
  }
  @Post(':id/cancel') cancel(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.reservations.cancel(user.id, id);
  }
  @Get('mine') listMine(@CurrentUser() user: { id: string }) {
    return this.reservations.listMine(user.id);
  }
}