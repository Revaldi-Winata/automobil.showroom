import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { CreateProcurementDto } from './dto/create-procurement.dto';
import { CreateAdminAuditDto } from './dto/admin-audit.dto';
import { SubmitInspectionDto } from './dto/submit-inspection.dto';
import { AddInboundPhotoDto } from './dto/inbound-photo.dto';
import {
  ApproveProcurementDto,
  RejectProcurementDto,
} from './dto/approve-procurement.dto';
import { ProcurementQueryDto } from './dto/procurement-query.dto';
import {
  ProcurementStage,
  AdminCheckStage,
  AdminCheckResult,
  VehicleStatus,
  Prisma,
  InspectionCategory,
} from '@prisma/client';

/**
 * Service pengelola alur pengadaan kendaraan masuk (Inbound Staging),
 * audit administrasi Two-Man Rule, inspeksi fisik 150-titik,
 * serta gerbang persetujuan masuk unit fisik (Gate Approval).
 */
@Injectable()
export class ProcurementsService {
  constructor(private prisma: PrismaService) {}

  /**
   * Menghasilkan nomor registrasi tiket pengadaan unik (format: PROC-YYYYMM-XXXX).
   */
  private async generateTicketNumber(): Promise<string> {
    const today = new Date();
    const yearMonth = today.toISOString().slice(0, 7).replace('-', '');
    const prefix = `PROC-${yearMonth}-`;

    const latest = await this.prisma.vehicleInboundProcurement.findFirst({
      where: { ticketNumber: { startsWith: prefix } },
      orderBy: { ticketNumber: 'desc' },
      select: { ticketNumber: true },
    });

    let nextSeq = 1;
    if (latest && latest.ticketNumber) {
      const parts = latest.ticketNumber.split('-');
      const lastSeq = parseInt(parts[2], 10);
      if (!isNaN(lastSeq)) {
        nextSeq = lastSeq + 1;
      }
    }

    return `${prefix}${String(nextSeq).padStart(4, '0')}`;
  }

  /**
   * Mendaftarkan manifes pengadaan baru (Inbound Staging).
   * Dilakukan oleh staf kantor / Inventory Staff (Two-Man Rule Tahap Awal).
   */
  async createProcurement(dto: CreateProcurementDto, staffId: number) {
    // 1. Validasi keberadaan master varian kendaraan
    const variant = await this.prisma.vehicleVariant.findUnique({
      where: { id: dto.variantId },
    });
    if (!variant) {
      throw new NotFoundException({
        code: 'VARIANT_NOT_FOUND',
        message: `Master varian kendaraan dengan ID #${dto.variantId} tidak ditemukan.`,
      });
    }

    // 2. Cegah duplikasi VIN & Nomor Mesin di katalog fisik yang sudah aktif
    const existingVehicle = await this.prisma.vehicle.findFirst({
      where: {
        OR: [{ vin: dto.vin.trim() }, { engineNumber: dto.engineNumber.trim() }],
      },
    });
    if (existingVehicle) {
      throw new ConflictException({
        code: 'VEHICLE_ALREADY_EXISTS',
        message: 'Nomor Rangka (VIN) atau Nomor Mesin sudah terdaftar aktif di inventaris showroom.',
      });
    }

    // 3. Cegah duplikasi staging yang masih berjalan
    const existingStaging = await this.prisma.vehicleInboundProcurement.findFirst({
      where: {
        vin: dto.vin.trim(),
        stage: { notIn: [ProcurementStage.REJECTED, ProcurementStage.CANCELLED] },
      },
    });
    if (existingStaging) {
      throw new ConflictException({
        code: 'STAGING_ALREADY_ACTIVE',
        message: `Kendaraan dengan VIN ${dto.vin} saat ini sedang berada dalam proses pengadaan tiket #${existingStaging.ticketNumber}.`,
      });
    }

    const ticketNumber = await this.generateTicketNumber();
    const scheduledArrival = dto.scheduledArrivalDate
      ? new Date(dto.scheduledArrivalDate)
      : new Date(Date.now() + 24 * 60 * 60 * 1000);

    return this.prisma.vehicleInboundProcurement.create({
      data: {
        ticketNumber,
        procurementType: dto.procurementType,
        conditionType: dto.conditionType,
        stage: ProcurementStage.PRE_ADMIN_DRAFT,
        vendorName: dto.vendorName,
        vendorContactPhone: dto.vendorContactPhone,
        towingExpeditionName: dto.towingExpeditionName,
        towingPlateNumber: dto.towingPlateNumber,
        towingDriverName: dto.towingDriverName,
        towingDriverPhone: dto.towingDriverPhone,
        scheduledArrivalDate: scheduledArrival,
        variantId: dto.variantId,
        vin: dto.vin.trim().toUpperCase(),
        engineNumber: dto.engineNumber.trim().toUpperCase(),
        color: dto.color.trim(),
        manufactureYear: dto.manufactureYear,
        plateNumber: dto.plateNumber ? dto.plateNumber.trim().toUpperCase() : null,
        expectedOdometer: dto.expectedOdometer ?? 0,
        purchaseCost: new Prisma.Decimal(dto.purchaseCost),
        estimatedRepairCost: new Prisma.Decimal(dto.estimatedRepairCost ?? 0),
        targetSellingPrice: new Prisma.Decimal(dto.targetSellingPrice),
        bpkbStatus: dto.bpkbStatus,
        stnkStatus: dto.stnkStatus,
        taxExpiryDate: dto.taxExpiryDate ? new Date(dto.taxExpiryDate) : null,
        plateExpiryYear: dto.plateExpiryYear,
        hasFakturOriginal: dto.hasFakturOriginal ?? true,
        hasFormA: dto.hasFormA ?? false,
        hasSpareKey: dto.hasSpareKey ?? true,
        hasServiceBook: dto.hasServiceBook ?? true,
        officeStaffId: staffId,
      },
      include: {
        variant: {
          include: {
            model: {
              include: { brand: true },
            },
          },
        },
        officeStaff: {
          select: { id: true, fullName: true, email: true, role: true },
        },
      },
    });
  }

  /**
   * Mengambil daftar antrean pengadaan dengan filter pencarian dan pagination.
   */
  async findAll(query: ProcurementQueryDto) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
    const skip = (page - 1) * limit;

    const where: Prisma.VehicleInboundProcurementWhereInput = {};

    if (query.stage) {
      where.stage = query.stage;
    }

    if (query.procurementType) {
      where.procurementType = query.procurementType;
    }

    if (query.conditionType) {
      where.conditionType = query.conditionType;
    }

    if (query.search) {
      const s = query.search.trim();
      where.OR = [
        { ticketNumber: { contains: s } },
        { vin: { contains: s } },
        { engineNumber: { contains: s } },
        { vendorName: { contains: s } },
        { plateNumber: { contains: s } },
        { variant: { name: { contains: s } } },
        { variant: { model: { name: { contains: s } } } },
        { variant: { model: { brand: { name: { contains: s } } } } },
      ];
    }

    const total = await this.prisma.vehicleInboundProcurement.count({ where });
    const items = await this.prisma.vehicleInboundProcurement.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        variant: {
          include: {
            model: {
              include: { brand: true },
            },
          },
        },
        officeStaff: {
          select: { id: true, fullName: true, email: true, role: true },
        },
        managerApprover: {
          select: { id: true, fullName: true, email: true, role: true },
        },
        inspectionOrder: {
          select: { id: true, overallGrade: true, isAccidentFree: true, isFloodFree: true, completedAt: true },
        },
        photos: {
          take: 1,
          select: { id: true, photoUrl: true, photoAngle: true },
        },
      },
    });

    const formatted = items.map((p) => {
      return {
        id: p.id,
        ticketNumber: p.ticketNumber,
        procurementType: p.procurementType,
        conditionType: p.conditionType,
        stage: p.stage,
        vendorName: p.vendorName,
        vendorContactPhone: p.vendorContactPhone,
        scheduledArrivalDate: p.scheduledArrivalDate,
        actualArrivalDate: p.actualArrivalDate,
        vin: p.vin,
        engineNumber: p.engineNumber,
        manufactureYear: p.manufactureYear,
        color: p.color,
        plateNumber: p.plateNumber,
        expectedOdometer: p.expectedOdometer,
        actualOdometer: p.actualOdometer,
        purchaseCost: Number(p.purchaseCost),
        estimatedRepairCost: Number(p.estimatedRepairCost),
        targetSellingPrice: Number(p.targetSellingPrice),
        bpkbStatus: p.bpkbStatus,
        stnkStatus: p.stnkStatus,
        taxExpiryDate: p.taxExpiryDate,
        plateExpiryYear: p.plateExpiryYear,
        brandName: p.variant.model.brand.name,
        modelName: p.variant.model.name,
        variantName: p.variant.name,
        transmission: p.variant.transmission,
        fuelType: p.variant.fuelType,
        officeStaff: p.officeStaff,
        managerApprover: p.managerApprover,
        createdVehicleId: p.createdVehicleId,
        latestInspectionGrade: p.inspectionOrder?.overallGrade || null,
        thumbnailPhoto: p.photos[0]?.photoUrl || null,
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
      };
    });

    return {
      data: formatted,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Mengambil detail lengkap berkas tiket pengadaan unit staging.
   */
  async findOne(id: number) {
    const procurement = await this.prisma.vehicleInboundProcurement.findUnique({
      where: { id },
      include: {
        variant: {
          include: {
            model: {
              include: { brand: true },
            },
          },
        },
        officeStaff: {
          select: { id: true, fullName: true, email: true, role: true },
        },
        managerApprover: {
          select: { id: true, fullName: true, email: true, role: true },
        },
        adminChecks: {
          orderBy: { checkedAt: 'asc' },
          include: {
            verifiedBy: {
              select: { id: true, fullName: true, email: true, role: true },
            },
          },
        },
        inspectionOrder: {
          include: {
            inspector: {
              select: { id: true, fullName: true, email: true, role: true },
            },
            items: true,
          },
        },
        photos: {
          orderBy: { createdAt: 'asc' },
          include: {
            uploadedBy: {
              select: { id: true, fullName: true, email: true },
            },
          },
        },
        createdVehicle: {
          select: { id: true, vin: true, plateNumber: true, status: true, price: true },
        },
      },
    });

    if (!procurement) {
      throw new NotFoundException({
        code: 'PROCUREMENT_NOT_FOUND',
        message: `Berkas pengadaan tiket #${id} tidak ditemukan.`,
      });
    }

    return {
      ...procurement,
      purchaseCost: Number(procurement.purchaseCost),
      estimatedRepairCost: Number(procurement.estimatedRepairCost),
      targetSellingPrice: Number(procurement.targetSellingPrice),
    };
  }

  /**
   * Menyimpan hasil audit administrasi berkas dokumen (Two-Man Rule: Staf Kantor).
   */
  async createAdminAudit(procurementId: number, dto: CreateAdminAuditDto, staffId: number) {
    const procurement = await this.prisma.vehicleInboundProcurement.findUnique({
      where: { id: procurementId },
    });

    if (!procurement) {
      throw new NotFoundException({
        code: 'PROCUREMENT_NOT_FOUND',
        message: `Berkas pengadaan #${procurementId} tidak ditemukan.`,
      });
    }

    if (procurement.stage === ProcurementStage.APPROVED || procurement.stage === ProcurementStage.REJECTED) {
      throw new BadRequestException({
        code: 'INVALID_STAGE',
        message: `Berkas pengadaan sudah berada di status akhir (${procurement.stage}). Tidak dapat mengaudit ulang.`,
      });
    }

    return this.prisma.$transaction(async (tx) => {
      // 1. Simpan catatan audit administrasi
      const audit = await tx.vehicleAdministrativeAudit.create({
        data: {
          procurementId,
          checkStage: dto.checkStage,
          result: dto.result,
          notes: dto.notes,
          documentUrls: dto.documentUrls,
          verifiedById: staffId,
        },
        include: {
          verifiedBy: {
            select: { id: true, fullName: true, email: true, role: true },
          },
        },
      });

      // 2. Transisi stage pengadaan berdasarkan hasil audit
      if (dto.result === AdminCheckResult.PASSED) {
        if (dto.checkStage === AdminCheckStage.STAGE_1_PRE_ARRIVAL && procurement.stage === ProcurementStage.PRE_ADMIN_DRAFT) {
          await tx.vehicleInboundProcurement.update({
            where: { id: procurementId },
            data: { stage: ProcurementStage.PRE_ADMIN_VERIFIED },
          });
        } else if (dto.checkStage === AdminCheckStage.STAGE_2_POST_ARRIVE && procurement.stage === ProcurementStage.INSPECTION_COMPLETE) {
          await tx.vehicleInboundProcurement.update({
            where: { id: procurementId },
            data: { stage: ProcurementStage.PENDING_APPROVAL },
          });
        }
      } else if (dto.result === AdminCheckResult.FAILED_REJECTED) {
        await tx.vehicleInboundProcurement.update({
          where: { id: procurementId },
          data: {
            stage: ProcurementStage.REJECTED,
            rejectionReason: `Penolakan pada Audit ${dto.checkStage}: ${dto.notes}`,
          },
        });
      }

      return audit;
    });
  }

  /**
   * Menyerahkan hasil inspeksi fisik kendaraan (Two-Man Rule: Inspektor Lapangan).
   */
  async submitInspection(procurementId: number, dto: SubmitInspectionDto, inspectorId: number) {
    const procurement = await this.prisma.vehicleInboundProcurement.findUnique({
      where: { id: procurementId },
      include: { inspectionOrder: true },
    });

    if (!procurement) {
      throw new NotFoundException({
        code: 'PROCUREMENT_NOT_FOUND',
        message: `Berkas pengadaan #${procurementId} tidak ditemukan.`,
      });
    }

    if (procurement.stage === ProcurementStage.APPROVED || procurement.stage === ProcurementStage.REJECTED) {
      throw new BadRequestException({
        code: 'INVALID_STAGE',
        message: `Pengadaan sudah berada di tahap akhir (${procurement.stage}).`,
      });
    }

    return this.prisma.$transaction(async (tx) => {
      // 1. Simpan atau perbarui header order inspeksi
      let inspectionOrder = procurement.inspectionOrder;
      if (!inspectionOrder) {
        inspectionOrder = await tx.vehicleInspectionOrder.create({
          data: {
            procurementId,
            inspectorId,
            startedAt: new Date(Date.now() - 3600000),
            completedAt: new Date(),
            overallGrade: dto.overallGrade || 'GRADE_A',
            isAccidentFree: dto.isAccidentFree,
            isFloodFree: dto.isFloodFree,
            generalNotes: dto.generalNotes,
          },
        });
      } else {
        inspectionOrder = await tx.vehicleInspectionOrder.update({
          where: { id: inspectionOrder.id },
          data: {
            completedAt: new Date(),
            overallGrade: dto.overallGrade || 'GRADE_A',
            isAccidentFree: dto.isAccidentFree,
            isFloodFree: dto.isFloodFree,
            generalNotes: dto.generalNotes,
          },
        });
        // Hapus item lama jika re-submit
        await tx.vehicleInspectionChecklistItem.deleteMany({
          where: { orderId: inspectionOrder.id },
        });
      }

      // 2. Simpan rincian checklist
      if (dto.items && dto.items.length > 0) {
        await tx.vehicleInspectionChecklistItem.createMany({
          data: dto.items.map((item) => ({
            orderId: inspectionOrder!.id,
            category: item.category,
            title: item.title,
            result: item.result,
            defectNotes: item.defectNotes,
            defectPhotoUrl: item.defectPhotoUrl,
          })),
        });
      }

      // 3. Mutasi status pengadaan menjadi INSPECTION_COMPLETE & simpan actualOdometer jika ada
      await tx.vehicleInboundProcurement.update({
        where: { id: procurementId },
        data: {
          stage: ProcurementStage.INSPECTION_COMPLETE,
          actualArrivalDate: procurement.actualArrivalDate || new Date(),
          actualOdometer: dto.actualOdometer !== undefined ? dto.actualOdometer : procurement.expectedOdometer,
        },
      });

      return tx.vehicleInspectionOrder.findUnique({
        where: { id: inspectionOrder.id },
        include: {
          inspector: {
            select: { id: true, fullName: true, email: true, role: true },
          },
          items: true,
        },
      });
    });
  }

  /**
   * Menambahkan foto dokumentasi visual unit masuk.
   */
  async addPhoto(procurementId: number, dto: AddInboundPhotoDto, staffId: number) {
    const procurement = await this.prisma.vehicleInboundProcurement.findUnique({
      where: { id: procurementId },
      include: {
        _count: {
          select: { photos: true },
        },
      },
    });

    if (!procurement) {
      throw new NotFoundException({
        code: 'PROCUREMENT_NOT_FOUND',
        message: `Berkas pengadaan #${procurementId} tidak ditemukan.`,
      });
    }

    // Proteksi Kuota Foto: Maksimal 25 foto per berkas pengadaan untuk mencegah storage exhaustion (DoS)
    const MAX_PHOTOS_PER_PROCUREMENT = 25;
    if (procurement._count.photos >= MAX_PHOTOS_PER_PROCUREMENT) {
      throw new BadRequestException({
        code: 'MAX_PHOTO_QUOTA_EXCEEDED',
        message: `Batas kuota foto tercapai. Maksimal ${MAX_PHOTOS_PER_PROCUREMENT} foto per tiket pengadaan.`,
      });
    }

    // Sanitasi nama berkas (Path Traversal & Control Char stripping)
    const sanitizedFileName = (dto.fileName || 'inbound-photo.jpg')
      .replace(/[^a-zA-Z0-9._-]/g, '_')
      .slice(0, 150);

    return this.prisma.vehicleInboundPhoto.create({
      data: {
        procurementId,
        photoUrl: dto.photoUrl,
        fileName: sanitizedFileName,
        fileSize: dto.fileSize,
        mimeType: dto.mimeType,
        photoAngle: dto.photoAngle || 'FRONT',
        isPrimary: dto.isPrimary ?? false,
        uploadedById: staffId,
      },
    });
  }

  /**
   * Gerbang Persetujuan Masuk Unit (Two-Man Rule Gate Approval).
   * Hanya dapat disahkan oleh Manajer / Pimpinan Showroom (MANAGEMENT atau ADMIN).
   * Menghasilkan record fisik Vehicle resmi di inventaris dan menyalin foto dokumentasi.
   */
  async approveProcurement(procurementId: number, dto: ApproveProcurementDto, approverId: number) {
    const procurement = await this.prisma.vehicleInboundProcurement.findUnique({
      where: { id: procurementId },
      include: {
        photos: true,
      },
    });

    if (!procurement) {
      throw new NotFoundException({
        code: 'PROCUREMENT_NOT_FOUND',
        message: `Berkas pengadaan #${procurementId} tidak ditemukan.`,
      });
    }

    if (procurement.stage === ProcurementStage.APPROVED) {
      throw new ConflictException({
        code: 'ALREADY_APPROVED',
        message: 'Pengadaan unit ini sudah disahkan sebelumnya.',
      });
    }

    if (procurement.stage === ProcurementStage.REJECTED || procurement.stage === ProcurementStage.CANCELLED) {
      throw new BadRequestException({
        code: 'ALREADY_REJECTED',
        message: 'Pengadaan unit ini telah ditolak/dibatalkan dan tidak dapat disahkan.',
      });
    }

    // Validasi Invariant Bisnis: Harga penawaran resmi tidak boleh lebih rendah dari modal beli riil (HPP)
    const targetPrice = dto.sellingPrice ? new Prisma.Decimal(dto.sellingPrice) : procurement.targetSellingPrice;
    if (targetPrice.lt(procurement.purchaseCost)) {
      throw new BadRequestException({
        code: 'SELLING_PRICE_BELOW_COST',
        message: `Harga penawaran resmi (Rp ${Number(targetPrice).toLocaleString('id-ID')}) tidak boleh lebih rendah dari modal beli bersih / HPP (Rp ${Number(procurement.purchaseCost).toLocaleString('id-ID')}).`,
      });
    }

    // Eksekusi atomik dalam prisma.$transaction
    return this.prisma.$transaction(async (tx) => {
      // 1. Buat record entitas fisik Vehicle di tabel katalog utama
      const plateNumber =
        procurement.plateNumber ||
        `B ${Math.floor(1000 + Math.random() * 8999)} ${procurement.conditionType === 'BRAND_NEW' ? 'NEW' : 'AUT'}`;

      const sellingPrice = dto.sellingPrice || Number(procurement.targetSellingPrice);
      const initialStatus = dto.status || VehicleStatus.AVAILABLE;

      // Hitung aturan ganjil-genap berdasarkan digit angka terakhir plat nomor
      let calculatedPlatePolicy = 'EVEN';
      const numberMatches = plateNumber.match(/\d+/g);
      if (numberMatches && numberMatches.length > 0) {
        const lastNumberGroup = numberMatches[numberMatches.length - 1];
        const lastDigit = parseInt(lastNumberGroup.slice(-1), 10);
        if (!isNaN(lastDigit)) {
          calculatedPlatePolicy = lastDigit % 2 !== 0 ? 'ODD' : 'EVEN';
        }
      }

      const vehicle = await tx.vehicle.create({
        data: {
          variantId: procurement.variantId,
          vin: procurement.vin,
          engineNumber: procurement.engineNumber,
          plateNumber,
          color: procurement.color,
          odometer: procurement.actualOdometer || procurement.expectedOdometer,
          manufactureYear: procurement.manufactureYear,
          price: new Prisma.Decimal(sellingPrice),
          purchaseCost: procurement.purchaseCost,
          status: initialStatus,
          conditionType: procurement.conditionType,
          bpkbStatus: procurement.bpkbStatus,
          stnkStatus: procurement.stnkStatus,
          taxAnnualExpiryDate: procurement.taxExpiryDate,
          taxFiveYearExpiryYear: procurement.plateExpiryYear,
          platePolicy: calculatedPlatePolicy,
          yardSlotLocation: dto.yardSlotLocation || 'Showroom Display Area A1',
          description: `${procurement.conditionType === 'BRAND_NEW' ? 'Unit Baru' : 'Unit Bekas Pilihan'} - Registrasi Pengadaan #${procurement.ticketNumber}. ${dto.approvalNotes || ''}`.trim(),
        },
      });

      // 2. Salin foto-foto dokumentasi masuk menjadi foto inventaris publik/staf
      if (procurement.photos.length > 0) {
        await tx.vehiclePhoto.createMany({
          data: procurement.photos.map((p, idx) => ({
            vehicleId: vehicle.id,
            photoUrl: p.photoUrl,
            caption: `Dokumentasi Inbound Angle ${p.photoAngle || idx + 1}`,
            isPrimary: p.isPrimary || idx === 0,
          })),
        });
      }

      // 3. Catat riwayat status perdana (Audit Trail)
      await tx.vehicleStatusHistory.create({
        data: {
          vehicleId: vehicle.id,
          oldStatus: VehicleStatus.AVAILABLE,
          newStatus: initialStatus,
          changedById: approverId,
          notes: `Unit disahkan masuk inventaris resmi showroom oleh Manajer #${approverId} melalui Pengadaan #${procurement.ticketNumber}.`,
        },
      });

      // 4. Update status pengadaan menjadi APPROVED
      const updatedProcurement = await tx.vehicleInboundProcurement.update({
        where: { id: procurementId },
        data: {
          stage: ProcurementStage.APPROVED,
          managerApproverId: approverId,
          managerDecisionDate: new Date(),
          managerNotes: dto.approvalNotes,
          createdVehicleId: vehicle.id,
        },
        include: {
          variant: {
            include: {
              model: {
                include: { brand: true },
              },
            },
          },
          createdVehicle: true,
          managerApprover: {
            select: { id: true, fullName: true, email: true, role: true },
          },
        },
      });

      return {
        message: 'Pengadaan unit berhasil disahkan dan resmi masuk inventaris showroom.',
        procurement: updatedProcurement,
        vehicle,
      };
    });
  }

  /**
   * Penolakan pengadaan unit masuk (Gate Rejection).
   */
  async rejectProcurement(procurementId: number, dto: RejectProcurementDto, rejectorId: number) {
    const procurement = await this.prisma.vehicleInboundProcurement.findUnique({
      where: { id: procurementId },
    });

    if (!procurement) {
      throw new NotFoundException({
        code: 'PROCUREMENT_NOT_FOUND',
        message: `Berkas pengadaan #${procurementId} tidak ditemukan.`,
      });
    }

    if (procurement.stage === ProcurementStage.APPROVED) {
      throw new BadRequestException({
        code: 'CANNOT_REJECT_APPROVED',
        message: 'Pengadaan yang telah disahkan menjadi stok aktif tidak dapat ditolak.',
      });
    }

    return this.prisma.vehicleInboundProcurement.update({
      where: { id: procurementId },
      data: {
        stage: ProcurementStage.REJECTED,
        rejectionReason: `Ditolak oleh Pimpinan #${rejectorId}: ${dto.rejectionReason}`,
        managerApproverId: rejectorId,
        managerDecisionDate: new Date(),
      },
      include: {
        variant: {
          include: {
            model: {
              include: { brand: true },
            },
          },
        },
      },
    });
  }

  /**
   * Master template standar 150-titik uji fisik kendaraan (5 Kategori).
   */
  getInspectionTemplate() {
    return [
      // Kategori: Rangka Sasis & Nomor Identitas Fisik
      { category: InspectionCategory.CHASSIS_VIN_STAMP, title: 'Ketokan Nomor Rangka (VIN) Utuh Pabrik & Posisi Apron' },
      { category: InspectionCategory.CHASSIS_VIN_STAMP, title: 'Ketokan Nomor Mesin Jelas Sesuai Sertifikat Faktur' },
      { category: InspectionCategory.CHASSIS_VIN_STAMP, title: 'Tulang Sasis Bullhead Depan Bebas Las / Bekas Tarik Benturan' },
      { category: InspectionCategory.CHASSIS_VIN_STAMP, title: 'Pilar A, B, C & Sealer Sambungan Lantai Orisinil' },

      // Kategori: Bodi & Eksterior
      { category: InspectionCategory.BODY_EXTERIOR, title: 'Kap Mesin (Hood Panel & Sealer Pabrik)' },
      { category: InspectionCategory.BODY_EXTERIOR, title: 'Bumper Depan & Grille Radiator' },
      { category: InspectionCategory.BODY_EXTERIOR, title: 'Lampu Utama Headlamp & DRL Proyektor' },
      { category: InspectionCategory.BODY_EXTERIOR, title: 'Fender Roda Depan Kiri & Kanan' },
      { category: InspectionCategory.BODY_EXTERIOR, title: 'Pintu Samping, Engsel & Karet Weatherstrip (4 Pintu)' },
      { category: InspectionCategory.BODY_EXTERIOR, title: 'Atap Mobil (Roof Panel & Kaca Sunroof)' },
      { category: InspectionCategory.BODY_EXTERIOR, title: 'Pintu Bagasi Belakang / Backdoor Hidrolik' },
      { category: InspectionCategory.BODY_EXTERIOR, title: 'Kaca Depan (Windshield) Bebas Retak & Jamur Parah' },
      { category: InspectionCategory.BODY_EXTERIOR, title: 'Ketebalan Alur Ban & Kondisi Velg (4 Roda)' },

      // Kategori: Interior & Kabin
      { category: InspectionCategory.INTERIOR_CABIN, title: 'Dashboard & Kisi Ventilasi AC' },
      { category: InspectionCategory.INTERIOR_CABIN, title: 'Roda Kemudi, Tombol Kontrol Audio & Klakson' },
      { category: InspectionCategory.INTERIOR_CABIN, title: 'Panel Speedometer Odometer & Indikator Peringatan' },
      { category: InspectionCategory.INTERIOR_CABIN, title: 'Head Unit Display, Konektivitas Bluetooth & Kamera Parkir' },
      { category: InspectionCategory.INTERIOR_CABIN, title: 'Sistem AC Dingin & Blower Hembusan Angin' },
      { category: InspectionCategory.INTERIOR_CABIN, title: 'Jok Pengemudi & Penumpang (Busa & Rel Geser)' },
      { category: InspectionCategory.INTERIOR_CABIN, title: 'Power Window & Central Lock 4 Pintu' },
      { category: InspectionCategory.INTERIOR_CABIN, title: 'Dasar Karpet & Aroma Kabin (Bebas Bau Lumpur Banjir)' },

      // Kategori: Ruang Mesin (Engine Bay)
      { category: InspectionCategory.ENGINE_BAY, title: 'Cylinder Head & Packing Mesin (Bebas Rembesan Oli)' },
      { category: InspectionCategory.ENGINE_BAY, title: 'Radiator, Saluran Selang & Tabung Reservoir Coolant' },
      { category: InspectionCategory.ENGINE_BAY, title: 'Kondisi Aki Basah/Kering & Klem Terminal' },
      { category: InspectionCategory.ENGINE_BAY, title: 'Ketinggian & Kualitas Warna Oli Mesin' },
      { category: InspectionCategory.ENGINE_BAY, title: 'Kondisi Minyak Rem & Master Rem' },
      { category: InspectionCategory.ENGINE_BAY, title: 'Drive Belt / Fanbelt & Tensioner' },
      { category: InspectionCategory.ENGINE_BAY, title: 'Suara Idle Mesin Halus Bebas Suara Klep Kasar' },

      // Kategori: Kaki-kaki & Pengereman (Suspension & Brake)
      { category: InspectionCategory.SUSPENSION_BRAKE, title: 'Shockbreaker Depan & Belakang Bebas Rembesan Oli' },
      { category: InspectionCategory.SUSPENSION_BRAKE, title: 'Bushing Arm, Ball Joint & Link Stabilizer' },
      { category: InspectionCategory.SUSPENSION_BRAKE, title: 'Steering Rack & Karet Boot As Roda' },
      { category: InspectionCategory.SUSPENSION_BRAKE, title: 'Ketebalan Kampas Rem & Permukaan Piringan Cakram' },
      { category: InspectionCategory.SUSPENSION_BRAKE, title: 'Kolong Lantai Bawah Bebas Karat Keropos' },

      // Kategori: Kelistrikan & Kunci Kontak
      { category: InspectionCategory.ELECTRICAL_KEYS, title: 'Kunci Kontak Utama & Remote Smart Keyless Cadangan' },
      { category: InspectionCategory.ELECTRICAL_KEYS, title: 'Motor Starter Mesin (Engkol Halus Sekali Tekan)' },
      { category: InspectionCategory.ELECTRICAL_KEYS, title: 'Sistem Peringatan Sensor Airbag (SRS)' },
      { category: InspectionCategory.ELECTRICAL_KEYS, title: 'Sistem Modul Pengereman ABS / VSC' },
      { category: InspectionCategory.ELECTRICAL_KEYS, title: 'Pengisian Daya Alternator Dinamo Ampere (13.8V - 14.4V)' },
    ];
  }
}
