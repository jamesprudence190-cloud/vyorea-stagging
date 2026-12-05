CREATE TYPE "CompanyStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED');
CREATE TYPE "LocationType" AS ENUM ('BUS_STATION', 'COMPANY_AGENCY', 'AUTHORIZED_BOARDING_POINT');
CREATE TYPE "VerificationStatus" AS ENUM ('PENDING', 'VERIFIED', 'REJECTED');

ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "companyOwnerMarker" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "users" DROP COLUMN "companyOwnerMarker";

CREATE TABLE "companies" (
  "id" UUID NOT NULL,
  "name" TEXT NOT NULL,
  "legalName" TEXT,
  "registrationNo" TEXT,
  "countryCode" TEXT NOT NULL DEFAULT 'BJ',
  "city" TEXT NOT NULL,
  "address" TEXT,
  "phone" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "description" TEXT,
  "status" "CompanyStatus" NOT NULL DEFAULT 'PENDING',
  "rejectionReason" TEXT,
  "ownerId" UUID NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "companies_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "companies_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "companies_status_countryCode_idx" ON "companies"("status", "countryCode");
CREATE INDEX "companies_ownerId_idx" ON "companies"("ownerId");

CREATE TABLE "agencies" (
  "id" UUID NOT NULL,
  "companyId" UUID NOT NULL,
  "name" TEXT NOT NULL,
  "city" TEXT NOT NULL,
  "address" TEXT NOT NULL,
  "phone" TEXT,
  "verification" "VerificationStatus" NOT NULL DEFAULT 'PENDING',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "agencies_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "agencies_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "agencies_companyId_verification_idx" ON "agencies"("companyId", "verification");

CREATE TABLE "boarding_points" (
  "id" UUID NOT NULL,
  "name" TEXT NOT NULL,
  "city" TEXT NOT NULL,
  "address" TEXT NOT NULL,
  "type" "LocationType" NOT NULL,
  "agencyId" UUID,
  "isActive" BOOLEAN NOT NULL DEFAULT false,
  "latitude" DECIMAL(10,7),
  "longitude" DECIMAL(10,7),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "boarding_points_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "boarding_points_agencyId_fkey" FOREIGN KEY ("agencyId") REFERENCES "agencies"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX "boarding_points_city_type_isActive_idx" ON "boarding_points"("city", "type", "isActive");
