import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCompanyDto } from './dto/create-company.dto';
import { CreateAgencyDto } from './dto/create-agency.dto';

@Injectable()
export class CompaniesService {
  constructor(private readonly prisma: PrismaService) {}

  async createCompany(userId: string, dto: CreateCompanyDto) {
    return this.prisma.$transaction(async (tx) => {
      const company = await tx.company.create({
        data: { ...dto, ownerId: userId, countryCode: dto.countryCode ?? 'BJ' },
        select: { id: true, name: true, city: true, status: true, createdAt: true },
      });
      await tx.user.update({ where: { id: userId }, data: { role: 'OPERATOR' } });
      return company;
    });
  }

  async createAgency(userId: string, dto: CreateAgencyDto) {
    const company = await this.prisma.company.findUnique({ where: { id: dto.companyId } });
    if (!company) throw new NotFoundException('Compagnie introuvable');
    if (company.ownerId !== userId) throw new ForbiddenException('Vous ne gérez pas cette compagnie');
    if (company.status !== 'APPROVED') throw new ForbiddenException('La compagnie doit être approuvée avant de publier ses agences');
    return this.prisma.agency.create({
      data: { ...dto, verification: 'PENDING' },
      select: { id: true, companyId: true, name: true, city: true, verification: true },
    });
  }

  listPublicCompanies() {
    return this.prisma.company.findMany({
      where: { status: 'APPROVED' },
      select: { id: true, name: true, city: true, countryCode: true },
      orderBy: { name: 'asc' },
    });
  }

  listPublicBoardingPoints(city?: string) {
    return this.prisma.boardingPoint.findMany({
      where: { isActive: true, ...(city ? { city: { equals: city, mode: 'insensitive' as const } } : {}) },
      select: { id: true, name: true, city: true, address: true, type: true, agency: { select: { company: { select: { id: true, name: true } } } } },
      orderBy: [{ city: 'asc' }, { name: 'asc' }],
    });
  }
}