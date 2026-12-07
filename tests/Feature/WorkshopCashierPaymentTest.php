<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\Mechanic;
use App\Models\Payment;
use App\Models\SparePart;
use App\Models\SparePartCategory;
use App\Models\SparePartSale;
use App\Models\User;
use App\Models\WorkOrder;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

class WorkshopCashierPaymentTest extends TestCase
{
    use DatabaseTransactions;

    protected User $adminUser;
    protected User $financeUser;
    protected User $managementUser;
    protected User $workshopUser;
    protected User $sparePartUser;
    protected Customer $customer;
    protected Mechanic $mechanic;
    protected SparePart $sparePart;

    protected function setUp(): void
    {
        parent::setUp();

        $this->adminUser = User::where('email', 'admin@automobil.com')->firstOrFail();
        $this->financeUser = User::where('role', 'FINANCE_STAFF')->firstOrFail();
        $this->managementUser = User::where('role', 'MANAGEMENT')->firstOrFail();
        $this->workshopUser = User::where('role', 'WORKSHOP_STAFF')->firstOrFail();
        $this->sparePartUser = User::where('role', 'SPARE_PART_STAFF')->firstOrFail();
        $this->customer = Customer::firstOrFail();

        $this->mechanic = Mechanic::first() ?? Mechanic::create([
            'code' => 'MCH-TEST-01',
            'name' => 'Mekanik Uji',
            'phone' => '081234560000',
            'specialization' => 'Servis Umum',
            'status' => 'AVAILABLE',
        ]);

        $category = SparePartCategory::first() ?? SparePartCategory::create([
            'name' => 'Kategori Test',
            'description' => 'Testing',
        ]);

        $this->sparePart = SparePart::create([
            'part_number' => 'PART-TEST-' . mt_rand(1000, 9999),
            'name' => 'Busi Iridium Test',
            'category_id' => $category->id,
            'stock_quantity' => 10,
            'min_stock_threshold' => 2,
            'unit_price' => 100000,
            'unit_of_measure' => 'PCS',
        ]);
    }

    protected function createPendingWorkshopPayment(float $amount = 350000): array
    {
        $wo = WorkOrder::create([
            'order_number' => 'WO-TEST-' . mt_rand(1000, 9999),
            'queue_number' => 'T-01',
            'service_type' => 'GENERAL_SERVICE_EXTERNAL',
            'customer_id' => $this->customer->id,
            'external_vehicle_name' => 'Honda Civic 2022',
            'external_license_plate' => 'B 9999 TST',
            'assigned_mechanic_id' => $this->workshopUser->id,
            'mechanic_id' => $this->mechanic->id,
            'current_mileage' => 15000,
            'customer_complaint' => 'Tune up berkala',
            'labor_cost' => $amount,
            'parts_cost' => 0,
            'total_cost' => $amount,
            'invoice_number' => 'INV-TEST-' . mt_rand(1000, 9999),
            'payment_status' => 'UNPAID',
            'status' => 'IN_PROGRESS',
            'scheduled_date' => now(),
        ]);

        $payment = Payment::create([
            'payment_number' => 'PAY-WO-TEST-' . mt_rand(1000, 9999),
            'transaction_category' => 'WORKSHOP',
            'work_order_id' => $wo->id,
            'amount' => $amount,
            'payment_type' => 'SERVICE_FEE',
            'payment_method' => 'CASH',
            'status' => 'PENDING_VERIFICATION',
            'paid_at' => now(),
        ]);

        return [$wo, $payment];
    }

    /**
     * [REQ-02] WORKSHOP_STAFF dan SPARE_PART_STAFF ditolak 403 saat verifikasi atau direct-sale.
     */
    public function test_workshop_and_sparepart_staff_cannot_mutate_cashier_endpoints(): void
    {
        [, $payment] = $this->createPendingWorkshopPayment();

        $this->actingAs($this->workshopUser, 'sanctum')
            ->patchJson("/api/payments/{$payment->id}/verify", [
                'status' => 'VERIFIED',
                'paymentMethod' => 'CASH',
                'cashReceived' => 350000,
            ])
            ->assertStatus(403);

        $this->actingAs($this->sparePartUser, 'sanctum')
            ->postJson('/api/spare-parts/direct-sale', [
                'paymentMethod' => 'CASH',
                'paidAmount' => 100000,
                'items' => [['sparePartId' => $this->sparePart->id, 'quantity' => 1]],
            ])
            ->assertStatus(403);
    }

    /**
     * [REQ-03] MANAGEMENT bersifat read-only: ditolak 403 pada verify, direct-sale, dan refund.
     */
    public function test_management_is_read_only_on_cashier_mutations(): void
    {
        [, $payment] = $this->createPendingWorkshopPayment();

        $this->actingAs($this->managementUser, 'sanctum')
            ->patchJson("/api/payments/{$payment->id}/verify", [
                'status' => 'VERIFIED',
                'paymentMethod' => 'CASH',
                'cashReceived' => 350000,
            ])
            ->assertStatus(403);

        $this->actingAs($this->managementUser, 'sanctum')
            ->postJson('/api/spare-parts/direct-sale', [
                'paymentMethod' => 'CASH',
                'paidAmount' => 100000,
                'items' => [['sparePartId' => $this->sparePart->id, 'quantity' => 1]],
            ])
            ->assertStatus(403);

        $this->actingAs($this->managementUser, 'sanctum')
            ->postJson("/api/payments/{$payment->id}/refund", [
                'refundAmount' => 100000,
                'reason' => 'Testing read only management',
            ])
            ->assertStatus(403);
    }

    /**
     * [REQ-04] Scoped Finance Logs: WORKSHOP_STAFF hanya melihat WORKSHOP, SPARE_PART_STAFF hanya melihat SPARE_PARTS.
     */
    public function test_cashier_logs_and_receipt_are_role_scoped(): void
    {
        [, $woPayment] = $this->createPendingWorkshopPayment();
        $woPayment->update(['status' => 'VERIFIED', 'verified_by_id' => $this->financeUser->id]);

        $sale = SparePartSale::create([
            'receipt_number' => 'NT-SCOPE-' . mt_rand(1000, 9999),
            'buyer_name' => 'Pelanggan Scope',
            'cashier_id' => $this->financeUser->id,
            'total_amount' => 100000,
            'payment_status' => 'PAID',
        ]);
        $spPayment = Payment::create([
            'payment_number' => 'PAY-SP-SCOPE-' . mt_rand(1000, 9999),
            'transaction_category' => 'SPARE_PARTS',
            'spare_part_sale_id' => $sale->id,
            'amount' => 100000,
            'payment_type' => 'SPARE_PART_SALE',
            'payment_method' => 'CASH',
            'status' => 'VERIFIED',
            'paid_at' => now(),
            'verified_by_id' => $this->financeUser->id,
        ]);

        // WORKSHOP_STAFF meminta category=SPARE_PARTS tetap dipaksa ke WORKSHOP
        $wsRes = $this->actingAs($this->workshopUser, 'sanctum')
            ->getJson('/api/payments?category=SPARE_PARTS&status=VERIFIED');
        $wsRes->assertStatus(200);
        $wsCategories = collect($wsRes->json('data.items'))->pluck('transaction_category')->unique()->all();
        $this->assertEquals(['WORKSHOP'], $wsCategories);

        // SPARE_PART_STAFF meminta category=WORKSHOP tetap dipaksa ke SPARE_PARTS
        $spRes = $this->actingAs($this->sparePartUser, 'sanctum')
            ->getJson('/api/payments?category=WORKSHOP&status=VERIFIED');
        $spRes->assertStatus(200);
        $spCategories = collect($spRes->json('data.items'))->pluck('transaction_category')->unique()->all();
        $this->assertEquals(['SPARE_PARTS'], $spCategories);

        // Lintas divisi pada receipt ditolak 403
        $this->actingAs($this->workshopUser, 'sanctum')
            ->getJson("/api/payments/{$spPayment->id}/receipt")
            ->assertStatus(403);

        $this->actingAs($this->sparePartUser, 'sanctum')
            ->getJson("/api/payments/{$woPayment->id}/receipt")
            ->assertStatus(403);
    }

    /**
     * [REQ-05] & [REQ-08] Verifikasi CASH/QRIS/BANK_TRANSFER dan penolakan (REJECTED) tagihan servis.
     */
    public function test_verify_and_reject_workshop_payment(): void
    {
        [$wo1, $p1] = $this->createPendingWorkshopPayment(350000);

        // QRIS tanpa referenceProof >= 4 karakter harus 422
        $this->actingAs($this->financeUser, 'sanctum')
            ->patchJson("/api/payments/{$p1->id}/verify", [
                'status' => 'VERIFIED',
                'paymentMethod' => 'QRIS',
                'cashReceived' => 350000,
                'referenceProof' => '12',
            ])
            ->assertStatus(422);

        // Verifikasi CASH dengan kembalian
        $this->actingAs($this->financeUser, 'sanctum')
            ->patchJson("/api/payments/{$p1->id}/verify", [
                'status' => 'VERIFIED',
                'paymentMethod' => 'CASH',
                'cashReceived' => 400000,
            ])
            ->assertStatus(200)
            ->assertJsonPath('data.status', 'VERIFIED')
            ->assertJsonPath('data.change_amount', '50000.00');

        $wo1->refresh();
        $this->assertEquals('PAID', $wo1->payment_status);

        // Penolakan (REJECTED)
        [$wo2, $p2] = $this->createPendingWorkshopPayment(250000);
        $this->actingAs($this->financeUser, 'sanctum')
            ->patchJson("/api/payments/{$p2->id}/verify", [
                'status' => 'REJECTED',
                'notes' => 'Nominal pada nota fisik tidak cocok.',
            ])
            ->assertStatus(200)
            ->assertJsonPath('data.status', 'REJECTED');

        $wo2->refresh();
        $this->assertEquals('UNPAID', $wo2->payment_status);
    }

    /**
     * [REQ-09] Pengurangan stok atomik & konflik stok OTC (409).
     */
    public function test_otc_direct_sale_atomic_stock_and_conflict(): void
    {
        // Stok tersedia 10, minta 12 -> 409 Conflict
        $this->actingAs($this->financeUser, 'sanctum')
            ->postJson('/api/spare-parts/direct-sale', [
                'buyerName' => 'Pembeli Uji',
                'paymentMethod' => 'CASH',
                'paidAmount' => 1200000,
                'items' => [['sparePartId' => $this->sparePart->id, 'quantity' => 12]],
            ])
            ->assertStatus(409);

        $this->sparePart->refresh();
        $this->assertEquals(10, $this->sparePart->stock_quantity);

        // Stok tersedia 10, beli 3 via BANK_TRANSFER -> 201 Created, stok jadi 7
        $this->actingAs($this->financeUser, 'sanctum')
            ->postJson('/api/spare-parts/direct-sale', [
                'buyerName' => 'Pembeli Uji',
                'buyerPhone' => '081234567890',
                'paymentMethod' => 'BANK_TRANSFER',
                'paidAmount' => 300000,
                'referenceProof' => 'BCA-OTC-9911',
                'items' => [['sparePartId' => $this->sparePart->id, 'quantity' => 3]],
            ])
            ->assertStatus(201);

        $this->sparePart->refresh();
        $this->assertEquals(7, $this->sparePart->stock_quantity);
    }

    /**
     * [REQ-10] Refund pembayaran WORKSHOP mengubah WorkOrder.payment_status menjadi UNPAID.
     */
    public function test_refund_workshop_payment_reverts_work_order_payment_status(): void
    {
        [$wo, $payment] = $this->createPendingWorkshopPayment(350000);
        $this->actingAs($this->financeUser, 'sanctum')
            ->patchJson("/api/payments/{$payment->id}/verify", [
                'status' => 'VERIFIED',
                'paymentMethod' => 'CASH',
                'cashReceived' => 350000,
            ])
            ->assertStatus(200);

        $this->actingAs($this->financeUser, 'sanctum')
            ->postJson("/api/payments/{$payment->id}/refund", [
                'refundAmount' => 350000,
                'reason' => 'Pembatalan servis oleh pelanggan.',
            ])
            ->assertStatus(201);

        $payment->refresh();
        $wo->refresh();
        $this->assertEquals('REFUNDED', $payment->status);
        $this->assertEquals('UNPAID', $wo->payment_status);
    }
}
