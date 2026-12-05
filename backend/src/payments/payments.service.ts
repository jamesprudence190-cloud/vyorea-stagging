import { BadRequestException, ConflictException, Injectable, NotFoundException, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma, UserRole } from '@prisma/client';
import { createHmac, randomBytes, timingSafeEqual } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { PaymentWebhookDto } from './dto/payment-webhook.dto';

@Injectable()
export class PaymentsService {
  constructor(private readonly prisma: PrismaService, private readonly config: ConfigService) {}

  async createIntent(userId: string, dto: CreatePaymentDto) {
    const reservation = await this.prisma.reservation.findFirst({
      where: { id: dto.reservationId, userId },
    });
    if (!reservation) throw new NotFoundException('Réservation introuvable');
    if (reservation.status !== 'PENDING_PAYMENT' || reservation.expiresAt <= new Date()) {
      throw new ConflictException('Cette réservation a expiré ou ne peut plus être payée');
    }
    const existing = await this.prisma.payment.findUnique({ where: { idempotencyKey: dto.idempotencyKey } });
    if (existing) {
      if (existing.reservationId !== reservation.id) throw new ConflictException('Clé idempotente déjà utilisée');
      return { ...existing, integrationStatus: 'PROVIDER_CONFIGURATION_REQUIRED' };
    }
    const secret = this.config.get<string>(`PAYMENT_${dto.provider}_API_KEY`);
    const payment = await this.prisma.payment.create({
      data: {
        reservationId: reservation.id, provider: dto.provider,
        amount: reservation.totalAmount, currency: reservation.currency,
        idempotencyKey: dto.idempotencyKey,
      },
    });
    return {
      id: payment.id, status: payment.status, provider: payment.provider,
      amount: payment.amount, currency: payment.currency,
      integrationStatus: secret ? 'ADAPTER_NOT_IMPLEMENTED' : 'PROVIDER_CONFIGURATION_REQUIRED',
      message: 'Le paiement réel sera activé après configuration et intégration officielle du prestataire.',
    };
  }

  async handleWebhook(dto: PaymentWebhookDto) {
    const secret = this.config.get<string>('PAYMENT_WEBHOOK_SECRET');
    if (!secret) throw new ServiceUnavailableException('Webhook de paiement non configuré');
    const canonical = [dto.paymentId, dto.providerReference, dto.outcome, dto.amount, dto.currency].join('|');
    const expected = createHmac('sha256', secret).update(canonical).digest('hex');
    const received = Buffer.from(dto.signature, 'hex');
    const expectedBuffer = Buffer.from(expected, 'hex');
    if (received.length !== expectedBuffer.length || !timingSafeEqual(received, expectedBuffer)) {
      throw new UnauthorizedException('Signature de paiement invalide');
    }
    return this.prisma.$transaction(async (tx) => {
      const payment = await tx.payment.findUnique({
        where: { id: dto.paymentId }, include: { reservation: { include: { seats: true } } },
      });
      if (!payment) throw new NotFoundException('Paiement introuvable');
      if (payment.status !== 'PENDING') {
        if (payment.status === 'SUCCEEDED' && dto.outcome === 'SUCCESS') return { received: true, duplicate: true };
        throw new ConflictException('Paiement déjà traité');
      }
      if (payment.amount.compare(new Prisma.Decimal(dto.amount)) !== 0 || payment.currency !== dto.currency) {
        throw new BadRequestException('Montant ou devise non conforme');
      }
      if (dto.outcome === 'FAILED') {
        await tx.payment.update({ where: { id: payment.id }, data: { status: 'FAILED', providerReference: dto.providerReference, rawStatus: dto.outcome } });
        return { received: true, paid: false };
      }
      if (payment.reservation.status !== 'PENDING_PAYMENT' || payment.reservation.expiresAt <= new Date()) {
        throw new ConflictException('Réservation expirée : paiement à examiner manuellement');
      }
      const seatIds = payment.reservation.seats.map((s) => s.seatInventoryId);
      const updated = await tx.seatInventory.updateMany({
        where: { id: { in: seatIds }, status: 'HELD' }, data: { status: 'BOOKED' },
      });
      if (updated.count !== seatIds.length) throw new ConflictException('Les places ne sont plus bloquées');
      await tx.payment.update({
        where: { id: payment.id },
        data: { status: 'SUCCEEDED', providerReference: dto.providerReference, rawStatus: dto.outcome, paidAt: new Date() },
      });
      await tx.reservation.update({ where: { id: payment.reservationId }, data: { status: 'CONFIRMED' } });
      const tickets = await Promise.all(payment.reservation.seats.map((_, index) => {
        const ticketNumber = `VYR-${randomBytes(6).toString('hex').toUpperCase()}`;
        return tx.ticket.create({
          data: {
            reservationId: payment.reservationId, ticketNumber,
            qrToken: randomBytes(32).toString('hex'),
          },
          select: { id: true, ticketNumber: true, status: true },
        });
      }));
      return { received: true, paid: true, tickets };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }

  async myTickets(userId: string) {
    return this.prisma.ticket.findMany({
      where: { reservation: { userId } },
      select: {
        id: true, ticketNumber: true, qrToken: true, status: true, createdAt: true,
        reservation: { select: { reference: true, trip: { select: { departureAt: true, arrivalAt: true, route: { select: { originCity: true, destinationCity: true } } } } } },
      }, orderBy: { createdAt: 'desc' },
    });
  }

  async validateTicket(qrToken: string) {
    const ticket = await this.prisma.ticket.findUnique({ where: { qrToken }, include: { reservation: { include: { trip: { include: { route: true } } } } } });
    if (!ticket) throw new NotFoundException('Billet invalide');
    if (ticket.status !== 'VALID') throw new ConflictException('Billet déjà utilisé ou annulé');
    const changed = await this.prisma.ticket.updateMany({
      where: { id: ticket.id, status: 'VALID' }, data: { status: 'USED', usedAt: new Date() },
    });
    if (changed.count !== 1) throw new ConflictException('Billet déjà contrôlé');
    return {
      valid: true, ticketNumber: ticket.ticketNumber,
      route: `${ticket.reservation.trip.route.originCity} - ${ticket.reservation.trip.route.destinationCity}`,
      departureAt: ticket.reservation.trip.departureAt,
    };
  }
}