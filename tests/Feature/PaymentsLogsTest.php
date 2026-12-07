<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\Payment;
use App\Models\SalesOrder;
use App\Models\SparePart;
use App\Models\SparePartCategory;
use App\Models\SparePartSale;
use App\Models\TradeInRecord;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\WorkOrder;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

class PaymentsLogsTest extends TestCase
{
    use DatabaseTransactions;

    private User $adminUser;
    private User $managementUser;
    private User $financeUser;
    private User $workshopUser;
    private User $sparePartUser;
    private User $salesUser;
    private Customer $customer;
    private Vehicle $vehicle;

    protected function setUp(): void
    {
        parent::setUp();

        $this->adminUser = User::where('email', 'admin@automobil.com')->firstOrFail();
        $this->managementUser = User::where('email', 'management@automobil.com')->firstOrFail();
        $this->financeUser = User::where('email', 'finance@automobil.com')->firstOrFail();
        $this->workshopUser = User::where('email', 'workshop@automobil.com')->firstOrFail();
        $this->sparePartUser = User::where('email', 'sparepart@automobil.com')->firstOrFail();
        $this->salesUser = User::where('email', 'sales@automobil.com')->firstOrFail();
        $this->customer = Customer::firstOrFail();
        $this->vehicle = Vehicle::firstOrFail();
    }

    private function createSalesPayment(array $overrides = [], bool $withTradeIn = false): Payment
    {
        $order = SalesOrder::create([
            'order_number' => 'SO-LOG-TEST-' . mt_rand(1000, 9999),
            'customer_id' => $this->customer->id,
            'vehicle_id' => $this->vehicle->id,
            'sales_id' => $this->salesUser->id,
            'channel_source' => 'OFFLINE_WALKIN',
            'vehicle_price' => 300000000,
            'discount_applied' => 0,
            'trade_in_allowance' => $withTradeIn ? 100000000 : 0,
            'booking_fee_credit' => 0,
            'additional_costs' => 0,
            'total_order_price' => $withTradeIn ? 200000000 : 300000000,
            'total_paid_amount' => 0,
            'outstanding_balance' => $withTradeIn ? 200000000 : 300000000,
            'status' => 'CONFIRMED',
            'order_date' => now(),
        ]);

        if ($withTradeIn) {
            TradeInRecord::create([
                'sales_order_id' => $order->id,
                'vehicle_brand' => 'Honda',
                'vehicle_model' => 'Brio RS',
                'manufacture_year' => 2021,
                'odometer_reading' => 32000,
                'license_plate' => 'B 1234 TI',
                'vin' => 'MHRDD1850LP' . mt_rand(100000, 999999),
                'engine_number' => 'L12B' . mt_rand(100000, 999999),
                'color' => 'White',
                'overall_condition' => 'GOOD',
                'appraised_value' => 100000000,
                'status' => 'ACCEPTED',
            ]);
        }

        return Payment::create(array_merge([
            'payment_number' => 'PAY-TEST-' . mt_rand(100000, 999999),
            'transaction_category' => 'SALES',
            'sales_order_id' => $order->id,
            'amount' => 50000000,
            'payment_type' => 'DOWN_PAYMENT',
            'payment_method' => 'BANK_TRANSFER',
            'reference_proof' => 'TRF-TEST',
            'status' => 'VERIFIED',
            'is_active' => true,
            'paid_at' => now(),
            'verified_by_id' => $this->financeUser->id,
        ], $overrides));
    }

    private function createWorkshopPayment(array $overrides = []): Payment
    {
        $wo = WorkOrder::create([
            'order_number' => 'WO-LOG-TEST-' . mt_rand(1000, 9999),
            'queue_number' => 'Q-' . mt_rand(10, 99),
            'service_type' => 'GENERAL_SERVICE_EXTERNAL',
            'customer_id' => $this->customer->id,
            'external_vehicle_name' => 'Toyota Avanza',
            'external_license_plate' => 'B 9999 WS',
            'assigned_mechanic_id' => $this->workshopUser->id,
            'current_mileage' => 25000,
            'customer_complaint' => 'Servis berkala test.',
            'labor_cost' => 300000,
            'parts_cost' => 0,
            'total_cost' => 300000,
            'invoice_number' => 'INV-TEST-' . mt_rand(1000, 9999),
            'payment_status' => 'PAID',
            'status' => 'COMPLETED',
            'scheduled_date' => now(),
        ]);

        return Payment::create(array_merge([
            'payment_number' => 'PAY-WS-' . mt_rand(100000, 999999),
            'transaction_category' => 'WORKSHOP',
            'work_order_id' => $wo->id,
            'amount' => 300000,
            'payment_type' => 'SERVICE_FEE',
            'payment_method' => 'QRIS',
            'reference_proof' => 'QRIS-TEST',
            'status' => 'VERIFIED',
            'is_active' => true,
            'paid_at' => now(),
            'verified_by_id' => $this->financeUser->id,
        ], $overrides));
    }

    private function createSparePartPayment(array $overrides = []): Payment
    {
        $sale = SparePartSale::create([
            'receipt_number' => 'NT-TEST-' . mt_rand(1000, 9999),
            'buyer_name' => 'Pembeli Test',
            'cashier_id' => $this->sparePartUser->id,
            'total_amount' => 150000,
            'payment_status' => 'PAID',
        ]);

        return Payment::create(array_merge([
            'payment_number' => 'PAY-SP-' . mt_rand(100000, 999999),
            'transaction_category' => 'SPARE_PARTS',
            'spare_part_sale_id' => $sale->id,
            'amount' => 150000,
            'payment_type' => 'SPARE_PART_SALE',
            'payment_method' => 'CASH',
            'reference_proof' => 'CASH-TEST',
            'status' => 'VERIFIED',
            'is_active' => true,
            'paid_at' => now(),
            'verified_by_id' => $this->financeUser->id,
        ], $overrides));
    }

    /** [AC-02] Scoping Kasir Showroom (FINANCE_STAFF) */
    public function test_ac02_finance_staff_is_scoped_to_sales_only(): void
    {
        $this->createSalesPayment();
        $this->createWorkshopPayment();
        $this->createSparePartPayment();

        $res = $this->actingAs($this->financeUser, 'sanctum')
            ->getJson('/api/payments?category=WORKSHOP&page=1&perPage=15')
            ->assertStatus(200);

        $categories = collect($res->json('data.items'))->pluck('transaction_category')->unique()->values()->all();
        $this->assertEquals(['SALES'], $categories);

        $csvRes = $this->actingAs($this->financeUser, 'sanctum')
            ->get('/api/payments/export?category=WORKSHOP')
            ->assertStatus(200);

        $this->assertStringContainsString('log-transaksi-showroom-', (string) $csvRes->headers->get('Content-Disposition'));
    }

    /** [AC-03] Scoping Workshop & Sparepart */
    public function test_ac03_workshop_and_sparepart_staff_are_scoped_to_own_division(): void
    {
        $this->createSalesPayment();
        $this->createWorkshopPayment();
        $this->createSparePartPayment();

        $wsRes = $this->actingAs($this->workshopUser, 'sanctum')
            ->getJson('/api/payments?category=SALES&page=1&perPage=15')
            ->assertStatus(200);
        $this->assertEquals(['WORKSHOP'], collect($wsRes->json('data.items'))->pluck('transaction_category')->unique()->values()->all());

        $spRes = $this->actingAs($this->sparePartUser, 'sanctum')
            ->getJson('/api/payments?category=SALES&page=1&perPage=15')
            ->assertStatus(200);
        $this->assertEquals(['SPARE_PARTS'], collect($spRes->json('data.items'))->pluck('transaction_category')->unique()->values()->all());
    }

    /** [AC-04] Akses Penuh Management & Admin */
    public function test_ac04_management_and_admin_can_view_all_categories(): void
    {
        $this->createSalesPayment();
        $this->createWorkshopPayment();
        $this->createSparePartPayment();

        $res = $this->actingAs($this->managementUser, 'sanctum')
            ->getJson('/api/payments?page=1&perPage=50')
            ->assertStatus(200);

        $categories = collect($res->json('data.items'))->pluck('transaction_category')->unique()->values()->all();
        $this->assertContains('SALES', $categories);
        $this->assertContains('WORKSHOP', $categories);
        $this->assertContains('SPARE_PARTS', $categories);
    }

    /** [AC-05] Export CSV Terfilter Trade-In */
    public function test_ac05_export_csv_filters_trade_in_and_date_range(): void
    {
        $reg = $this->createSalesPayment(['payment_number' => 'PAY-REG-ONLY-01'], false);
        $ti = $this->createSalesPayment(['payment_number' => 'PAY-TI-ONLY-02'], true);

        $today = now()->format('Y-m-d');
        $res = $this->actingAs($this->adminUser, 'sanctum')
            ->get("/api/payments/export?category=SALES&showroomSubType=TRADE_IN&startDate={$today}&endDate={$today}")
            ->assertStatus(200);

        $content = $res->streamedContent();
        $this->assertStringContainsString($ti->payment_number, $content);
        $this->assertStringNotContainsString($reg->payment_number, $content);
    }

    /** [AC-06] Kompatibilitas Paginasi Opsional */
    public function test_ac06_optional_pagination_preserves_legacy_response_without_page_param(): void
    {
        $this->createSalesPayment();

        $legacyRes = $this->actingAs($this->adminUser, 'sanctum')
            ->getJson('/api/payments')
            ->assertStatus(200)
            ->assertJsonStructure(['data' => ['items', 'total']]);
        $this->assertArrayNotHasKey('meta', $legacyRes->json('data'));

        $pagedRes = $this->actingAs($this->adminUser, 'sanctum')
            ->getJson('/api/payments?page=1&perPage=15')
            ->assertStatus(200)
            ->assertJsonStructure([
                'data' => [
                    'items',
                    'summary' => ['totalCount', 'verifiedAmount', 'refundedAmount', 'netAmount'],
                    'meta' => ['currentPage', 'lastPage', 'perPage', 'total'],
                ],
            ]);
        $this->assertEquals(1, $pagedRes->json('data.meta.currentPage'));
    }

    /** [AC-09] Immutable Archive & 3-Mode Export */
    public function test_ac09_refund_marks_payment_inactive_and_archive_filter_works(): void
    {
        $payment = $this->createSalesPayment(['payment_number' => 'PAY-REF-TEST-01', 'amount' => 10000000]);

        $this->actingAs($this->financeUser, 'sanctum')
            ->postJson("/api/payments/{$payment->id}/refund", [
                'refundAmount' => 10000000,
                'reason' => 'Pembatalan oleh pelanggan karena perubahan unit.',
            ])
            ->assertStatus(201);

        $payment->refresh();
        $this->assertFalse($payment->is_active);
        $this->assertEquals('REFUNDED', $payment->status);

        $activeRes = $this->actingAs($this->financeUser, 'sanctum')
            ->getJson('/api/payments?archiveStatus=ACTIVE&page=1&perPage=50')
            ->assertStatus(200);
        $this->assertFalse(collect($activeRes->json('data.items'))->contains('id', $payment->id));

        $inactiveRes = $this->actingAs($this->financeUser, 'sanctum')
            ->getJson('/api/payments?archiveStatus=INACTIVE&page=1&perPage=50')
            ->assertStatus(200);
        $this->assertTrue(collect($inactiveRes->json('data.items'))->contains('id', $payment->id));

        $allCsv = $this->actingAs($this->financeUser, 'sanctum')
            ->get('/api/payments/export?archiveStatus=ALL')
            ->assertStatus(200)
            ->streamedContent();
        $this->assertStringContainsString('PAY-REF-TEST-01', $allCsv);
    }

    /** [AC-11] Scoping Receipt lintas divisi ditolak 403 */
    public function test_ac11_cross_division_receipt_access_is_forbidden(): void
    {
        $salesPay = $this->createSalesPayment();
        $wsPay = $this->createWorkshopPayment();
        $spPay = $this->createSparePartPayment();

        $this->actingAs($this->financeUser, 'sanctum')
            ->getJson("/api/payments/{$wsPay->id}/receipt")
            ->assertStatus(403);

        $this->actingAs($this->workshopUser, 'sanctum')
            ->getJson("/api/payments/{$salesPay->id}/receipt")
            ->assertStatus(403);

        $this->actingAs($this->sparePartUser, 'sanctum')
            ->getJson("/api/payments/{$wsPay->id}/receipt")
            ->assertStatus(403);

        $this->actingAs($this->workshopUser, 'sanctum')
            ->getJson("/api/payments/{$wsPay->id}/receipt")
            ->assertStatus(200);

        $this->actingAs($this->sparePartUser, 'sanctum')
            ->getJson("/api/payments/{$spPay->id}/receipt")
            ->assertStatus(200);
    }

    /** [AC-13] KPI Summary & CSV Injection Sanitization */
    public function test_ac13_kpi_summary_and_csv_formula_injection_sanitization(): void
    {
        $this->createSalesPayment([
            'payment_number' => 'PAY-INJ-01',
            'amount' => 10000000,
            'status' => 'VERIFIED',
            'reference_proof' => '=CMD("calc")',
        ]);

        $res = $this->actingAs($this->financeUser, 'sanctum')
            ->getJson('/api/payments?archiveStatus=ALL&page=1&perPage=15')
            ->assertStatus(200);

        $summary = $res->json('data.summary');
        $this->assertEquals(
            round((float) $summary['verifiedAmount'] - (float) $summary['refundedAmount'], 2),
            round((float) $summary['netAmount'], 2)
        );

        $csv = $this->actingAs($this->financeUser, 'sanctum')
            ->get('/api/payments/export?archiveStatus=ALL')
            ->assertStatus(200)
            ->streamedContent();

        $this->assertStringNotContainsString(',=CMD', $csv);
    }
}
