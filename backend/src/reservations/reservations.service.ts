import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { randomBytes } from 'crypto';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReservationDto } from './dto/create-reservation.dto';

@Injectable()
export class ReservationsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, dto: CreateReservationDto) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const trip = await tx.trip.findUnique({
          where: { id: dto.tripId },
          include: { vehicle: true, route: { include: { company: true } } },
        });
        if (!trip) throw new NotFoundException('Voyage introuvable');
        if (trip.status !== 'SCHEDULED' || trip.departureAt <= new Date() || trip.route.company.status !== 'APPROVED') {
          throw new BadRequestException('Ce voyage ne peut plus être réservé');
        }

        const expired = await tx.reservation.findMany({
          where: { tripId: trip.id, status: 'PENDING_PAYMENT', expiresAt: { lte: new Date() } },
          select: { id: true },
        });
        if (expired.length) {
          const expiredIds = expired.map((item) => item.id);
          const expiredSeats = await tx.reservationSeat.findMany({
            where: { reservationId: { in: expiredIds } }, select: { seatInventoryId: true },
          });
          if (expiredSeats.length) await tx.seatInventory.updateMany({
            where: { id: { in: expiredSeats.map((item) => item.seatInventoryId) }, status: 'HELD' },
            data: { status: 'AVAILABLE' },
          });
          await tx.ticket.updateMany({
            where: { reservationId: { in: expiredIds }, status: 'PENDING_PAYMENT' },
            data: { status: 'CANCELLED' },
          });
          await tx.payment.updateMany({
            where: { reservationId: { in: expiredIds }, status: 'PENDING' },
            data: { status: 'FAILED', rawStatus: 'RESERVATION_EXPIRED' },
          });
          await tx.reservation.updateMany({
            where: { id: { in: expiredIds } }, data: { status: 'EXPIRED' },
          });
        }

        const seats = await tx.seatInventory.findMany({
          where: { tripId: trip.id, seatNumber: { in: dto.seatNumbers }, status: 'AVAILABLE' },
          select: { id: true, seatNumber: true },
        });
        if (seats.length !== dto.seatNumbers.length) {
          throw new BadRequestException('Une ou plusieurs places ne sont plus disponibles');
        }
        const hold = await tx.seatInventory.updateMany({
          where: { id: { in: seats.map((seat) => seat.id) }, status: 'AVAILABLE' },
          data: { status: 'HELD' },
        });
        if (hold.count !== seats.length) throw new BadRequestException('Une place vient d’être prise. Veuillez réessayer.');

        const reservation = await tx.reservation.create({
          data: {
            reference: `VYR-${randomBytes(5).toString('hex').toUpperCase()}`,
            userId, tripId: trip.id, totalAmount: new Prisma.Decimal(trip.price).mul(seats.length),
            currency: trip.currency, expiresAt: trip.departureAt,
            seats: { create: seats.map((seat) => ({ seatInventoryId: seat.id })) },
            tickets: {
              create: seats.map((seat) => ({
                ticketNumber: `VYR-${randomBytes(6).toString('hex').toUpperCase()}`,
                seatNumber: seat.seatNumber,
                qrToken: randomBytes(32).toString('hex'),
                status: 'PENDING_PAYMENT',
              })),
            },
          },
          select: {
            id: true, reference: true, status: true, totalAmount: true, currency: true, expiresAt: true,
            seats: { select: { seatInventory: { select: { seatNumber: true } } } },
            tickets: { select: { id: true, ticketNumber: true, seatNumber: true, qrToken: true, status: true } },
          },
        });
        return { ...reservation, paymentAtBoarding: true, boardingMessage: 'Présentez ce billet à l’agence ou au point d’embarquement autorisé et réglez sur place. Le billet sera activé après confirmation du paiement par un agent.' };
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2034') {
        throw new BadRequestException('Conflit de réservation. Veuillez réessayer.');
      }
      throw error;
    }
  }

  async cancel(userId: string, reservationId: string) {
    return this.prisma.$transaction(async (tx) => {
      const reservation = await tx.reservation.findFirst({
        where: { id: reservationId, userId },
        include: { seats: true },
      });
      if (!reservation) throw new NotFoundException('Réservation introuvable');
      if (reservation.status === 'CANCELLED') {
        return { cancelled: true, duplicate: true, reference: reservation.reference };
      }
      if (reservation.status !== 'PENDING_PAYMENT') {
        throw new BadRequestException('Seules les réservations en attente de paiement peuvent être annulées en ligne');
      }
      await tx.seatInventory.updateMany({
        where: { id: { in: reservation.seats.map((seat) => seat.seatInventoryId) }, status: 'HELD' },
        data: { status: 'AVAILABLE' },
      });
      await tx.payment.updateMany({
        where: { reservationId: reservation.id, status: 'PENDING' },
        data: { status: 'FAILED', rawStatus: 'CANCELLED_BY_CUSTOMER' },
      });
      await tx.ticket.updateMany({
        where: { reservationId: reservation.id, status: 'PENDING_PAYMENT' },
        data: { status: 'CANCELLED' },
      });
      await tx.reservation.update({ where: { id: reservation.id }, data: { status: 'CANCELLED' } });
      return { cancelled: true, reference: reservation.reference };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }

  listMine(userId: string) {
    return this.prisma.reservation.findMany({
      where: { userId },
      select: {
        id: true, reference: true, status: true, totalAmount: true, currency: true, expiresAt: true, createdAt: true,
        trip: { select: { departureAt: true, arrivalAt: true, route: { select: { originCity: true, destinationCity: true } } } },
        seats: { select: { seatInventory: { select: { seatNumber: true } } } },
        tickets: { select: { id: true, ticketNumber: true, seatNumber: true, qrToken: true, status: true } },
      },
      orderBy: { createdAt: 'desc' }, take: 50,
    });
  }
}
