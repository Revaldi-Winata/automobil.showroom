import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';

@Injectable()
export class FinanceService {
  constructor(private prisma: PrismaService) {}

  async calculateSimulation(vehiclePrice: number, dpPercentage: number, tenorMonths: number, annualInterestRate = 4.5) {
    const downPayment = (vehiclePrice * dpPercentage) / 100;
    const principal = vehiclePrice - downPayment;
    const totalInterest = principal * (annualInterestRate / 100) * (tenorMonths / 12);
    const totalFinanced = principal + totalInterest;
    const monthlyInstallment = Math.round(totalFinanced / tenorMonths);

    return {
      vehiclePrice,
      downPayment,
      dpPercentage,
      principal,
      annualInterestRate,
      tenorMonths,
      totalInterest: Math.round(totalInterest),
      totalFinanced: Math.round(totalFinanced),
      monthlyInstallment,
    };
  }

  async findAllApplications() {
    return this.prisma.financingApplication.findMany({
      include: {
        salesOrder: {
          include: {
            customer: true,
            vehicle: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
