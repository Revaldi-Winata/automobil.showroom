import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import { VehicleStatus } from '@prisma/client';

@Injectable()
export class VehicleService {
  constructor(private prisma: PrismaService) {}

  async findAll(query?: {
    brandId?: number;
    modelId?: number;
    status?: VehicleStatus;
    search?: string;
  }) {
    const where: any = {};

    if (query?.status) {
      where.status = query.status;
    }

    if (query?.brandId) {
      where.variant = {
        model: {
          brandId: Number(query.brandId),
        },
      };
    }

    if (query?.modelId) {
      where.variant = {
        ...where.variant,
        modelId: Number(query.modelId),
      };
    }

    if (query?.search) {
      where.OR = [
        { vin: { contains: query.search } },
        { plateNumber: { contains: query.search } },
        { variant: { name: { contains: query.search } } },
        { variant: { model: { name: { contains: query.search } } } },
      ];
    }

    return this.prisma.vehicle.findMany({
      where,
      include: {
        variant: {
          include: {
            model: {
              include: {
                brand: true,
              },
            },
          },
        },
        photos: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: number) {
    const vehicle = await this.prisma.vehicle.findUnique({
      where: { id },
      include: {
        variant: {
          include: {
            model: {
              include: {
                brand: true,
              },
            },
          },
        },
        photos: true,
        statusHistories: {
          include: {
            changedBy: {
              select: { id: true, fullName: true, role: true },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!vehicle) {
      throw new NotFoundException(`Kendaraan dengan ID ${id} tidak ditemukan.`);
    }

    return vehicle;
  }

  async getBrands() {
    return this.prisma.brand.findMany({
      include: {
        models: {
          include: {
            variants: true,
          },
        },
      },
    });
  }

  async updateStatus(
    id: number,
    newStatus: VehicleStatus,
    userId?: number,
    notes?: string,
  ) {
    const vehicle = await this.findOne(id);

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.vehicle.update({
        where: { id },
        data: { status: newStatus },
      });

      await tx.vehicleStatusHistory.create({
        data: {
          vehicleId: id,
          oldStatus: vehicle.status,
          newStatus,
          changedById: userId || null,
          notes: notes || `Status diubah menjadi ${newStatus}`,
        },
      });

      return updated;
    });
  }
}
