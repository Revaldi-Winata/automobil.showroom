/**
 * AutoMobil IMS - Automated Invariants & Integration Test Suite
 * Task: TASK-022 - Backend CRM, Test Drive & Sales Modules (REST APIs & Invariants)
 *
 * Verifies:
 * 1. CRM Module (Inquiry Auto-Link/Generate, RBAC Lead Scoping, Pipeline Transitions, Follow-ups, Summary)
 * 2. Test Drive Module & Invariant TC-DRV-01 (SIM A Validation, Status AVAILABLE, 2-Hour Buffer Enforcement)
 * 3. Sales Module & Invariant TC-FIN-01 (Discount <= 5M Auto-Approve, > 5M DRAFT & Manager Approval)
 * 4. Sales Module & Invariant TC-INV-01/02 (Atomic Booking Unit AVAILABLE -> RESERVED, Rejection of Double Booking)
 * 5. Sales Order Conversion & Booking Fee Credit Reconciliation
 */

import { PrismaClient, UserRole, VehicleStatus, LeadStatus, QuotationStatus, BookingStatus } from '@prisma/client';
import { CrmService } from './src/crm/crm.service';
import { TestDrivesService } from './src/test-drives/test-drives.service';
import { SalesService } from './src/sales/sales.service';
import { PrismaService } from './src/database/prisma.service';

const prisma = new PrismaClient();
const prismaService = new PrismaService();

const crmService = new CrmService(prismaService);
const testDrivesService = new TestDrivesService(prismaService);
const salesService = new SalesService(prismaService);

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
  console.log('\n==========================================================');
  console.log('🚀 RUNNING TASK-022 CRM, TEST DRIVE & SALES INVARIANT TESTS');
  console.log('==========================================================\n');

  try {
    // Ambil data referensi dari DB hasil seed
    const salesUser = await prisma.user.findFirst({ where: { role: UserRole.SALES } });
    const managerUser = await prisma.user.findFirst({ where: { role: UserRole.SALES_MANAGER } });
    const adminUser = await prisma.user.findFirst({ where: { role: UserRole.ADMIN } });
    const customerUser = await prisma.user.findFirst({
      where: { role: UserRole.CUSTOMER },
      include: { customerProfile: true },
    });

    if (!salesUser || !managerUser || !adminUser || !customerUser) {
      throw new Error('User seed data tidak lengkap. Pastikan database telah diseed.');
    }

    const availableVehicles = await prisma.vehicle.findMany({
      where: { status: VehicleStatus.AVAILABLE },
      take: 3,
    });

    if (availableVehicles.length < 2) {
      throw new Error('Dibutuhkan minimal 2 kendaraan AVAILABLE untuk pengujian.');
    }

    const vehicleA = availableVehicles[0];
    const vehicleB = availableVehicles[1];

    // Bersihkan sesi test drive, booking, dan sales order sebelumnya pada armada uji agar deterministik
    await prisma.testDrive.deleteMany({ where: { vehicleId: { in: [vehicleA.id, vehicleB.id] } } });
    await prisma.salesOrder.deleteMany({ where: { vehicleId: { in: [vehicleA.id, vehicleB.id] } } });
    await prisma.booking.deleteMany({ where: { vehicleId: { in: [vehicleA.id, vehicleB.id] } } });
    await prisma.vehicle.updateMany({
      where: { id: { in: [vehicleA.id, vehicleB.id] } },
      data: { status: VehicleStatus.AVAILABLE },
    });

    // ==========================================
    // 1. TEST SUITE: CRM MODULE
    // ==========================================
    console.log('--- 1. Testing CRM Module & Public Inquiry Flow ---');

    // 1.1 Public Inquiry Submission -> Auto Link / Generate Customer & Lead
    const inquiryResult = await crmService.createInquiry({
      fullName: 'Dewi Lestari',
      phone: '+628129998881',
      email: 'dewi.lestari@example.com',
      inquiryNotes: 'Tertarik informasi kredit dan simulasi trade-in Toyota Zenix',
      budgetRange: 550000000,
    });

    assert(
      inquiryResult.success === true && inquiryResult.data.leadId > 0 && inquiryResult.data.customerId > 0,
      'CRM',
      'Public Inquiry Auto-Generate Customer & Lead',
      'Gagal menghasilkan atau menautkan Customer dan Lead dari formulir inquiry',
    );

    const createdLeadId = inquiryResult.data.leadId;

    // 1.2 Penugasan Sales Rep (Assign Lead) oleh Manager
    const assignResult = await crmService.assignLead(
      createdLeadId,
      { assignedSalesId: salesUser.id },
      managerUser.id,
    );

    assert(
      assignResult.data.assignedSalesId === salesUser.id,
      'CRM',
      'Lead Assignment to Sales Representative',
      'Assigned sales ID tidak cocok dengan salesUser',
    );

    // 1.3 RBAC Isolation: Staf Sales hanya dapat melihat lead miliknya
    const salesLeads = await crmService.findAllLeads({}, { id: salesUser.id, role: UserRole.SALES });
    const allAssignedToSales = salesLeads.data.items.every((l) => l.assignedSalesId === salesUser.id);

    assert(
      allAssignedToSales,
      'CRM',
      'RBAC Scoping: Sales Only Views Own Leads',
      'Staf sales menerima lead yang bukan miliknya',
    );

    // 1.4 Transisi Tahapan Pipeline (Lead -> Contacted -> Interested -> Negotiation)
    const pipelineUpdate = await crmService.updatePipelineStatus(
      createdLeadId,
      { status: LeadStatus.INTERESTED, notes: 'Pelanggan telah dihubungi dan tertarik' },
      { id: salesUser.id, role: UserRole.SALES },
    );

    assert(
      pipelineUpdate.data.status === LeadStatus.INTERESTED,
      'CRM',
      'Pipeline Status Transition (INTERESTED)',
      'Status pipeline gagal diperbarui',
    );

    // 1.5 Pencatatan Follow-up Agenda
    const followUpResult = await crmService.createFollowUp(
      createdLeadId,
      {
        scheduledDate: new Date(Date.now() + 86400000).toISOString(),
        notes: 'Follow up penawaran harga via telepon',
        outcomeStatus: 'Customer requested price quotation',
      },
      { id: salesUser.id, role: UserRole.SALES },
    );

    assert(
      followUpResult.success === true && followUpResult.data.id > 0,
      'CRM',
      'Create Lead Follow-Up Record',
      'Gagal mencatat interaksi follow-up',
    );

    // 1.6 Agregasi Pipeline Summary
    const summaryResult = await crmService.getPipelineSummary({ id: adminUser.id, role: UserRole.ADMIN });
    assert(
      summaryResult.success === true && summaryResult.data.total > 0 && summaryResult.data.byStatus[LeadStatus.INTERESTED] >= 1,
      'CRM',
      'Pipeline Stage Aggregation Summary',
      'Ringkasan pipeline tidak valid',
    );

    // ==========================================
    // 2. TEST SUITE: TEST DRIVE & INVARIANT TC-DRV-01
    // ==========================================
    console.log('\n--- 2. Testing Test Drive Module & Invariant TC-DRV-01 ---');

    // 2.1 Penolakan jika SIM A tidak valid / tidak disertakan
    let simRejected = false;
    try {
      await testDrivesService.create(
        {
          vehicleId: vehicleA.id,
          customerId: inquiryResult.data.customerId,
          scheduledDate: new Date(Date.now() + 24 * 3600000).toISOString(),
          driverLicenseNo: '   ', // invalid
        },
        adminUser,
      );
    } catch (e: any) {
      simRejected = e.status === 400 || e.message.includes('SIM A');
    }

    assert(
      simRejected,
      'Test Drive',
      'TC-DRV-01: Rejection of Missing/Empty SIM A',
      'Sistem mengizinkan test drive tanpa nomor SIM A yang sah',
    );

    // 2.2 Reservasi Sesi Pertama pada Vehicle A (Sukses)
    const session1Time = new Date(Date.now() + 48 * 3600000); // 2 hari ke depan pukul 10:00
    session1Time.setMinutes(0, 0, 0);

    const tdSession1 = await testDrivesService.create(
      {
        vehicleId: vehicleA.id,
        customerId: inquiryResult.data.customerId,
        scheduledDate: session1Time.toISOString(),
        driverLicenseNo: 'SIMA-31710987654321',
      },
      adminUser,
    );

    assert(
      tdSession1.success === true && tdSession1.data.id > 0,
      'Test Drive',
      'TC-DRV-01: Successful Initial Test Drive Booking with SIM A',
      'Gagal membuat sesi test drive pertama yang sah',
    );

    // 2.3 Invariant TC-DRV-01: Penolakan sesi kedua dalam rentang buffer 2 jam pada armada yang sama
    const conflictTime = new Date(session1Time.getTime() + 60 * 60 * 1000); // Selisih 1 jam (< 2 jam)
    let bufferConflictTriggered = false;

    try {
      await testDrivesService.create(
        {
          vehicleId: vehicleA.id,
          customerId: inquiryResult.data.customerId,
          scheduledDate: conflictTime.toISOString(),
          driverLicenseNo: 'SIMA-31710987654322',
        },
        adminUser,
      );
    } catch (err: any) {
      bufferConflictTriggered =
        err.status === 409 || (err.response && err.response.error === 'TestDriveBufferConflict');
    }

    assert(
      bufferConflictTriggered,
      'Test Drive',
      'TC-DRV-01: Enforcement of Minimum 2-Hour Buffer Between Sessions',
      'Sistem meloloskan sesi bentrok dalam buffer 2 jam pada armada yang sama',
    );

    // 2.4 Penerimaan sesi kedua di luar jeda buffer 2 jam (misal 3 jam kemudian)
    const validNextTime = new Date(session1Time.getTime() + 3 * 60 * 60 * 1000); // Selisih 3 jam (> 2 jam)
    const tdSession2 = await testDrivesService.create(
      {
        vehicleId: vehicleA.id,
        customerId: inquiryResult.data.customerId,
        scheduledDate: validNextTime.toISOString(),
        driverLicenseNo: 'SIMA-31710987654323',
      },
      adminUser,
    );

    assert(
      tdSession2.success === true && tdSession2.data.id > 0,
      'Test Drive',
      'TC-DRV-01: Acceptance of Session Outside 2-Hour Buffer Window',
      'Sistem menolak sesi valid di luar rentang buffer 2 jam',
    );

    // 2.5 Penyelesaian Sesi Test Drive dengan Feedback Pelanggan
    const completeResult = await testDrivesService.complete(
      tdSession1.data.id,
      {
        customerFeedback: 'Akselerasi mesin hybrid sangat responsif dan kabin hening',
        salesNotes: 'Pelanggan siap melanjutkan ke penawaran harga',
        proceedToQuotation: true,
      },
      salesUser,
    );

    assert(
      completeResult.data.status === 'COMPLETED' && completeResult.data.customerFeedback !== null,
      'Test Drive',
      'Complete Test Drive with Customer Feedback',
      'Gagal menandai sesi COMPLETED atau feedback tidak terekam',
    );

    // ==========================================
    // 3. TEST SUITE: SALES QUOTATION & INVARIANT TC-FIN-01
    // ==========================================
    console.log('\n--- 3. Testing Quotation Management & Invariant TC-FIN-01 ---');

    // 3.1 Diskon <= Rp 5.000.000 oleh Staf Sales -> Otomatis Terbit (ISSUED)
    const normalQuotation = await salesService.createQuotation(
      {
        leadId: createdLeadId,
        vehicleId: vehicleA.id,
        discountAmount: 4000000, // Rp 4.000.000 <= Rp 5.000.000
        notes: 'Diskon standar pameran',
      },
      salesUser,
    );

    assert(
      normalQuotation.data.status === QuotationStatus.ISSUED,
      'Sales Quotation',
      'TC-FIN-01: Discount <= 5M Auto-Issued by Sales Staff',
      `Status penawaran bernilai '${normalQuotation.data.status}', seharusnya ISSUED`,
    );

    // 3.2 Diskon > Rp 5.000.000 oleh Staf Sales -> Status DRAFT (Menunggu Approval)
    const draftQuotation = await salesService.createQuotation(
      {
        leadId: createdLeadId,
        vehicleId: vehicleA.id,
        discountAmount: 8000000, // Rp 8.000.000 > Rp 5.000.000
        notes: 'Diskon khusus pembelian tunai akhir bulan',
      },
      salesUser,
    );

    assert(
      draftQuotation.data.status === QuotationStatus.DRAFT,
      'Sales Quotation',
      'TC-FIN-01: Discount > 5M Defaults to DRAFT for Sales Staff',
      `Status penawaran bernilai '${draftQuotation.data.status}', seharusnya DRAFT`,
    );

    // 3.3 Approval oleh Sales Manager -> Status Menjadi ISSUED
    const approvedQuotation = await salesService.approveQuotation(
      draftQuotation.data.id,
      { approvalNotes: 'Disetujui oleh Sales Manager untuk volume target' },
      managerUser,
    );

    assert(
      approvedQuotation.data.status === QuotationStatus.ISSUED,
      'Sales Quotation',
      'TC-FIN-01: Explicit Sales Manager Approval Transitions DRAFT -> ISSUED',
      `Status penawaran setelah approval bernilai '${approvedQuotation.data.status}', seharusnya ISSUED`,
    );

    // ==========================================
    // 4. TEST SUITE: BOOKING INVARIANTS TC-INV-01 & TC-INV-02
    // ==========================================
    console.log('\n--- 4. Testing Booking Invariants TC-INV-01 & TC-INV-02 ---');

    // Pastikan vehicleB berstatus AVAILABLE
    const vCheck = await prisma.vehicle.findUnique({ where: { id: vehicleB.id } });
    assert(
      vCheck?.status === VehicleStatus.AVAILABLE,
      'Sales Booking',
      'Pre-condition: Vehicle B is AVAILABLE',
      'Vehicle B tidak berstatus AVAILABLE sebelum booking',
    );

    // 4.1 Booking Pertama pada Vehicle B -> Atomik Transisi Status ke RESERVED
    const bookingResult = await salesService.createBooking(
      {
        vehicleId: vehicleB.id,
        customerId: inquiryResult.data.customerId,
        quotationId: approvedQuotation.data.id,
        bookingFee: 5000000,
        notes: 'Pemesanan unit dengan booking fee Rp 5.000.000',
      },
      adminUser,
    );

    // Verifikasi Vehicle B status berubah menjadi RESERVED
    const updatedVehicleB = await prisma.vehicle.findUnique({ where: { id: vehicleB.id } });
    assert(
      updatedVehicleB?.status === VehicleStatus.RESERVED,
      'Sales Booking',
      'TC-INV-01: Atomic Transition Vehicle Status AVAILABLE -> RESERVED',
      `Status unit kendaraan setelah booking bernilai '${updatedVehicleB?.status}', seharusnya RESERVED`,
    );

    // Verifikasi audit VehicleStatusHistory tercatat
    const historyEntry = await prisma.vehicleStatusHistory.findFirst({
      where: { vehicleId: vehicleB.id },
      orderBy: { createdAt: 'desc' },
    });

    assert(
      historyEntry?.oldStatus === VehicleStatus.AVAILABLE && historyEntry?.newStatus === VehicleStatus.RESERVED,
      'Sales Booking',
      'TC-INV-01: Audit Log VehicleStatusHistory Recorded Atomically',
      'VehicleStatusHistory tidak tercatat dengan transisi AVAILABLE -> RESERVED',
    );

    // 4.2 Invariant TC-INV-02: Penolakan mutlak pemesanan ganda (Double Booking Conflict)
    let doubleBookingRejected = false;
    try {
      await salesService.createBooking(
        {
          vehicleId: vehicleB.id, // Unit sudah RESERVED
          customerId: inquiryResult.data.customerId,
          bookingFee: 5000000,
        },
        adminUser,
      );
    } catch (err: any) {
      doubleBookingRejected =
        err.status === 409 || (err.response && err.response.error === 'VehicleNotAvailable');
    }

    assert(
      doubleBookingRejected,
      'Sales Booking',
      'TC-INV-02: Double Booking Rejection on RESERVED Unit (ConflictException)',
      'Sistem mengizinkan pemesanan ganda pada unit yang sedang berstatus RESERVED',
    );

    // ==========================================
    // 5. TEST SUITE: SALES ORDER & RECONCILIATION
    // ==========================================
    console.log('\n--- 5. Testing Sales Order Creation & Fee Reconciliation ---');

    const salesOrderResult = await salesService.createSalesOrder(
      {
        bookingId: bookingResult.data.id,
        additionalCosts: 2000000,
        orderNotes: 'Termasuk aksesoris kaca film V-Kool dan karpet dasar',
      },
      salesUser,
    );

    assert(
      salesOrderResult.success === true &&
        salesOrderResult.data.bookingId === bookingResult.data.id &&
        Number(salesOrderResult.data.bookingFeeCredit) === 5000000,
      'Sales Order',
      'Sales Order Creation & Booking Fee Credit Reconciliation',
      'Booking fee credit tidak terekonsiliasi ke Sales Order',
    );

    // Verifikasi booking status berubah menjadi CONVERTED_TO_ORDER
    const convertedBooking = await prisma.booking.findUnique({ where: { id: bookingResult.data.id } });
    assert(
      convertedBooking?.status === BookingStatus.CONVERTED_TO_ORDER,
      'Sales Order',
      'Booking Status Converted to CONVERTED_TO_ORDER',
      `Status booking bernilai '${convertedBooking?.status}', seharusnya CONVERTED_TO_ORDER`,
    );

    // ==========================================
    // SUMMARY
    // ==========================================
    console.log('\n==========================================================');
    const totalTests = reports.length;
    const passedTests = reports.filter((r) => r.passed).length;
    const failedTests = reports.filter((r) => !r.passed).length;

    console.log(`TOTAL INVARIANT TESTS: ${totalTests}`);
    console.log(`PASSED: ${passedTests}`);
    console.log(`FAILED: ${failedTests}`);
    console.log('==========================================================\n');

    if (failedTests > 0) {
      process.exit(1);
    } else {
      console.log('🎉 ALL INVARIANTS (TC-INV-01, TC-INV-02, TC-DRV-01, TC-FIN-01) VERIFIED 100%!');
      process.exit(0);
    }
  } catch (err) {
    console.error('Fatal error during test execution:', err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
    await prismaService.$disconnect();
  }
}

runAllTests();
