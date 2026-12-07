<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\Payment;
use App\Models\SalesOrder;
use App\Models\User;
use App\Models\Vehicle;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ShowroomCashierTest extends TestCase
{
    use DatabaseTransactions;

    protected User $adminUser;
    protected User $financeUser;
    protected User $managementUser;
    protected User $salesUser;
    protected Customer $customer;
    protected Vehicle $vehicle;

    protected function setUp(): void
    {
        parent::setUp();

        $this->adminUser = User::where('email', 'admin@automobil.com')->firstOrFail();
        $this->salesUser = User::where('email', 'sales@automobil.com')->firstOrFail();
        $this->financeUser = User::where('email', 'finance@automobil.com')->firstOrFail();
        $this->managementUser = User::where('email', 'management@automobil.com')->firstOrFail();
        $this->customer = Customer::firstOrFail();

        $this->vehicle = Vehicle::where('status', 'AVAILABLE')->first()
            ?? Vehicle::firstOrFail();
        $this->vehicle->update(['status' => 'AVAILABLE']);
    }

    private function createOrder(array $overrides = []): SalesOrder
    {
        return SalesOrder::create(array_merge([
            'order_number' => 'SO-KS-TEST-' . mt_rand(1000, 9999),
            'customer_id' => $this->customer->id,
            'vehicle_id' => $this->vehicle->id,
            'sales_id' => $this->salesUser->id,
            'offline_sales_id' => $this->salesUser->id,
            'channel_source' => 'OFFLINE_WALKIN',
            'vehicle_price' => 300000000,
            'discount_applied' => 0,
            'trade_in_allowance' => 0,
            'booking_fee_credit' => 0,
            'additional_costs' => 0,
            'total_order_price' => 300000000,
            'total_paid_amount' => 0,
            'outstanding_balance' => 300000000,
            'commission_rate' => 1.0,
            'commission_status' => 'PENDING',
            'status' => 'CONFIRMED',
            'order_date' => now(),
        ], $overrides));
    }

    /** [KS-01] Isolasi Metode Transfer Showroom: non-BANK_TRANSFER ditolak 422 */
    public function test_ks01_rejects_non_bank_transfer_methods_for_showroom(): void
    {
        $order = $this->createOrder();

        foreach (['CASH', 'QRIS', 'DEBIT_CARD'] as $method) {
            $res = $this->actingAs($this->financeUser, 'sanctum')
                ->postJson('/api/payments', [
                    'salesOrderId' => $order->id,
                    'transactionCategory' => 'SALES',
                    'amount' => 10000000,
                    'paymentType' => 'DOWN_PAYMENT',
                    'paymentMethod' => $method,
                ]);
            $res->assertStatus(422);
        }

        $this->assertDatabaseCount('payments', Payment::count());
    }

    /** [KS-02] Pencatatan Transfer Valid oleh FINANCE_STAFF */
    public function test_ks02_finance_can_record_valid_bank_transfer_payment(): void
    {
        $order = $this->createOrder();

        $res = $this->actingAs($this->financeUser, 'sanctum')
            ->postJson('/api/payments', [
                'salesOrderId' => $order->id,
                'transactionCategory' => 'SALES',
                'amount' => 10000000,
                'paymentType' => 'DOWN_PAYMENT',
                'paymentMethod' => 'BANK_TRANSFER',
                'referenceProof' => 'TRF-BCA-KS02',
            ]);

        $res->assertStatus(201);
        $res->assertJsonPath('data.status', 'PENDING_VERIFICATION');
        $res->assertJsonPath('data.payment_method', 'BANK_TRANSFER');

        $paymentId = $res->json('data.id');
        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $this->financeUser->id,
            'action' => 'RECORD_PAYMENT',
            'record_id' => $paymentId,
        ]);
    }

    /** [KS-03] Pemblokiran Role SALES pada aksi tulis Kasir Showroom */
    public function test_ks03_sales_role_is_forbidden_from_recording_or_verifying(): void
    {
        $order = $this->createOrder();

        $this->actingAs($this->salesUser, 'sanctum')
            ->postJson('/api/payments', [
                'salesOrderId' => $order->id,
                'transactionCategory' => 'SALES',
                'amount' => 10000000,
                'paymentType' => 'BOOKING_FEE',
                'paymentMethod' => 'BANK_TRANSFER',
            ])->assertStatus(403);

        $payment = Payment::create([
            'payment_number' => 'PAY-KS03-' . mt_rand(1000, 9999),
            'transaction_category' => 'SALES',
            'sales_order_id' => $order->id,
            'amount' => 10000000,
            'payment_type' => 'BOOKING_FEE',
            'payment_method' => 'BANK_TRANSFER',
            'proof_image_path' => 'payment-proofs/dummy.jpg',
            'status' => 'PENDING_VERIFICATION',
            'paid_at' => now(),
        ]);

        $this->actingAs($this->salesUser, 'sanctum')
            ->patchJson("/api/payments/{$payment->id}/verify", [
                'status' => 'VERIFIED',
                'paymentMethod' => 'BANK_TRANSFER',
            ])->assertStatus(403);
    }

    /** [KS-04] Akses Read-Only MANAGEMENT */
    public function test_ks04_management_is_read_only(): void
    {
        $order = $this->createOrder(['status' => 'PAID', 'outstanding_balance' => 0, 'commission_status' => 'ACCRUED']);

        $this->actingAs($this->managementUser, 'sanctum')
            ->getJson('/api/payments/summary')
            ->assertStatus(200);

        $this->actingAs($this->managementUser, 'sanctum')
            ->getJson('/api/sales/orders')
            ->assertStatus(200);

        $this->actingAs($this->managementUser, 'sanctum')
            ->postJson('/api/payments', [
                'salesOrderId' => $order->id,
                'transactionCategory' => 'SALES',
                'amount' => 10000000,
                'paymentType' => 'BOOKING_FEE',
                'paymentMethod' => 'BANK_TRANSFER',
            ])->assertStatus(403);

        $payment = Payment::create([
            'payment_number' => 'PAY-KS04-' . mt_rand(1000, 9999),
            'transaction_category' => 'SALES',
            'sales_order_id' => $order->id,
            'amount' => 10000000,
            'payment_type' => 'BOOKING_FEE',
            'payment_method' => 'BANK_TRANSFER',
            'proof_image_path' => 'payment-proofs/dummy.jpg',
            'status' => 'PENDING_VERIFICATION',
            'paid_at' => now(),
        ]);

        $this->actingAs($this->managementUser, 'sanctum')
            ->patchJson("/api/payments/{$payment->id}/verify", ['status' => 'VERIFIED'])
            ->assertStatus(403);

        $this->actingAs($this->managementUser, 'sanctum')
            ->postJson("/api/payments/commissions/{$order->id}/disburse")
            ->assertStatus(403);
    }

    /** [KS-05] Penguncian Unit RESERVED saat BOOKING_FEE diverifikasi */
    public function test_ks05_verifying_booking_fee_reserves_vehicle_and_logs_history(): void
    {
        $order = $this->createOrder();
        $payment = Payment::create([
            'payment_number' => 'PAY-KS05-' . mt_rand(1000, 9999),
            'transaction_category' => 'SALES',
            'sales_order_id' => $order->id,
            'amount' => 10000000,
            'payment_type' => 'BOOKING_FEE',
            'payment_method' => 'BANK_TRANSFER',
            'proof_image_path' => 'payment-proofs/dummy.jpg',
            'status' => 'PENDING_VERIFICATION',
            'paid_at' => now(),
        ]);

        $res = $this->actingAs($this->financeUser, 'sanctum')
            ->patchJson("/api/payments/{$payment->id}/verify", [
                'status' => 'VERIFIED',
                'paymentMethod' => 'BANK_TRANSFER',
            ]);

        $res->assertStatus(200);
        $this->vehicle->refresh();
        $this->assertEquals('RESERVED', $this->vehicle->status);
        $this->assertDatabaseHas('vehicle_status_histories', [
            'vehicle_id' => $this->vehicle->id,
            'old_status' => 'AVAILABLE',
            'new_status' => 'RESERVED',
        ]);
    }

    /** [KS-06] Pelunasan Unit SOLD & Komisi ACCRUED */
    public function test_ks06_full_settlement_marks_order_paid_vehicle_sold_and_commission_accrued(): void
    {
        $order = $this->createOrder(['total_order_price' => 250000000, 'outstanding_balance' => 250000000]);
        $payment = Payment::create([
            'payment_number' => 'PAY-KS06-' . mt_rand(1000, 9999),
            'transaction_category' => 'SALES',
            'sales_order_id' => $order->id,
            'amount' => 250000000,
            'payment_type' => 'SETTLEMENT',
            'payment_method' => 'BANK_TRANSFER',
            'proof_image_path' => 'payment-proofs/dummy.jpg',
            'status' => 'PENDING_VERIFICATION',
            'paid_at' => now(),
        ]);

        $this->actingAs($this->financeUser, 'sanctum')
            ->patchJson("/api/payments/{$payment->id}/verify", [
                'status' => 'VERIFIED',
                'paymentMethod' => 'BANK_TRANSFER',
            ])->assertStatus(200);

        $order->refresh();
        $this->vehicle->refresh();
        $this->assertEquals('PAID', $order->status);
        $this->assertEquals('ACCRUED', $order->commission_status);
        $this->assertEquals('SOLD', $this->vehicle->status);
    }

    /** [KS-07] Idempotensi Verifikasi */
    public function test_ks07_re_verifying_already_verified_payment_returns_400(): void
    {
        $order = $this->createOrder();
        $payment = Payment::create([
            'payment_number' => 'PAY-KS07-' . mt_rand(1000, 9999),
            'transaction_category' => 'SALES',
            'sales_order_id' => $order->id,
            'amount' => 50000000,
            'payment_type' => 'DOWN_PAYMENT',
            'payment_method' => 'BANK_TRANSFER',
            'proof_image_path' => 'payment-proofs/dummy.jpg',
            'status' => 'VERIFIED',
            'paid_at' => now(),
            'verified_by_id' => $this->financeUser->id,
        ]);

        $this->actingAs($this->financeUser, 'sanctum')
            ->patchJson("/api/payments/{$payment->id}/verify", [
                'status' => 'VERIFIED',
                'paymentMethod' => 'BANK_TRANSFER',
            ])->assertStatus(400);
    }

    /** [KS-10] Refund Langsung oleh Finance (dan MANAGEMENT ditolak 403) */
    public function test_ks10_finance_can_refund_directly_while_management_is_forbidden(): void
    {
        $order = $this->createOrder([
            'total_order_price' => 100000000,
            'total_paid_amount' => 100000000,
            'outstanding_balance' => 0,
            'status' => 'PAID',
        ]);
        $payment = Payment::create([
            'payment_number' => 'PAY-KS10-' . mt_rand(1000, 9999),
            'transaction_category' => 'SALES',
            'sales_order_id' => $order->id,
            'amount' => 100000000,
            'payment_type' => 'SETTLEMENT',
            'payment_method' => 'BANK_TRANSFER',
            'proof_image_path' => 'payment-proofs/dummy.jpg',
            'status' => 'VERIFIED',
            'paid_at' => now(),
            'verified_by_id' => $this->financeUser->id,
        ]);

        $this->actingAs($this->managementUser, 'sanctum')
            ->postJson("/api/payments/{$payment->id}/refund", [
                'refundAmount' => 100000000,
                'reason' => 'Pembatalan oleh customer.',
            ])->assertStatus(403);

        $res = $this->actingAs($this->financeUser, 'sanctum')
            ->postJson("/api/payments/{$payment->id}/refund", [
                'refundAmount' => 100000000,
                'reason' => 'Pembatalan oleh customer karena alasan kredit.',
            ]);

        $res->assertStatus(201);
        $payment->refresh();
        $order->refresh();
        $this->assertEquals('REFUNDED', $payment->status);
        $this->assertEquals(100000000, (float) $order->outstanding_balance);
    }

    /** [KS-11] Upload Foto & Catatan Bukti Mutasi */
    public function test_ks11_upload_proof_image_and_require_proof_before_verify(): void
    {
        Storage::fake('public');
        $order = $this->createOrder();

        // Record without proof image
        $recRes = $this->actingAs($this->financeUser, 'sanctum')
            ->post('/api/payments', [
                'salesOrderId' => $order->id,
                'transactionCategory' => 'SALES',
                'amount' => 20000000,
                'paymentType' => 'DOWN_PAYMENT',
                'paymentMethod' => 'BANK_TRANSFER',
                'referenceProof' => 'TRF-BCA-NOIMG',
            ], ['Accept' => 'application/json']);

        $recRes->assertStatus(201);
        $paymentId = $recRes->json('data.id');

        // Verifikasi VERIFIED tanpa proof_image_path maupun proofImage harus gagal 422
        $this->actingAs($this->financeUser, 'sanctum')
            ->patchJson("/api/payments/{$paymentId}/verify", [
                'status' => 'VERIFIED',
                'paymentMethod' => 'BANK_TRANSFER',
            ])->assertStatus(422);

        // Verifikasi dengan unggah foto bukti transfer
        $file = UploadedFile::fake()->image('mutasi-bca.jpg');
        $verRes = $this->actingAs($this->financeUser, 'sanctum')
            ->post("/api/payments/{$paymentId}/verify", [
                '_method' => 'PATCH',
                'status' => 'VERIFIED',
                'paymentMethod' => 'BANK_TRANSFER',
                'referenceProof' => 'TRF-BCA-WITHIMG',
                'proofImage' => $file,
            ], ['Accept' => 'application/json']);

        $verRes->assertStatus(200);
        $proofPath = $verRes->json('data.proof_image_path');
        $this->assertNotEmpty($proofPath);
        Storage::disk('public')->assertExists($proofPath);
    }

    /** [KS-12] Penolakan Mutasi Transfer (REJECTED) */
    public function test_ks12_rejecting_payment_keeps_balance_and_vehicle_unchanged(): void
    {
        $order = $this->createOrder();
        $payment = Payment::create([
            'payment_number' => 'PAY-KS12-' . mt_rand(1000, 9999),
            'transaction_category' => 'SALES',
            'sales_order_id' => $order->id,
            'amount' => 10000000,
            'payment_type' => 'BOOKING_FEE',
            'payment_method' => 'BANK_TRANSFER',
            'status' => 'PENDING_VERIFICATION',
            'paid_at' => now(),
        ]);

        $this->actingAs($this->financeUser, 'sanctum')
            ->patchJson("/api/payments/{$payment->id}/verify", [
                'status' => 'REJECTED',
                'notes' => 'Mutasi tidak ditemukan di rekening koran BCA.',
            ])->assertStatus(200);

        $payment->refresh();
        $order->refresh();
        $this->vehicle->refresh();

        $this->assertEquals('REJECTED', $payment->status);
        $this->assertEquals(300000000, (float) $order->outstanding_balance);
        $this->assertEquals('AVAILABLE', $this->vehicle->status);
    }

    /** [KS-13] Pencairan Komisi Sales */
    public function test_ks13_commission_disbursement_rules(): void
    {
        $accruedOrder = $this->createOrder([
            'status' => 'PAID',
            'outstanding_balance' => 0,
            'commission_status' => 'ACCRUED',
            'commission_total' => 3000000,
        ]);
        $pendingOrder = $this->createOrder([
            'status' => 'CONFIRMED',
            'commission_status' => 'PENDING',
        ]);

        $this->actingAs($this->managementUser, 'sanctum')
            ->postJson("/api/payments/commissions/{$accruedOrder->id}/disburse")
            ->assertStatus(403);

        $this->actingAs($this->financeUser, 'sanctum')
            ->postJson("/api/payments/commissions/{$pendingOrder->id}/disburse")
            ->assertStatus(400);

        $this->actingAs($this->financeUser, 'sanctum')
            ->postJson("/api/payments/commissions/{$accruedOrder->id}/disburse", [
                'notes' => 'Transfer insentif payroll',
            ])->assertStatus(200);

        $accruedOrder->refresh();
        $this->assertEquals('DISBURSED', $accruedOrder->commission_status);
    }
}
