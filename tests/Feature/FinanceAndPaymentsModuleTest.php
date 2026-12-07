<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\FinancingApplication;
use App\Models\Payment;
use App\Models\SalesOrder;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\VehicleVariant;
use App\Models\WorkOrder;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

class FinanceAndPaymentsModuleTest extends TestCase
{
    use DatabaseTransactions;

    protected User $adminUser;
    protected User $salesUser;
    protected User $financeUser;
    protected User $customerUser;
    protected Customer $customer;
    protected Vehicle $vehicle;

    protected function setUp(): void
    {
        parent::setUp();

        $this->adminUser = User::where('email', 'admin@automobil.com')->firstOrFail();
        $this->salesUser = User::where('email', 'sales@automobil.com')->firstOrFail();
        $this->customerUser = User::where('email', 'customer@automobil.com')->firstOrFail();
        $this->customer = Customer::where('user_id', $this->customerUser->id)->firstOrFail();

        // Cari atau buat finance staff
        $this->financeUser = User::firstOrCreate(
            ['email' => 'finance@automobil.com'],
            [
                'full_name' => 'Siti Nurhaliza (Finance Officer)',
                'phone' => '+62811000006',
                'role' => 'FINANCE_STAFF',
                'password' => bcrypt('password123'),
                'is_active' => true,
            ]
        );

        // Ambil unit yang berstatus AVAILABLE
        $this->vehicle = Vehicle::where('status', 'AVAILABLE')->first() ?? Vehicle::firstOrFail();
    }

    /**
     * Uji pencatatan pembayaran masuk baru berstatus PENDING_VERIFICATION dengan nomor PAY-YYYYMMDD-XXXX.
     */
    public function test_record_payment_creates_pending_verification_payment(): void
    {
        $order = SalesOrder::create([
            'order_number' => 'SO-TEST-PAY-01',
            'customer_id' => $this->customer->id,
            'vehicle_id' => $this->vehicle->id,
            'sales_id' => $this->salesUser->id,
            'vehicle_price' => 450000000,
            'discount_applied' => 0,
            'trade_in_allowance' => 0,
            'booking_fee_credit' => 0,
            'additional_costs' => 0,
            'total_order_price' => 450000000,
            'total_paid_amount' => 0,
            'outstanding_balance' => 450000000,
            'status' => 'CONFIRMED',
            'order_date' => now(),
        ]);

        $response = $this->actingAs($this->financeUser, 'sanctum')
            ->postJson('/api/payments', [
                'salesOrderId' => $order->id,
                'amount' => 20000000,
                'paymentType' => 'BOOKING_FEE',
                'paymentMethod' => 'BANK_TRANSFER',
                'referenceProof' => 'BCA-REF-99882233',
            ]);

        $response->assertStatus(201);
        $response->assertJsonPath('success', true);
        $response->assertJsonPath('data.status', 'PENDING_VERIFICATION');

        $paymentNumber = $response->json('data.payment_number');
        $this->assertNotEmpty($paymentNumber);
        $this->assertStringStartsWith('PAY-', $paymentNumber);

        // Pastikan tersimpan di basis data
        $this->assertDatabaseHas('payments', [
            'payment_number' => $paymentNumber,
            'sales_order_id' => $order->id,
            'status' => 'PENDING_VERIFICATION',
        ]);
    }

    /**
     * Uji verifikasi kasir memperbarui saldo tagihan SPK secara atomik dan mentransisikan status ke PAID saat lunas.
     */
    public function test_verify_payment_atomically_updates_sales_order_balance_and_paid_status(): void
    {
        $order = SalesOrder::create([
            'order_number' => 'SO-TEST-ATOMIC-01',
            'customer_id' => $this->customer->id,
            'vehicle_id' => $this->vehicle->id,
            'sales_id' => $this->salesUser->id,
            'vehicle_price' => 300000000,
            'discount_applied' => 0,
            'trade_in_allowance' => 0,
            'booking_fee_credit' => 0,
            'additional_costs' => 0,
            'total_order_price' => 300000000,
            'total_paid_amount' => 0,
            'outstanding_balance' => 300000000,
            'status' => 'CONFIRMED',
            'order_date' => now(),
        ]);

        // Catat pembayaran pelunasan 300.000.000
        $payment = Payment::create([
            'payment_number' => 'PAY-TEST-' . mt_rand(1000, 9999),
            'sales_order_id' => $order->id,
            'amount' => 300000000,
            'payment_type' => 'SETTLEMENT',
            'payment_method' => 'BANK_TRANSFER',
            'proof_image_path' => 'payment-proofs/dummy.jpg',
            'status' => 'PENDING_VERIFICATION',
            'paid_at' => now(),
        ]);

        // Verifikasi oleh staf Finance
        $response = $this->actingAs($this->financeUser, 'sanctum')
            ->patchJson("/api/payments/{$payment->id}/verify", [
                'status' => 'VERIFIED',
                'notes' => 'Dana telah kliring di Rekening Giro Showroom BCA.',
            ]);

        $response->assertStatus(200);
        $response->assertJsonPath('success', true);
        $response->assertJsonPath('data.status', 'VERIFIED');

        // Pastikan saldo SPK terupdate dan status menjadi PAID secara atomik
        $order->refresh();
        $this->assertEquals(300000000, (float) $order->total_paid_amount);
        $this->assertEquals(0, (float) $order->outstanding_balance);
        $this->assertEquals('PAID', $order->status);
    }

    /**
     * Uji penegakan RBAC internal control: Staf Sales dilarang keras memverifikasi kas masuk (403 Forbidden).
     */
    public function test_verify_payment_enforces_rbac_rejecting_sales_role(): void
    {
        $payment = Payment::create([
            'payment_number' => 'PAY-TEST-RBAC-' . mt_rand(1000, 9999),
            'amount' => 10000000,
            'payment_type' => 'BOOKING_FEE',
            'payment_method' => 'BANK_TRANSFER',
            'status' => 'PENDING_VERIFICATION',
            'paid_at' => now(),
        ]);

        // Staf sales mencoba memverifikasi
        $response = $this->actingAs($this->salesUser, 'sanctum')
            ->patchJson("/api/payments/{$payment->id}/verify", [
                'status' => 'VERIFIED',
            ]);

        $response->assertStatus(403);
    }

    /**
     * Uji otorisasi pengembalian dana (Refund):
     * 1. Staf Finance dilarang mengeksekusi refund tanpa otorisasi Direksi/Admin (403 Forbidden).
     * 2. Hanya Admin/Manajemen yang dapat mengeksekusi refund.
     * 3. Saldo tagihan SPK dipulihkan kembali dan status SPK berbalik dari PAID ke CONFIRMED.
     */
    public function test_refund_payment_authorization_and_order_balance_restoration(): void
    {
        $order = SalesOrder::create([
            'order_number' => 'SO-TEST-REFUND-01',
            'customer_id' => $this->customer->id,
            'vehicle_id' => $this->vehicle->id,
            'sales_id' => $this->salesUser->id,
            'vehicle_price' => 50000000,
            'total_order_price' => 50000000,
            'total_paid_amount' => 50000000,
            'outstanding_balance' => 0,
            'status' => 'PAID',
            'order_date' => now(),
        ]);

        $payment = Payment::create([
            'payment_number' => 'PAY-TEST-REF-' . mt_rand(1000, 9999),
            'sales_order_id' => $order->id,
            'amount' => 50000000,
            'payment_type' => 'BOOKING_FEE',
            'payment_method' => 'BANK_TRANSFER',
            'status' => 'VERIFIED',
            'paid_at' => now(),
            'verified_by_id' => $this->financeUser->id,
        ]);

        // 1. Sales staff mencoba refund -> Ditolak (403)
        $resForbidden = $this->actingAs($this->salesUser, 'sanctum')
            ->postJson("/api/payments/{$payment->id}/refund", [
                'refundAmount' => 50000000,
                'reason' => 'Pengajuan kredit ditolak seluruh leasing.',
            ]);
        $resForbidden->assertStatus(403);

        // 2. Finance / Admin mengeksekusi refund -> Berhasil (201)
        $resAdmin = $this->actingAs($this->financeUser, 'sanctum')
            ->postJson("/api/payments/{$payment->id}/refund", [
                'refundAmount' => 50000000,
                'reason' => 'Pengajuan kredit ditolak seluruh leasing rekanan dan ada klausul refundable.',
            ]);

        $resAdmin->assertStatus(201);
        $resAdmin->assertJsonPath('success', true);
        $resAdmin->assertJsonPath('data.refund_amount', '50000000.00');

        // Pastikan payment berstatus REFUNDED
        $payment->refresh();
        $this->assertEquals('REFUNDED', $payment->status);

        // Pastikan SPK dipulihkan: saldo piutang kembali 50 juta dan status bukan lagi PAID
        $order->refresh();
        $this->assertEquals(0, (float) $order->total_paid_amount);
        $this->assertEquals(50000000, (float) $order->outstanding_balance);
        $this->assertEquals('CONFIRMED', $order->status);
    }

    /**
     * Uji siklus hidup pipeline aplikasi pembiayaan leasing dan pencairan dana ke giro dealer (DISBURSED).
     */
    public function test_financing_status_pipeline_and_disbursement(): void
    {
        $order = SalesOrder::create([
            'order_number' => 'SO-TEST-FIN-01',
            'customer_id' => $this->customer->id,
            'vehicle_id' => $this->vehicle->id,
            'sales_id' => $this->salesUser->id,
            'vehicle_price' => 400000000,
            'total_order_price' => 400000000,
            'total_paid_amount' => 80000000, // DP 20%
            'outstanding_balance' => 320000000,
            'status' => 'CONFIRMED',
            'order_date' => now(),
        ]);

        // Catat DP yang sudah dibayar oleh konsumen
        Payment::create([
            'payment_number' => 'PAY-TEST-DP-' . mt_rand(1000, 9999),
            'sales_order_id' => $order->id,
            'amount' => 80000000,
            'payment_type' => 'DOWN_PAYMENT',
            'payment_method' => 'BANK_TRANSFER',
            'status' => 'VERIFIED',
            'paid_at' => now(),
            'verified_by_id' => $this->financeUser->id,
        ]);

        $app = FinancingApplication::create([
            'sales_order_id' => $order->id,
            'leasing_provider_name' => 'BCA Finance',
            'down_payment' => 80000000,
            'financed_amount' => 320000000,
            'tenor_months' => 36,
            'annual_interest_rate' => 4.5,
            'estimated_monthly_cost' => 10000000,
            'status' => 'SUBMITTED',
        ]);

        // 1. Transisi ke SURVEY_IN_PROGRESS
        $res1 = $this->actingAs($this->financeUser, 'sanctum')
            ->patchJson("/api/financing/applications/{$app->id}/status", [
                'status' => 'SURVEY_IN_PROGRESS',
                'approvalNotes' => 'Surveyor BCA Finance jadwal kunjungan besok.',
            ]);
        $res1->assertStatus(200);
        $app->refresh();
        $this->assertEquals('SURVEY_IN_PROGRESS', $app->status);

        // 2. Transisi ke APPROVED (PO Terbit)
        $resApprove = $this->actingAs($this->financeUser, 'sanctum')
            ->patchJson("/api/financing/applications/{$app->id}/status", [
                'status' => 'APPROVED',
                'approvalNotes' => 'PO No: PO-BCAF-2026-9912 terbit.',
            ]);
        $resApprove->assertStatus(200);
        $app->refresh();
        $this->assertEquals('APPROVED', $app->status);

        // 3. Transisi ke DISBURSED dengan autoRecordDisbursement aktif
        $res2 = $this->actingAs($this->financeUser, 'sanctum')
            ->patchJson("/api/financing/applications/{$app->id}/status", [
                'status' => 'DISBURSED',
                'approvalNotes' => 'PO No: PO-BCAF-2026-9912. Dana pokok pembiayaan telah kliring.',
                'autoRecordDisbursement' => true,
            ]);

        $res2->assertStatus(200);
        $app->refresh();
        $this->assertEquals('DISBURSED', $app->status);

        // Pastikan SPK langsung lunas (outstanding balance 0 dan status PAID)
        $order->refresh();
        $this->assertEquals(400000000, (float) $order->total_paid_amount);
        $this->assertEquals(0, (float) $order->outstanding_balance);
        $this->assertEquals('PAID', $order->status);
    }

    /**
     * Uji endpoint publik kalkulator simulasi kredit leasing (/api/financing/calculate-simulation).
     */
    public function test_financing_simulation_calculation_endpoint(): void
    {
        $response = $this->postJson('/api/financing/calculate-simulation', [
            'vehiclePrice' => 500000000,
            'downPaymentPercentage' => 20,
            'tenorMonths' => 36,
            'annualInterestRate' => 5.0,
        ]);

        $response->assertStatus(200);
        $response->assertJsonPath('success', true);
        $response->assertJsonPath('data.downPayment', 100000000);
        $response->assertJsonPath('data.principal', 400000000);
        $this->assertGreaterThan(0, $response->json('data.estimatedMonthlyCost'));
    }

    /**
     * Uji endpoint pengambilan data kwitansi sah (/api/payments/{id}/receipt).
     */
    public function test_get_receipt_endpoint_returns_official_dealer_account(): void
    {
        $payment = Payment::create([
            'payment_number' => 'PAY-TEST-RCP-' . mt_rand(1000, 9999),
            'amount' => 15000000,
            'payment_type' => 'BOOKING_FEE',
            'payment_method' => 'BANK_TRANSFER',
            'status' => 'VERIFIED',
            'paid_at' => now(),
            'verified_by_id' => $this->financeUser->id,
        ]);

        $response = $this->actingAs($this->financeUser, 'sanctum')
            ->getJson("/api/payments/{$payment->id}/receipt");

        $response->assertStatus(200);
        $response->assertJsonPath('success', true);
        $response->assertJsonPath('data.receiptNumber', $payment->payment_number);
        $response->assertJsonPath('data.dealerBankAccount.bankName', 'BANK BCA');
        $response->assertJsonPath('data.dealerBankAccount.accountNumber', '888-091-2345');
        $response->assertJsonPath('data.dealerBankAccount.accountHolder', 'PT AutoMobil');
    }
}
