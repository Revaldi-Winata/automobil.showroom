/**
 * AutoMobil IMS - Automated Invariants & Integration Test Suite for Sprint 6
 * Focus: Modul 8 (After-Sales & Warranty) and Modul 9 & 10 (Workshop & Spare Parts)
 *
 * Verifies Invariants:
 * 1. TC-WKS-01: Pemotongan stok kuantitas suku cadang secara atomik saat Work Order mulai IN_PROGRESS.
 * 2. TC-WKS-02 (Part 1): Pencegahan alokasi suku cadang jika stok tidak mencukupi (INSUFFICIENT_SPARE_PART_STOCK).
 * 3. TC-WKS-02 (Part 2): Pemulihan stok suku cadang (reversal) secara otomatis saat Work Order dibatalkan.
 * 4. Handover & Warranty: Otomasi checklist 10-titik BASTK, penerbitan Garansi 3 Tahun, dan Service Reminder pertama.
 * 5. Safety Stock Alert: Deteksi suku cadang kritis saat stok <= minStockThreshold.
 */

import {
  PrismaClient,
  UserRole,
  VehicleStatus,
  WorkOrderStatus,
  StockAdjustmentType,
  HandoverStatus,
  WarrantyStatus,
  SalesOrderStatus,
} from '@prisma/client';
import { AfterSalesService } from './src/after-sales/after-sales.service';
import { WorkshopService } from './src/workshop/workshop.service';
import { SparePartsService } from './src/spare-parts/spare-parts.service';
import { PrismaService } from './src/database/prisma.service';

const prisma = new PrismaClient();
const prismaService = new PrismaService();

const afterSalesService = new AfterSalesService(prismaService);
const workshopService = new WorkshopService(prismaService);
const sparePartsService = new SparePartsService(prismaService);

interface AssertionReport {
  suite: string;
  name: string;
  passed: boolean;
  message?: string;
}

const reports: AssertionReport[] = [];

function assert(condition: boolean, suite: string, name: string, failureMessage: string) {
  if (condition) {
    reports.push({ suite, name, passed: true });
    console.log(`  ✅ [PASS] ${suite}: ${name}`);
  } else {
    reports.push({ suite, name, passed: false, message: failureMessage });
    console.error(`  ❌ [FAIL] ${suite}: ${name} -> ${failureMessage}`);
  }
}

async function runAllTests() {
  console.log('\n================================================================');
  console.log('🚀 RUNNING SPRINT 6: AFTER-SALES, WORKSHOP & SPARE PARTS INVARIANTS');
  console.log('================================================================\n');

  try {
    // 0. Setup dummy Master Data & Customer/Vehicle
    console.log('--- SETUP FIXTURES ---');

    // Gunakan variant yang sudah ada dari database seed
    const variant = await prisma.vehicleVariant.findFirstOrThrow({
      include: { model: { include: { brand: true } } },
    });

    // Buat unit kendaraan uji
    const testVin1 = `VIN-SP6-${Date.now().toString().slice(-8)}-1`;
    const vehicle1 = await prisma.vehicle.create({
      data: {
        variantId: variant.id,
        vin: testVin1,
        engineNumber: `ENG-${Date.now().toString().slice(-6)}-1`,
        color: 'Platinum White Pearl',
        manufactureYear: 2026,
        price: 625000000,
        status: VehicleStatus.AVAILABLE,
      },
    });

    // Buat Customer uji
    const customer = await prisma.customer.create({
      data: {
        fullName: 'Budi Test Customer',
        phone: '081299887766',
        email: `budi.customer.${Date.now()}@example.com`,
      },
    });

    // Pastikan ada kategori suku cadang
    let category = await prisma.sparePartCategory.findFirst();
    if (!category) {
      category = await prisma.sparePartCategory.create({
        data: {
          name: 'Fast Moving Test',
          description: 'Kategori pengujian suku cadang sprint 6',
        },
      });
    }

    // Buat Suku Cadang Uji dengan initial stock = 10, minStockThreshold = 5
    const partNumber1 = `PART-TEST-${Date.now().toString().slice(-6)}`;
    const sparePart1 = await sparePartsService.createSparePart({
      partNumber: partNumber1,
      name: 'Kampas Rem Depan Toyota Genuine Test',
      categoryId: category.id,
      initialStock: 10,
      minStockThreshold: 5,
      unitPrice: 350000,
      unitOfMeasure: 'SET',
    });

    console.log(`Fixtures ready: Vehicle #${vehicle1.id}, SparePart #${sparePart1.id} (Stock: 10)\n`);

    // =========================================================================
    // SUITE 1: TC-WKS-01 - Pemotongan Stok Atomik saat Work Order IN_PROGRESS
    // =========================================================================
    console.log('--- TEST SUITE 1: TC-WKS-01 Atomic Spare Part Deduction ---');

    // 1.1 Buat Work Order baru
    const wo1 = await workshopService.createWorkOrder({
      customerId: customer.id,
      vehicleId: vehicle1.id,
      currentMileage: 12500,
      customerComplaint: 'Rem bergetar saat kecepatan 80 km/h',
    });

    assert(
      wo1.status === WorkOrderStatus.REQUESTED,
      'TC-WKS-01',
      'Work Order status awal bernilai REQUESTED',
      `Expected REQUESTED, got ${wo1.status}`,
    );

    // 1.2 Tambahkan kebutuhan suku cadang: 3 unit
    const woWithPart = await workshopService.addPartToWorkOrder(wo1.id, {
      sparePartId: sparePart1.id,
      quantity: 3,
    });

    assert(
      woWithPart.partsUsed.length === 1 && woWithPart.partsUsed[0].quantity === 3,
      'TC-WKS-01',
      'Suku cadang 3 set berhasil dialokasikan ke dalam Work Order',
      'Alokasi suku cadang gagal',
    );

    // 1.3 Mulai pengerjaan servis (startWorkOrder)
    const startedWo = await workshopService.startWorkOrder(wo1.id);

    assert(
      startedWo.status === WorkOrderStatus.IN_PROGRESS,
      'TC-WKS-01',
      'Status Work Order berhasil bertransisi ke IN_PROGRESS',
      `Expected IN_PROGRESS, got ${startedWo.status}`,
    );

    // Verifikasi saldo stok berkurang dari 10 menjadi 7
    const freshPartAfterStart = await prisma.sparePart.findUnique({
      where: { id: sparePart1.id },
    });

    assert(
      freshPartAfterStart?.stockQuantity === 7,
      'TC-WKS-01',
      'Stok kuantitas suku cadang terpotong atomik dari 10 menjadi 7',
      `Expected 7, got ${freshPartAfterStart?.stockQuantity}`,
    );

    // Verifikasi catatan audit history mutasi
    const stockHistory1 = await prisma.sparePartStockHistory.findFirst({
      where: {
        sparePartId: sparePart1.id,
        type: StockAdjustmentType.CONSUMPTION_WORK_ORDER,
      },
      orderBy: { createdAt: 'desc' },
    });

    assert(
      stockHistory1 !== null && stockHistory1.quantityDelta === -3 && stockHistory1.balanceAfter === 7,
      'TC-WKS-01',
      'Audit log SparePartStockHistory mencatat CONSUMPTION_WORK_ORDER (-3) dengan balanceAfter 7',
      'Catatan mutasi stok tidak sesuai',
    );

    // =========================================================================
    // SUITE 2: TC-WKS-02 Part 1 - Pencegahan Alokasi Jika Stok Tidak Cukup
    // =========================================================================
    console.log('\n--- TEST SUITE 2: TC-WKS-02 Insufficient Stock Guard ---');

    // Buat WO kedua yang meminta 8 unit (sementara sisa stok hanya 7)
    const wo2 = await workshopService.createWorkOrder({
      customerId: customer.id,
      vehicleId: vehicle1.id,
      currentMileage: 12500,
      customerComplaint: 'Penggantian rem armada borongan',
    });

    await workshopService.addPartToWorkOrder(wo2.id, {
      sparePartId: sparePart1.id,
      quantity: 8, // Butuh 8, stok hanya 7
    });

    let caughtError: any = null;
    try {
      await workshopService.startWorkOrder(wo2.id);
    } catch (err) {
      caughtError = err;
    }

    assert(
      caughtError !== null &&
        (caughtError.response?.code === 'INSUFFICIENT_SPARE_PART_STOCK' ||
          caughtError.message?.includes('tidak mencukupi')),
      'TC-WKS-02',
      'Sistem menolak transisi IN_PROGRESS saat stok suku cadang tidak mencukupi (INSUFFICIENT_SPARE_PART_STOCK)',
      `Expected rejection, got ${JSON.stringify(caughtError)}`,
    );

    const freshPartAfterFail = await prisma.sparePart.findUnique({
      where: { id: sparePart1.id },
    });

    assert(
      freshPartAfterFail?.stockQuantity === 7,
      'TC-WKS-02',
      'Stok suku cadang tetap terlindungi pada 7 unit (Rollback atomik aman)',
      `Expected 7, got ${freshPartAfterFail?.stockQuantity}`,
    );

    // =========================================================================
    // SUITE 3: TC-WKS-02 Part 2 - Pemulihan Stok Otomatis saat WO Dibatalkan
    // =========================================================================
    console.log('\n--- TEST SUITE 3: TC-WKS-02 Stock Reversal on Cancellation ---');

    // Batalkan wo1 yang berstatus IN_PROGRESS (3 unit kampas rem)
    const cancelledWo = await workshopService.cancelWorkOrder(wo1.id);

    assert(
      cancelledWo.status === WorkOrderStatus.CANCELLED,
      'TC-WKS-02',
      'Work Order berhasil dibatalkan menjadi CANCELLED',
      `Expected CANCELLED, got ${cancelledWo.status}`,
    );

    // Verifikasi stok dipulihkan dari 7 kembali ke 10
    const restoredPart = await prisma.sparePart.findUnique({
      where: { id: sparePart1.id },
    });

    assert(
      restoredPart?.stockQuantity === 10,
      'TC-WKS-02',
      'Stok kuantitas suku cadang dipulihkan secara otomatis dari 7 kembali ke 10',
      `Expected 10, got ${restoredPart?.stockQuantity}`,
    );

    // Verifikasi audit log reversal
    const reversalHistory = await prisma.sparePartStockHistory.findFirst({
      where: {
        sparePartId: sparePart1.id,
        type: StockAdjustmentType.RESTOCK,
      },
      orderBy: { createdAt: 'desc' },
    });

    assert(
      reversalHistory !== null &&
        reversalHistory.quantityDelta === 3 &&
        reversalHistory.balanceAfter === 10,
      'TC-WKS-02',
      'Audit log SparePartStockHistory mencatat RESTOCK pemulihan (+3) dengan balanceAfter 10',
      'Catatan mutasi reversal stok tidak sesuai',
    );

    // =========================================================================
    // SUITE 4: After-Sales Handover, Warranty & Service Reminder Invariants
    // =========================================================================
    console.log('\n--- TEST SUITE 4: After-Sales BASTK, Warranty & Service Reminders ---');

    // Siapkan Sales Order lunas untuk kendaraan uji
    const salesOrder = await prisma.salesOrder.create({
      data: {
        orderNumber: `SO-TEST-${Date.now().toString().slice(-6)}`,
        customerId: customer.id,
        vehicleId: vehicle1.id,
        vehiclePrice: 625000000,
        totalOrderPrice: 625000000,
        totalPaidAmount: 625000000,
        outstandingBalance: 0,
        status: SalesOrderStatus.PAID,
      },
    });

    // 4.1 Jadwalkan Serah Terima (BASTK)
    const handover = await afterSalesService.scheduleHandover({
      salesOrderId: salesOrder.id,
      scheduledDate: new Date().toISOString(),
      notes: 'Persiapan serah terima BASTK unit uji',
    });

    assert(
      handover.status === HandoverStatus.SCHEDULED,
      'After-Sales',
      'Jadwal BASTK berhasil dibuat dengan status SCHEDULED',
      `Expected SCHEDULED, got ${handover.status}`,
    );

    // 4.2 Selesaikan Serah Terima dengan Checklist 10-Titik
    const checklist10Points = {
      cleanliness: true,
      toolKit: true,
      registrationDoc: true,
      duplicateKeys: true,
      manualBook: true,
      firstAidKit: true,
      fuelQuarter: true,
      featureDemo: true,
      physicalInspection: true,
      signCustomer: true,
    };

    const completionResult = await afterSalesService.completeHandover(handover.id, {
      checklist: checklist10Points,
      customerSignUrl: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPjwvc3ZnPg==',
      notes: 'Unit diserahkan dalam kondisi sempurna dan bersih.',
    });

    assert(
      completionResult.handover.status === HandoverStatus.COMPLETED,
      'After-Sales',
      'BASTK berhasil diselesaikan dengan status COMPLETED',
      `Expected COMPLETED, got ${completionResult.handover.status}`,
    );

    // Verifikasi Garansi 3 Tahun / 100.000 KM diterbitkan
    assert(
      completionResult.warranty !== null &&
        completionResult.warranty.durationMonths === 36 &&
        completionResult.warranty.maxMileage === 100000 &&
        completionResult.warranty.status === WarrantyStatus.ACTIVE,
      'After-Sales',
      'Sertifikat Garansi resmi 3 Tahun / 100.000 KM otomatis aktif',
      'Penerbitan garansi tidak sesuai spesifikasi',
    );

    // Verifikasi Pengingat Servis Pertama (1.000 KM) dijadwalkan
    assert(
      completionResult.serviceReminder !== null &&
        completionResult.serviceReminder.serviceMileage === 1000 &&
        completionResult.serviceReminder.isSent === false,
      'After-Sales',
      'Pengingat Servis Berkala Pertama (1.000 KM) otomatis dijadwalkan',
      'Pembuatan pengingat servis gagal',
    );

    // Verifikasi status mobil menjadi SOLD
    const soldVehicle = await prisma.vehicle.findUnique({
      where: { id: vehicle1.id },
    });

    assert(
      soldVehicle?.status === VehicleStatus.SOLD,
      'After-Sales',
      'Status unit kendaraan bertransisi menjadi SOLD secara permanen pasca BASTK',
      `Expected SOLD, got ${soldVehicle?.status}`,
    );

    // =========================================================================
    // SUITE 5: Safety Stock Alert Invariant
    // =========================================================================
    console.log('\n--- TEST SUITE 5: Safety Stock Alert Detection ---');

    // Buat part dengan minStockThreshold = 10, stok saat ini 6 (stok kritis)
    const lowStockPart = await sparePartsService.createSparePart({
      partNumber: `LOW-STOCK-${Date.now().toString().slice(-6)}`,
      name: 'Minyak Rem DOT 4 Test',
      categoryId: category.id,
      initialStock: 6,
      minStockThreshold: 10,
      unitPrice: 75000,
      unitOfMeasure: 'BOTOL',
    });

    const lowStockAlerts = await sparePartsService.getLowStockAlerts();
    const alertFound = lowStockAlerts.some((p) => p.id === lowStockPart.id);

    assert(
      alertFound === true,
      'Spare Parts',
      'Sistem mendeteksi suku cadang kritis saat stok <= minStockThreshold',
      'Suku cadang kritis tidak terdeteksi dalam alert',
    );

    // Restock part tersebut menjadi 15 (di atas threshold 10)
    await sparePartsService.adjustStock(lowStockPart.id, {
      type: StockAdjustmentType.RESTOCK,
      quantityDelta: 9, // 6 + 9 = 15
      referenceNote: 'Restock uji safety stock',
    });

    const updatedAlerts = await sparePartsService.getLowStockAlerts();
    const alertCleared = !updatedAlerts.some((p) => p.id === lowStockPart.id);

    assert(
      alertCleared === true,
      'Spare Parts',
      'Peringatan otomatis teratasi setelah kuantitas di-restock melampaui batas aman',
      'Peringatan stok masih aktif meski stok sudah dipulihkan',
    );

    console.log('\n================================================================');
    console.log('📊 SPRINT 6 TEST SUMMARY REPORT');
    console.log('================================================================');
    const passedCount = reports.filter((r) => r.passed).length;
    const totalCount = reports.length;
    console.log(`Total Invariants Tested: ${totalCount}`);
    console.log(`Passed: ${passedCount}`);
    console.log(`Failed: ${totalCount - passedCount}`);

    if (passedCount === totalCount) {
      console.log('🎉 100% SPRINT 6 INVARIANTS PASS!\n');
    } else {
      console.error('❌ Some invariants failed. Check logs above.\n');
      process.exit(1);
    }
  } catch (error) {
    console.error('💥 Unhandled Exception in Test Suite:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
    await prismaService.$disconnect();
  }
}

runAllTests();
