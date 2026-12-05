import { BadRequestException, ConflictException, Injectable, NotFoundException, ServiceUnavailableException, UnauthorizedException, ForbiddenException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '@prisma/client';
import { createHmac, randomBytes, timingSafeEqual } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { PaymentWebhookDto } from './dto/payment-webhook.dto';

@Injectable()
export class PaymentsService {
  constructor(private readonly prisma: PrismaService, private readonly config: ConfigService) {}

  async createIntent(userId: string, dto: CreatePaymentDto) {
    const reservation = await this.prisma.reservation.findFirst({ where: { id: dto.reservationId, userId } });
    if (!reservation) throw new NotFoundException('Réservation introuvable');
    if (reservation.status !== 'PENDING_PAYMENT' || reservation.expiresAt <= new Date()) {
      throw new ConflictException('Cette réservation a expiré ou ne peut plus être payée');
    }
    const existing = await this.prisma.payment.findUnique({ where: { idempotencyKey: dto.idempotencyKey } });
    if (existing) {
      if (existing.reservationId !== reservation.id || existing.provider !== dto.provider) {
        throw new ConflictException('Clé idempotente déjà utilisée pour une autre opération');
      }
      return this.intentResponse(existing, dto.provider);
    }
    const payment = await this.prisma.payment.create({
      data: { reservationId: reservation.id, provider: dto.provider, amount: reservation.totalAmount, currency: reservation.currency, idempotencyKey: dto.idempotencyKey },
    });
    return this.intentResponse(payment, dto.provider);
  }

  private intentResponse(payment: any, provider: string) {
    const manual = provider === 'CASH_AGENCY' || provider === 'BANK_TRANSFER';
    const configured = this.config.get<string>(`PAYMENT_${provider}_API_KEY`);
    return {
      id: payment.id, status: payment.status, provider: payment.provider, amount: payment.amount, currency: payment.currency,
      integrationStatus: provider === 'CASH_AGENCY' ? 'AGENCY_CONFIRMATION_REQUIRED' : provider === 'BANK_TRANSFER' ? 'BANK_RECONCILIATION_REQUIRED' : configured ? 'ADAPTER_NOT_IMPLEMENTED' : 'PROVIDER_CONFIGURATION_REQUIRED',
      message: provider === 'CASH_AGENCY'
        ? 'Votre billet QR est déjà disponible. Présentez-le avec votre référence à l’agence et payez sur place. Un agent activera le billet après réception du paiement.'
        : provider === 'BANK_TRANSFER'
          ? 'Le virement devra être rapproché et confirmé par VYOREA avant l’activation du billet.'
          : 'Le paiement réel sera activé après configuration et intégration officielle du prestataire.',
      manualConfirmation: manual,
    };
  }

  async getAgencyReservation(operatorId: string, reference: string) {
    const reservation = await this.prisma.reservation.findUnique({
      where: { reference },
      include: {
        user: { select: { fullName: true, phone: true } },
        seats: { include: { seatInventory: { select: { seatNumber: true } } } },
        tickets: { select: { ticketNumber: true, seatNumber: true, status: true } },
        payments: { where: { provider: 'CASH_AGENCY' }, orderBy: { createdAt: 'desc' }, take: 1 },
        trip: { include: { route: true, vehicle: { include: { company: true } } } },
      },
    });
    if (!reservation) throw new NotFoundException('Réservation introuvable');
    const company = reservation.trip.vehicle.company;
    if (company.ownerId !== operatorId || company.status !== 'APPROVED') {
      throw new ForbiddenException('Cette réservation ne relève pas de votre compagnie approuvée');
    }
    return {
      reference: reservation.reference, status: reservation.status,
      passenger: reservation.user, seats: reservation.seats.map((s) => s.seatInventory.seatNumber),
      amount: reservation.totalAmount, currency: reservation.currency, expiresAt: reservation.expiresAt,
      trip: { origin: reservation.trip.route.originCity, destination: reservation.trip.route.destinationCity, departureAt: reservation.trip.departureAt },
      paymentId: reservation.payments[0]?.id ?? null, paymentStatus: reservation.payments[0]?.status ?? 'NOT_CREATED',
      tickets: reservation.tickets,
    };
  }

  async confirmCashPayment(operatorId: string, paymentId: string) {
    return this.prisma.$transaction(async (tx) => {
      const payment = await tx.payment.findUnique({
        where: { id: paymentId },
        include: { reservation: { include: {
          seats: { include: { seatInventory: true } }, tickets: true,
          trip: { include: { vehicle: { include: { company: true } } } },
        } } },
      });
      if (!payment) throw new NotFoundException('Paiement introuvable');
      if (payment.provider !== 'CASH_AGENCY') throw new BadRequestException('Ce paiement ne concerne pas un règlement en agence');
      if (payment.reservation.trip.vehicle.company.ownerId !== operatorId || payment.reservation.trip.vehicle.company.status !== 'APPROVED') {
        throw new ForbiddenException('Vous ne pouvez confirmer que les paiements de votre compagnie approuvée');
      }
      if (payment.status === 'SUCCEEDED' && payment.reservation.status === 'CONFIRMED') {
        return { received: true, duplicate: true, reservationReference: payment.reservation.reference, tickets: payment.reservation.tickets };
      }
      if (payment.status !== 'PENDING' || payment.reservation.status !== 'PENDING_PAYMENT' || payment.reservation.expiresAt <= new Date()) {
        throw new ConflictException('Paiement ou réservation expiré(e) ou déjà traité(e)');
      }
      const seatIds = payment.reservation.seats.map((seat) => seat.seatInventoryId);
      const booked = await tx.seatInventory.updateMany({ where: { id: { in: seatIds }, status: 'HELD' }, data: { status: 'BOOKED' } });
      if (booked.count !== seatIds.length) throw new ConflictException('Les places ne sont plus bloquées');
      await tx.payment.update({
        where: { id: payment.id },
        data: { status: 'SUCCEEDED', providerReference: `CASH-${payment.id}`, rawStatus: 'CONFIRMED_BY_OPERATOR', paidAt: new Date() },
      });
      await tx.reservation.update({ where: { id: payment.reservationId }, data: { status: 'CONFIRMED' } });
      await tx.ticket.updateMany({
        where: { reservationId: payment.reservationId, status: 'PENDING_PAYMENT' }, data: { status: 'VALID' },
      });
      const tickets = await tx.ticket.findMany({
        where: { reservationId: payment.reservationId },
        select: { id: true, ticketNumber: true, seatNumber: true, status: true },
      });
      return { received: true, paid: true, reservationReference: payment.reservation.reference, tickets };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }

  async handleWebhook(dto: PaymentWebhookDto) {
    const secret = this.config.get<string>('PAYMENT_WEBHOOK_SECRET');
    if (!secret) throw new ServiceUnavailableException('Webhook de paiement non configuré');
    const canonical = [dto.paymentId, dto.providerReference, dto.outcome, dto.amount, dto.currency].join('|');
    const expected = createHmac('sha256', secret).update(canonical).digest('hex');
    const received = Buffer.from(dto.signature, 'hex');
    const expectedBuffer = Buffer.from(expected, 'hex');
    if (received.length !== expectedBuffer.length || !timingSafeEqual(received, expectedBuffer)) throw new UnauthorizedException('Signature de paiement invalide');
    return this.prisma.$transaction(async (tx) => {
      const payment = await tx.payment.findUnique({ where: { id: dto.paymentId }, include: { reservation: { include: { seats: true } } } });
      if (!payment) throw new NotFoundException('Paiement introuvable');
      if (payment.status !== 'PENDING') {
        if (payment.status === 'SUCCEEDED' && dto.outcome === 'SUCCESS') return { received: true, duplicate: true };
        throw new ConflictException('Paiement déjà traité');
      }
      if (!payment.amount.equals(new Prisma.Decimal(dto.amount)) || payment.currency !== dto.currency) throw new BadRequestException('Montant ou devise non conforme');
      if (dto.outcome === 'FAILED') {
        await tx.payment.update({ where: { id: payment.id }, data: { status: 'FAILED', providerReference: dto.providerReference, rawStatus: dto.outcome } });
        return { received: true, paid: false };
      }
      if (payment.reservation.status !== 'PENDING_PAYMENT' || payment.reservation.expiresAt <= new Date()) throw new ConflictException('Réservation expirée : paiement à examiner manuellement');
      const seatIds = payment.reservation.seats.map((s) => s.seatInventoryId);
      const updated = await tx.seatInventory.updateMany({ where: { id: { in: seatIds }, status: 'HELD' }, data: { status: 'BOOKED' } });
      if (updated.count !== seatIds.length) throw new ConflictException('Les places ne sont plus bloquées');
      await tx.payment.update({ where: { id: payment.id }, data: { status: 'SUCCEEDED', providerReference: dto.providerReference, rawStatus: dto.outcome, paidAt: new Date() } });
      await tx.reservation.update({ where: { id: payment.reservationId }, data: { status: 'CONFIRMED' } });
      await tx.ticket.updateMany({ where: { reservationId: payment.reservationId, status: 'PENDING_PAYMENT' }, data: { status: 'VALID' } });
      return { received: true, paid: true };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }

  async myTickets(userId: string) {
    return this.prisma.ticket.findMany({
      where: { reservation: { userId } },
      select: {
        id: true, ticketNumber: true, seatNumber: true, qrToken: true, status: true, createdAt: true,
        reservation: { select: { reference: true, trip: { select: { departureAt: true, arrivalAt: true, route: { select: { originCity: true, destinationCity: true } } } } } },
      }, orderBy: { createdAt: 'desc' },
    });
  }

  async validateTicket(qrToken: string, operatorId: string, role: string) {
    const ticket = await this.prisma.ticket.findUnique({
      where: { qrToken },
      include: {
        reservation: {
          include: {
            trip: {
              include: {
                route: true,
                vehicle: { include: { company: true } },
              },
            },
          },
        },
      },
    });
    if (!ticket) throw new NotFoundException('Billet invalide');
    if (role === 'OPERATOR' && (ticket.reservation.trip.vehicle.company.ownerId !== operatorId || ticket.reservation.trip.vehicle.company.status !== 'APPROVED')) {
      throw new ForbiddenException('Vous ne pouvez contrôler que les billets de votre compagnie approuvée');
    }
    if (ticket.status === 'PENDING_PAYMENT') throw new ConflictException('Paiement non confirmé : billet non valable pour embarquement');
    if (ticket.status !== 'VALID') throw new ConflictException('Billet déjà utilisé ou annulé');
    const changed = await this.prisma.ticket.updateMany({ where: { id: ticket.id, status: 'VALID' }, data: { status: 'USED', usedAt: new Date() } });
    if (changed.count !== 1) throw new ConflictException('Billet déjà contrôlé');
    return {
      valid: true, ticketNumber: ticket.ticketNumber, seatNumber: ticket.seatNumber,
      route: `${ticket.reservation.trip.route.originCity} - ${ticket.reservation.trip.route.destinationCity}`,
      departureAt: ticket.reservation.trip.departureAt,
    };
  }
}
