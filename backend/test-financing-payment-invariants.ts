/**
 * AutoMobil IMS - Automated Invariants & Integration Test Suite for Sprint 5
 * Focus: Modul 6 (Financing & Trade-In) and Modul 7 (Payments, Settlement & Refund)
 *
 * Verifies Invariants:
 * 1. TC-FIN-02: Mesin kalkulasi simulasi pembiayaan kredit akurat matematis.
 * 2. TC-FIN-03: Rekonsiliasi atomik Trade-In Allowance pada Sales Order via prisma.$transaction.
 * 3. TC-FIN-04: Transaksi pembayaran, akumulasi totalPaidAmount, dan auto-settlement ke status PAID.
 * 4. Refund Invariant: Pembatalan dan refund booking fee membebaskan status mobil kembali ke AVAILABLE.
 */

import {
  PrismaClient,
  UserRole,
  VehicleStatus,
  SalesOrderStatus,
  PaymentStatus,
  PaymentType,
  PaymentMethod,
  TradeInStatus,
  FinancingStatus,
  BookingStatus,
} from '@prisma/client';
import { FinancingService } from './src/financing/financing.service';
import { TradeInService } from './src/trade-in/trade-in.service';
import { PaymentsService } from './src/payments/payments.service';
import { SalesService } from './src/sales/sales.service';
import { PrismaService } from './src/database/prisma.service';

const prisma = new PrismaClient();
const prismaService = new PrismaService();

const financingService = new FinancingService(prismaService);
const tradeInService = new TradeInService(prismaService);
const paymentsService = new PaymentsService(prismaService);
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
  console.log('\n================================================================');
  console.log('🚀 RUNNING SPRINT 5: FINANCING, TRADE-IN & PAYMENT INVARIANT TESTS');
  console.log('================================================================\n');

  try {
    // 1. Ambil data aktor
    const adminUser = await prisma.user.findFirst({ where: { role: UserRole.ADMIN } });
    const managerUser = await prisma.user.findFirst({ where: { role: UserRole.SALES_MANAGER } });
    const salesUser = await prisma.user.findFirst({ where: { role: UserRole.SALES } });
    const financeUser = await prisma.user.findFirst({ where: { role: UserRole.FINANCE_STAFF } });
    const customerUser = await prisma.user.findFirst({
      where: { role: UserRole.CUSTOMER },
      include: { customerProfile: true },
    });

    if (!adminUser || !managerUser || !salesUser || !customerUser) {
      console.error('❌ Data seed master tidak mencukupi untuk menjalankan pengujian.');
      process.exit(1);
    }

    const testFinanceStaff = financeUser || adminUser;

    // ================================================================
    // SUITE 1: FINANCING SIMULATION ENGINE (TC-FIN-02)
    // ================================================================
    console.log('\n--- SUITE 1: FINANCING SIMULATION CALCULATION (TC-FIN-02) ---');

    // Skenario: Mobil seharga Rp 500.000.000, DP 20% (Rp 100.000.000), Tenor 36 bulan (3 tahun), Bunga flat 4.5% p.a.
    // Pokok Pinjaman = 500.000.000 - 100.000.000 = 400.000.000
    // Total Bunga = 400.000.000 * 0.045 * (36 / 12) = 54.000.000
    // Total Financed = 400.000.000 + 54.000.000 = 454.000.000
    // Cicilan / Bulan = round(454.000.000 / 36) = 12.611.111
    const simResult = financingService.calculateSimulation({
      vehiclePrice: 500000000,
      downPaymentPercentage: 20,
      tenorMonths: 36,
      annualInterestRate: 4.5,
    });

    assert(
      simResult.success === true && simResult.data.downPaymentAmount === 100000000,
      'TC-FIN-02',
      'Besaran Uang Muka (DP 20%) terhitung tepat Rp 100.000.000',
      `Didapat: ${simResult.data?.downPaymentAmount}`,
    );

    assert(
      simResult.data.financedPrincipal === 400000000,
      'TC-FIN-02',
      'Pokok pembiayaan terhitung tepat Rp 400.000.000',
      `Didapat: ${simResult.data?.financedPrincipal}`,
    );

    assert(
      simResult.data.totalInterest === 54000000,
      'TC-FIN-02',
      'Total bunga flat selama 36 bulan terhitung tepat Rp 54.000.000',
      `Didapat: ${simResult.data?.totalInterest}`,
    );

    assert(
      simResult.data.monthlyInstallment === 12611111,
      'TC-FIN-02',
      'Angsuran per bulan terhitung tepat Rp 12.611.111 / bulan',
      `Didapat: ${simResult.data?.monthlyInstallment}`,
    );

    // ================================================================
    // SUITE 2: TEST SETUP - SIAPKAN UNIT & SALES ORDER
    // ================================================================
    console.log('\n--- SETUP: MEMBUAT KENDARAAN, BOOKING & SALES ORDER UNTUK UJI TRANSAKSI ---');

    // Buat kendaraan uji
    const testVariant = await prisma.vehicleVariant.findFirst();
    const testVin = `TEST-SPRINT5-${Date.now()}`;
    const testVehicle = await prisma.vehicle.create({
      data: {
        variantId: testVariant!.id,
        vin: testVin,
        engineNumber: `ENG-${Date.now()}`,
        color: 'Monochrome Silver',
        manufactureYear: 2026,
        price: 500000000,
        status: VehicleStatus.AVAILABLE,
      },
    });

    // Buat Booking
    const bookingRes = await salesService.createBooking(
      {
        customerId: customerUser.customerProfile!.id,
        vehicleId: testVehicle.id,
        bookingFee: 5000000,
      },
      salesUser,
    );

    const testBooking = bookingRes.data;

    // Terbitkan Sales Order
    const soRes = await salesService.createSalesOrder(
      {
        bookingId: testBooking.id,
        additionalCosts: 2000000,
        orderNotes: 'Uji Coba Sprint 5 Financing & Payment',
      },
      salesUser,
    );

    const testSalesOrder = soRes.data;
    console.log(
      `  ℹ️ Sales Order #${testSalesOrder.orderNumber} dibuat. Total: Rp ${Number(testSalesOrder.totalOrderPrice).toLocaleString('id-ID')}, Outstanding: Rp ${Number(testSalesOrder.outstandingBalance).toLocaleString('id-ID')}`,
    );

    // ================================================================
    // SUITE 3: FINANCING APPLICATION LIFECYCLE
    // ================================================================
    console.log('\n--- SUITE 3: APLIKASI PEMBIAYAAN LEASING ---');

    const appRes = await financingService.createApplication({
      salesOrderId: testSalesOrder.id,
      leasingProviderName: 'BCA Finance',
      downPayment: 100000000,
      financedAmount: 397000000,
      tenorMonths: 36,
      annualInterestRate: 4.5,
      estimatedMonthlyCost: 12516472,
      approvalNotes: 'Aplikasi leasing uji coba Sprint 5',
    });

    assert(
      appRes.success === true && appRes.data.status === FinancingStatus.SUBMITTED,
      'Financing App',
      'Aplikasi pembiayaan leasing berhasil diajukan dengan status SUBMITTED',
      `Status: ${appRes.data?.status}`,
    );

    const updatedApp = await financingService.updateStatus(appRes.data.id, {
      status: FinancingStatus.APPROVED,
      approvalNotes: 'Disetujui oleh BCA Finance dengan plafon penuh',
    });

    assert(
      updatedApp.data.status === FinancingStatus.APPROVED,
      'Financing App',
      'Status aplikasi pembiayaan berhasil diperbarui menjadi APPROVED',
      `Status: ${updatedApp.data?.status}`,
    );

    // ================================================================
    // SUITE 4: TRADE-IN APPRAISAL & INVARIANT TC-FIN-03
    // ================================================================
    console.log('\n--- SUITE 4: TRADE-IN APPRAISAL & INVARIANT TC-FIN-03 ---');

    const initialOutstanding = Number(testSalesOrder.outstandingBalance);
    const appraisedAmount = 150000000;

    // 1. Catat appraisal
    const tradeInRes = await tradeInService.recordAppraisal({
      salesOrderId: testSalesOrder.id,
      vehicleBrand: 'Toyota',
      vehicleModel: 'Yaris 1.5 S CVT',
      manufactureYear: 2021,
      odometerReading: 38000,
      licensePlate: 'B 9999 QA',
      overallCondition: 'Good',
      inspectionReport: 'Kondisi mesin terawat, bodi mulus orisinil',
      appraisedValue: appraisedAmount,
    });

    assert(
      tradeInRes.success === true && tradeInRes.data.status === TradeInStatus.APPRAISED,
      'TC-FIN-03',
      'Appraisal dicatat dengan status awal APPRAISED',
      `Status: ${tradeInRes.data?.status}`,
    );

    // 2. Persetujuan Sales Manager yang secara atomik mengkreditkan tradeInAllowance
    const approveRes = await tradeInService.approveAppraisal(
      tradeInRes.data.id,
      {
        approved: true,
        notes: 'Disetujui potongan trade-in Rp 150.000.000',
      },
      managerUser,
    );

    assert(
      approveRes.success === true && approveRes.data.status === TradeInStatus.ACCEPTED,
      'TC-FIN-03',
      'Status trade-in beralih ke ACCEPTED pasca persetujuan manager',
      `Status: ${approveRes.data?.status}`,
    );

    // Verifikasi pemotongan saldo pada Sales Order di DB
    const freshSOAfterTradeIn = await prisma.salesOrder.findUnique({
      where: { id: testSalesOrder.id },
    });

    const expectedOutstanding = initialOutstanding - appraisedAmount;
    assert(
      Number(freshSOAfterTradeIn!.tradeInAllowance) === appraisedAmount,
      'TC-FIN-03',
      `tradeInAllowance pada Sales Order tercatat Rp ${appraisedAmount.toLocaleString('id-ID')}`,
      `Didapat: ${freshSOAfterTradeIn?.tradeInAllowance}`,
    );

    assert(
      Number(freshSOAfterTradeIn!.outstandingBalance) === expectedOutstanding,
      'TC-FIN-03',
      `Outstanding balance berkurang atomik menjadi Rp ${expectedOutstanding.toLocaleString('id-ID')}`,
      `Didapat: ${freshSOAfterTradeIn?.outstandingBalance}`,
    );

    // ================================================================
    // SUITE 5: PEMBAYARAN & INVARIANT TC-FIN-04 (AUTO-SETTLEMENT)
    // ================================================================
    console.log('\n--- SUITE 5: TRANSAKSI PEMBAYARAN & INVARIANT TC-FIN-04 ---');

    const outstandingToPay = Number(freshSOAfterTradeIn!.outstandingBalance);
    const halfPayment = Math.floor(outstandingToPay / 2);
    const finalPayment = outstandingToPay - halfPayment;

    // 1. Pembayaran Pertama (Down Payment parsial)
    const pay1Res = await paymentsService.recordPayment(
      {
        salesOrderId: testSalesOrder.id,
        amount: halfPayment,
        paymentType: PaymentType.DOWN_PAYMENT,
        paymentMethod: PaymentMethod.BANK_TRANSFER,
        referenceProof: 'https://storage.automobil.com/slips/dp-half.jpg',
      },
      customerUser,
    );

    assert(
      pay1Res.data.status === PaymentStatus.PENDING_VERIFICATION,
      'TC-FIN-04',
      'Pembayaran pertama tercatat berstatus PENDING_VERIFICATION',
      `Status: ${pay1Res.data.status}`,
    );

    // Verifikasi pembayaran pertama oleh Finance Staff
    const verify1 = await paymentsService.verifyPayment(
      pay1Res.data.id,
      { status: PaymentStatus.VERIFIED as any, notes: 'Dana masuk rekening BCA' },
      testFinanceStaff,
    );

    assert(
      verify1.data.payment.status === PaymentStatus.VERIFIED,
      'TC-FIN-04',
      'Pembayaran pertama berhasil diverifikasi oleh tim keuangan',
      `Status: ${verify1.data.payment.status}`,
    );

    const freshSOAfterPay1 = await prisma.salesOrder.findUnique({
      where: { id: testSalesOrder.id },
    });

    assert(
      Number(freshSOAfterPay1!.outstandingBalance) === finalPayment,
      'TC-FIN-04',
      `Outstanding balance berkurang presisi menjadi Rp ${finalPayment.toLocaleString('id-ID')}`,
      `Didapat: ${freshSOAfterPay1?.outstandingBalance}`,
    );

    assert(
      freshSOAfterPay1!.status !== SalesOrderStatus.PAID,
      'TC-FIN-04',
      'Sales Order belum berstatus PAID karena masih menyisakan saldo piutang',
      `Status: ${freshSOAfterPay1?.status}`,
    );

    // 2. Pembayaran Kedua (Pelunasan Sisa / Settlement)
    const pay2Res = await paymentsService.recordPayment(
      {
        salesOrderId: testSalesOrder.id,
        amount: finalPayment,
        paymentType: PaymentType.SETTLEMENT,
        paymentMethod: PaymentMethod.BANK_TRANSFER,
        referenceProof: 'https://storage.automobil.com/slips/settlement.jpg',
      },
      customerUser,
    );

    const verify2 = await paymentsService.verifyPayment(
      pay2Res.data.id,
      { status: PaymentStatus.VERIFIED as any, notes: 'Pelunasan sisa tagihan terkonfirmasi' },
      testFinanceStaff,
    );

    const freshSOAfterSettlement = await prisma.salesOrder.findUnique({
      where: { id: testSalesOrder.id },
    });

    assert(
      Number(freshSOAfterSettlement!.outstandingBalance) === 0,
      'TC-FIN-04',
      'Outstanding balance lunas menjadi Rp 0',
      `Didapat: ${freshSOAfterSettlement?.outstandingBalance}`,
    );

    assert(
      freshSOAfterSettlement!.status === SalesOrderStatus.PAID,
      'TC-FIN-04',
      'Status Sales Order secara atomik beralih menjadi PAID pasca pelunasan',
      `Status: ${freshSOAfterSettlement?.status}`,
    );

    // ================================================================
    // SUITE 6: INVARIANT REFUND & PEMBEBASAN UNIT KE AVAILABLE
    // ================================================================
    console.log('\n--- SUITE 6: INVARIANT REFUND & PEMBEBASAN UNIT KE AVAILABLE ---');

    // Buat kendaraan baru & booking untuk menguji skenario refund
    const refundVehicle = await prisma.vehicle.create({
      data: {
        variantId: testVariant!.id,
        vin: `REFUND-VIN-${Date.now()}`,
        engineNumber: `ENG-REF-${Date.now()}`,
        color: 'Arctic White',
        manufactureYear: 2026,
        price: 450000000,
        status: VehicleStatus.AVAILABLE,
      },
    });

    const refundBookingRes = await salesService.createBooking(
      {
        customerId: customerUser.customerProfile!.id,
        vehicleId: refundVehicle.id,
        bookingFee: 5000000,
      },
      salesUser,
    );

    // Pastikan status kendaraan terkunci ke RESERVED akibat booking
    const vehicleAfterBooking = await prisma.vehicle.findUnique({
      where: { id: refundVehicle.id },
    });

    assert(
      vehicleAfterBooking!.status === VehicleStatus.RESERVED,
      'Refund Invariant',
      'Kendaraan terkunci ke RESERVED setelah booking diterbitkan',
      `Status: ${vehicleAfterBooking?.status}`,
    );

    // Buat Sales Order
    const refundSORes = await salesService.createSalesOrder(
      { bookingId: refundBookingRes.data.id },
      salesUser,
    );

    // Catat & verifikasi pembayaran booking fee
    const bookingFeePayment = await paymentsService.recordPayment(
      {
        salesOrderId: refundSORes.data.id,
        amount: 5000000,
        paymentType: PaymentType.BOOKING_FEE,
        paymentMethod: PaymentMethod.BANK_TRANSFER,
        referenceProof: 'https://storage.automobil.com/slips/booking-fee.jpg',
      },
      customerUser,
    );

    await paymentsService.verifyPayment(
      bookingFeePayment.data.id,
      { status: PaymentStatus.VERIFIED as any },
      testFinanceStaff,
    );

    // Eksekusi REFUND pembayaran booking fee
    const refundExec = await paymentsService.processRefund(
      bookingFeePayment.data.id,
      {
        refundAmount: 5000000,
        reason: 'Customer membatalkan pembelian dalam masa tenggang 24 jam.',
      },
      testFinanceStaff,
    );

    assert(
      refundExec.success === true && refundExec.data.payment.status === PaymentStatus.REFUNDED,
      'Refund Invariant',
      'Pembayaran berhasil di-refund dengan status REFUNDED',
      `Status: ${refundExec.data.payment.status}`,
    );

    // Verifikasi pembebasan unit fisik kendaraan kembali ke AVAILABLE
    const vehicleAfterRefund = await prisma.vehicle.findUnique({
      where: { id: refundVehicle.id },
    });

    assert(
      vehicleAfterRefund!.status === VehicleStatus.AVAILABLE,
      'Refund Invariant',
      'Status unit fisik kendaraan berhasil dibebaskan kembali ke AVAILABLE',
      `Status: ${vehicleAfterRefund?.status}`,
    );

    // Verifikasi audit trail VehicleStatusHistory
    const statusHistory = await prisma.vehicleStatusHistory.findFirst({
      where: {
        vehicleId: refundVehicle.id,
        newStatus: VehicleStatus.AVAILABLE,
      },
      orderBy: { createdAt: 'desc' },
    });

    assert(
      statusHistory !== null,
      'Refund Invariant',
      'Audit log riwayat mutasi status (VehicleStatusHistory) berhasil tercatat',
      `History notes: ${statusHistory?.notes}`,
    );

    // ================================================================
    // SUITE 7: FINANCIAL SUMMARY AGGREGATION
    // ================================================================
    console.log('\n--- SUITE 7: RINGKASAN METRIK FINANSIAL DEALER ---');

    const summaryRes = await paymentsService.getFinancialSummary();

    assert(
      summaryRes.success === true && summaryRes.data.totalSalesVolume > 0,
      'Financial Summary',
      `Total omset teragregasi valid (Rp ${summaryRes.data.totalSalesVolume.toLocaleString('id-ID')})`,
      `Volume: ${summaryRes.data.totalSalesVolume}`,
    );

    assert(
      summaryRes.data.totalReceived > 0,
      'Financial Summary',
      `Total kas masuk terverifikasi valid (Rp ${summaryRes.data.totalReceived.toLocaleString('id-ID')})`,
      `Received: ${summaryRes.data.totalReceived}`,
    );

    assert(
      summaryRes.data.totalRefundedAmount >= 5000000,
      'Financial Summary',
      `Total refund teragregasi valid (Rp ${summaryRes.data.totalRefundedAmount.toLocaleString('id-ID')})`,
      `Refunded: ${summaryRes.data.totalRefundedAmount}`,
    );

    // ================================================================
    // HASIL AKHIR & LAPORAN VERIFIKASI
    // ================================================================
    console.log('\n================================================================');
    console.log('📊 SPRINT 5 INVARIANT TEST RESULTS SUMMARY');
    console.log('================================================================\n');

    const totalTests = reports.length;
    const passedTests = reports.filter((r) => r.passed).length;
    const failedTests = totalTests - passedTests;

    console.log(`Total Skenario: ${totalTests}`);
    console.log(`Lulus (PASS)  : ${passedTests}`);
    console.log(`Gagal (FAIL)  : ${failedTests}`);

    if (failedTests > 0) {
      console.error('\n❌ BEBERAPA INVARIANT GAGAL DALAM PENGUJIAN:');
      reports
        .filter((r) => !r.passed)
        .forEach((r) => console.error(`  - ${r.suite}: ${r.name} -> ${r.message}`));
      process.exit(1);
    } else {
      console.log('\n🎉 SELURUH INVARIANT SPRINT 5 (TC-FIN-02, TC-FIN-03, TC-FIN-04 & REFUND) LULUS 100% (PASS)!\n');
    }
  } catch (error) {
    console.error('❌ Terjadi kesalahan fatal saat eksekusi pengujian:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

runAllTests();
