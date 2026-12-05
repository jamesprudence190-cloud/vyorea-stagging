import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { PaymentWebhookDto } from './dto/payment-webhook.dto';
import { PaymentsService } from './payments.service';

@Controller('payments')
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  @Post('intent')
  createIntent(@CurrentUser() user: { id: string }, @Body() dto: CreatePaymentDto) {
    return this.payments.createIntent(user.id, dto);
  }

  @Roles(UserRole.OPERATOR)
  @Get('agency/reservations/:reference')
  getAgencyReservation(@CurrentUser() user: { id: string }, @Param('reference') reference: string) {
    return this.payments.getAgencyReservation(user.id, reference);
  }

  @Roles(UserRole.OPERATOR)
  @Post(':paymentId/confirm-cash')
  confirmCash(@CurrentUser() user: { id: string }, @Param('paymentId') paymentId: string) {
    return this.payments.confirmCashPayment(user.id, paymentId);
  }

  @Public()
  @Post('webhook')
  webhook(@Body() dto: PaymentWebhookDto) {
    return this.payments.handleWebhook(dto);
  }

  @Get('tickets/mine')
  myTickets(@CurrentUser() user: { id: string }) {
    return this.payments.myTickets(user.id);
  }

  @Roles(UserRole.OPERATOR, UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @Post('tickets/validate/:token')
  validateTicket(@CurrentUser() user: { id: string; role: UserRole }, @Param('token') token: string) {
    return this.payments.validateTicket(token, user.id, user.role);
  }
}
