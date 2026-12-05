import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { CreateRouteDto } from './dto/create-route.dto';
import { CreateTripDto } from './dto/create-trip.dto';

@Injectable()
export class TripsService {
  constructor(private readonly prisma: PrismaService) {}

  private async ownedApprovedCompany(userId: string, companyId: string) {
    const company = await this.prisma.company.findFirst({ where: { id: companyId, ownerId: userId, status: 'APPROVED' } });
    if (!company) throw new ForbiddenException('Compagnie non approuvée ou accès non autorisé');
    return company;
  }

  async createVehicle(userId: string, dto: CreateVehicleDto) {
    await this.ownedApprovedCompany(userId, dto.companyId);
    return this.prisma.vehicle.create({ data: dto, select: { id: true, label: true, registrationNumber: true, seatCapacity: true, status: true } });
  }

  async createRoute(userId: string, dto: CreateRouteDto) {
    await this.ownedApprovedCompany(userId, dto.companyId);
    if (dto.originCity.trim().toLowerCase() === dto.destinationCity.trim().toLowerCase()) throw new BadRequestException('Départ et destination doivent être différents');
    return this.prisma.route.create({ data: dto, select: { id: true, companyId: true, originCity: true, destinationCity: true, estimatedDurationMin: true, isActive: true } });
  }

  async createTrip(userId: string, dto: CreateTripDto) {
    const [route, vehicle] = await Promise.all([
      this.prisma.route.findUnique({ where: { id: dto.routeId }, include: { company: true } }),
      this.prisma.vehicle.findUnique({ where: { id: dto.vehicleId } }),
    ]);
    if (!route || !vehicle) throw new NotFoundException('Itinéraire ou véhicule introuvable');
    if (route.company.ownerId !== userId || vehicle.companyId !== route.companyId) throw new ForbiddenException('Véhicule ou itinéraire non autorisé');
    if (route.company.status !== 'APPROVED' || !route.isActive || vehicle.status !== 'ACTIVE') throw new ForbiddenException('Compagnie, itinéraire ou véhicule indisponible');
    const departure = new Date(dto.departureAt);
    const arrival = new Date(dto.arrivalAt);
    if (arrival <= departure || departure <= new Date()) throw new BadRequestException('Les dates du voyage sont invalides');
    return this.prisma.$transaction(async (tx) => {
      const trip = await tx.trip.create({
        data: { routeId: dto.routeId, vehicleId: dto.vehicleId, departureAt: departure, arrivalAt: arrival, price: dto.price, currency: dto.currency ?? 'XOF' },
        select: { id: true, departureAt: true, arrivalAt: true, price: true, currency: true, status: true },
      });
      await tx.seatInventory.createMany({ data: Array.from({ length: vehicle.seatCapacity }, (_, i) => ({ tripId: trip.id, seatNumber: String(i + 1) })) });
      return trip;
    });
  }

  searchTrips(from?: string, to?: string, date?: string) {
    const start = date ? new Date(date + 'T00:00:00.000Z') : undefined;
    const end = date ? new Date(date + 'T23:59:59.999Z') : undefined;
    return this.prisma.trip.findMany({
      where: {
        status: 'SCHEDULED',
        departureAt: { gte: start ?? new Date(), ...(end ? { lte: end } : {}) },
        route: {
          isActive: true, company: { status: 'APPROVED' },
          ...(from ? { originCity: { equals: from, mode: 'insensitive' as const } } : {}),
          ...(to ? { destinationCity: { equals: to, mode: 'insensitive' as const } } : {}),
        },
      },
      select: {
        id: true, departureAt: true, arrivalAt: true, price: true, currency: true,
        route: { select: { originCity: true, destinationCity: true, estimatedDurationMin: true, company: { select: { name: true } } } },
        vehicle: { select: { label: true, seatCapacity: true } },
        _count: { select: { seats: { where: { status: 'AVAILABLE' } } } },
      },
      orderBy: { departureAt: 'asc' },
      take: 100,
    });
  }

  async getTripSeats(tripId: string) {
    const trip = await this.prisma.trip.findUnique({ where: { id: tripId }, select: { id: true } });
    if (!trip) throw new NotFoundException('Voyage introuvable');
    return this.prisma.seatInventory.findMany({ where: { tripId }, select: { seatNumber: true, status: true }, orderBy: { seatNumber: 'asc' } });
  }
}