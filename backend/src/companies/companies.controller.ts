import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { CreateAgencyDto } from './dto/create-agency.dto';
import { CreateCompanyDto } from './dto/create-company.dto';
import { CompaniesService } from './companies.service';

@Controller()
export class CompaniesController {
  constructor(private readonly companies: CompaniesService) {}

  @Post('companies')
  createCompany(@CurrentUser() user: { id: string }, @Body() dto: CreateCompanyDto) {
    return this.companies.createCompany(user.id, dto);
  }

  @Post('agencies')
  createAgency(@CurrentUser() user: { id: string }, @Body() dto: CreateAgencyDto) {
    return this.companies.createAgency(user.id, dto);
  }

  @Public()
  @Get('companies')
  listCompanies() {
    return this.companies.listPublicCompanies();
  }

  @Public()
  @Get('boarding-points')
  listBoardingPoints(@Query('city') city?: string) {
    return this.companies.listPublicBoardingPoints(city);
  }
}