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

  async create(
    data: {
      vin: string;
      variantId?: number;
      modelName?: string;
      brandName?: string;
      price?: number | string;
      engineNumber?: string;
      plateNumber?: string;
      color?: string;
      manufactureYear?: number;
      odometer?: number;
      status?: VehicleStatus;
      description?: string;
      branch?: string;
    },
    userId?: number,
  ) {
    if (!data.vin) {
      throw new BadRequestException('VIN kendaraan wajib diisi.');
    }

    // 1. Resolve or find matching variant
    let variantId = data.variantId;
    if (!variantId) {
      let matchedVariant = null;
      if (data.modelName) {
        matchedVariant = await this.prisma.vehicleVariant.findFirst({
          where: {
            model: {
              name: { contains: data.modelName },
            },
          },
        });
      }

      if (!matchedVariant) {
        matchedVariant = await this.prisma.vehicleVariant.findFirst();
      }

      if (matchedVariant) {
        variantId = matchedVariant.id;
      } else {
        // Create baseline brand, model, and variant if catalog is empty
        const brand = await this.prisma.brand.create({
          data: { name: data.brandName || 'AutoMobil', country: 'Indonesia' },
        });
        const model = await this.prisma.vehicleModel.create({
          data: {
            brandId: brand.id,
            name: data.modelName || 'Horizon Cross GT',
            category: 'EV Fleet',
          },
        });
        const variant = await this.prisma.vehicleVariant.create({
          data: {
            modelId: model.id,
            name: 'Dual-Motor AWD Performance',
            year: 2026,
            transmission: 'AUTOMATIC',
            fuelType: 'ELECTRIC',
            basePrice: 69000,
          },
        });
        variantId = variant.id;
      }
    }

    const cleanPrice =
      typeof data.price === 'string'
        ? parseFloat(data.price.replace(/[^0-9.]/g, '')) || 69000
        : data.price || 69000;

    const engineNumber =
      data.engineNumber ||
      `ENG-${data.vin.replace(/[^A-Za-z0-9]/g, '')}-${Math.floor(1000 + Math.random() * 9000)}`;

    const plateNumber =
      data.plateNumber || `B ${Math.floor(1000 + Math.random() * 8999)} AM`;

    const status = data.status || VehicleStatus.AVAILABLE;

    return this.prisma.$transaction(async (tx) => {
      const vehicle = await tx.vehicle.create({
        data: {
          variantId,
          vin: data.vin,
          engineNumber,
          plateNumber,
          color: data.color || 'Monochrome Jet Black',
          odometer: data.odometer ?? 5,
          manufactureYear: data.manufactureYear || 2026,
          price: cleanPrice,
          status,
          description: data.description || 'Showroom display unit ready for client allocation.',
        },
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
      });

      await tx.vehicleStatusHistory.create({
        data: {
          vehicleId: vehicle.id,
          oldStatus: status,
          newStatus: status,
          changedById: userId || null,
          notes: 'Registrasi unit baru via Showroom Operations Dashboard',
        },
      });

      return vehicle;
    });
  }
}
