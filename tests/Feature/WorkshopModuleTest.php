<?php

namespace Tests\Feature;

use App\Models\AuditLog;
use App\Models\Customer;
use App\Models\SparePart;
use App\Models\SparePartCategory;
use App\Models\SparePartStockHistory;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\WorkOrder;
use App\Models\WorkOrderPart;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

class WorkshopModuleTest extends TestCase
{
    use DatabaseTransactions;

    protected User $adminUser;
    protected User $workshopUser;
    protected User $sparePartUser;
    protected User $salesUser;
    protected User $customerUser;
    protected Customer $customer;
    protected Vehicle $vehicle;
    protected SparePartCategory $category;
    protected SparePart $sparePart;

    protected function setUp(): void
    {
        parent::setUp();

        $this->adminUser = User::where('email', 'admin@automobil.com')->firstOrFail();
        $this->salesUser = User::where('email', 'sales@automobil.com')->firstOrFail();
        $this->customerUser = User::where('email', 'customer@automobil.com')->firstOrFail();
        $this->customer = Customer::where('user_id', $this->customerUser->id)->firstOrFail();

        $this->workshopUser = User::firstOrCreate(
            ['email' => 'workshop.test@automobil.com'],
            [
                'full_name' => 'Agus Bengkel (Chief Mechanic)',
                'phone' => '+62811000099',
                'role' => 'WORKSHOP_STAFF',
                'password' => bcrypt('password123'),
                'is_active' => true,
            ]
        );

        $this->sparePartUser = User::firstOrCreate(
            ['email' => 'sparepart.test@automobil.com'],
            [
                'full_name' => 'Dedi Sparepart (Gudang)',
                'phone' => '+62811000098',
                'role' => 'SPARE_PART_STAFF',
                'password' => bcrypt('password123'),
                'is_active' => true,
            ]
        );

        $this->vehicle = Vehicle::where('status', 'AVAILABLE')->first() ?? Vehicle::firstOrFail();

        $this->category = SparePartCategory::firstOrCreate(
            ['name' => 'Brake & Suspension Test'],
            ['description' => 'Kategori rem dan suspensi untuk pengujian fitur']
        );

        $this->sparePart = SparePart::firstOrCreate(
            ['part_number' => 'BRK-TEST-999'],
            [
                'name' => 'Brake Pad Innova Test Edition',
                'category_id' => $this->category->id,
                'stock_quantity' => 25,
                'min_stock_threshold' => 5,
                'unit_price' => 350000,
                'unit_of_measure' => 'SET',
            ]
        );
        $this->sparePart->update(['stock_quantity' => 25]);
    }

    /**
     * 1. Uji pengambilan telemetri ringkasan bengkel dan daftar teknisi mekanik.
     */
    public function test_get_workshop_summary_and_mechanics_list(): void
    {
        $response = $this->actingAs($this->workshopUser, 'sanctum')
            ->getJson('/api/workshop/summary');

        $response->assertStatus(200);
        $response->assertJsonPath('success', true);
        $this->assertArrayHasKey('requestedCount', $response->json('data'));
        $this->assertArrayHasKey('inProgressCount', $response->json('data'));
        $this->assertArrayHasKey('completedCount', $response->json('data'));

        $mechanicsRes = $this->actingAs($this->workshopUser, 'sanctum')
            ->getJson('/api/workshop/mechanics');

        $mechanicsRes->assertStatus(200);
        $mechanicsRes->assertJsonPath('success', true);
        $this->assertNotEmpty($mechanicsRes->json('data'));
    }

    /**
     * 2. Uji pendaftaran SPK Servis (Work Order) baru berstatus REQUESTED dan pencatatan audit log.
     */
    public function test_create_work_order_validation_and_persistence(): void
    {
        $response = $this->actingAs($this->workshopUser, 'sanctum')
            ->postJson('/api/workshop/work-orders', [
                'customerId' => $this->customer->id,
                'vehicleId' => $this->vehicle->id,
                'assignedMechanicId' => $this->workshopUser->id,
                'currentMileage' => 24500,
                'customerComplaint' => 'Rem bergetar saat deselerasi dan ganti oli mesin 20.000 KM.',
                'scheduledDate' => now()->addDay()->toIso8601String(),
            ]);

        $response->assertStatus(201);
        $response->assertJsonPath('success', true);
        $response->assertJsonPath('data.status', 'REQUESTED');
        $this->assertStringStartsWith('WO-', $response->json('data.order_number'));

        $this->assertDatabaseHas('work_orders', [
            'id' => $response->json('data.id'),
            'customer_id' => $this->customer->id,
            'vehicle_id' => $this->vehicle->id,
            'status' => 'REQUESTED',
        ]);

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'CREATE_WORK_ORDER',
            'module' => 'WORKSHOP',
            'record_id' => $response->json('data.id'),
        ]);
    }

    /**
     * 3. Uji Invariant TC-WKS-01: Mulai pengerjaan memotong kuantitas stok secara atomik & mencatat mutasi CONSUMPTION_WORK_ORDER.
     */
    public function test_invariant_tc_wks_01_atomic_stock_deduction_on_start(): void
    {
        $initialStock = $this->sparePart->stock_quantity; // 25

        $workOrder = WorkOrder::create([
            'order_number' => 'WO-TEST-START-01',
            'customer_id' => $this->customer->id,
            'vehicle_id' => $this->vehicle->id,
            'assigned_mechanic_id' => $this->workshopUser->id,
            'current_mileage' => 15000,
            'customer_complaint' => 'Uji pemotongan stok atomik TC-WKS-01',
            'scheduled_date' => now(),
            'status' => 'REQUESTED',
            'labor_cost' => 0,
            'parts_cost' => 0,
            'total_cost' => 0,
        ]);

        // Alokasikan 4 unit suku cadang
        WorkOrderPart::create([
            'work_order_id' => $workOrder->id,
            'spare_part_id' => $this->sparePart->id,
            'quantity' => 4,
            'unit_price' => $this->sparePart->unit_price,
            'subtotal' => $this->sparePart->unit_price * 4,
        ]);

        $response = $this->actingAs($this->workshopUser, 'sanctum')
            ->patchJson("/api/workshop/work-orders/{$workOrder->id}/start");

        $response->assertStatus(200);
        $response->assertJsonPath('success', true);
        $response->assertJsonPath('data.status', 'IN_PROGRESS');

        // Verifikasi stok fisik terpotong 4 unit secara atomik
        $this->sparePart->refresh();
        $this->assertEquals($initialStock - 4, $this->sparePart->stock_quantity);

        // Verifikasi buku besar mutasi tercatat
        $this->assertDatabaseHas('spare_part_stock_histories', [
            'spare_part_id' => $this->sparePart->id,
            'type' => 'CONSUMPTION_WORK_ORDER',
            'quantity_delta' => -4,
            'balance_after' => $initialStock - 4,
        ]);
    }

    /**
     * 4. Uji Invariant TC-WKS-01: Jika stok di gudang tidak mencukupi, sistem menolak eksekusi dengan HTTP 409 Conflict.
     */
    public function test_invariant_tc_wks_01_insufficient_stock_throws_conflict(): void
    {
        $this->sparePart->update(['stock_quantity' => 2]);

        $workOrder = WorkOrder::create([
            'order_number' => 'WO-TEST-FAIL-01',
            'customer_id' => $this->customer->id,
            'vehicle_id' => $this->vehicle->id,
            'assigned_mechanic_id' => $this->workshopUser->id,
            'current_mileage' => 10000,
            'customer_complaint' => 'Uji penolakan stok kurang TC-WKS-01',
            'scheduled_date' => now(),
            'status' => 'REQUESTED',
            'labor_cost' => 0,
            'parts_cost' => 0,
            'total_cost' => 0,
        ]);

        // Alokasikan 5 unit padahal stok hanya 2
        WorkOrderPart::create([
            'work_order_id' => $workOrder->id,
            'spare_part_id' => $this->sparePart->id,
            'quantity' => 5,
            'unit_price' => $this->sparePart->unit_price,
            'subtotal' => $this->sparePart->unit_price * 5,
        ]);

        $response = $this->actingAs($this->workshopUser, 'sanctum')
            ->patchJson("/api/workshop/work-orders/{$workOrder->id}/start");

        $response->assertStatus(409);
        $this->assertStringContainsString('TC-WKS-01', $response->json('message'));

        // Pastikan stok fisik tetap utuh dan status WO tidak berubah
        $this->sparePart->refresh();
        $this->assertEquals(2, $this->sparePart->stock_quantity);

        $workOrder->refresh();
        $this->assertEquals('REQUESTED', $workOrder->status);
    }

    /**
     * 5. Uji penambahan suku cadang saat WO sedang IN_PROGRESS langsung memotong stok atomik.
     */
    public function test_add_part_to_in_progress_work_order_atomically_deducts_stock(): void
    {
        $initialStock = $this->sparePart->stock_quantity; // 25

        $workOrder = WorkOrder::create([
            'order_number' => 'WO-TEST-INPROG-01',
            'customer_id' => $this->customer->id,
            'vehicle_id' => $this->vehicle->id,
            'assigned_mechanic_id' => $this->workshopUser->id,
            'current_mileage' => 30000,
            'customer_complaint' => 'Servis sedang berlangsung',
            'scheduled_date' => now(),
            'status' => 'IN_PROGRESS',
            'labor_cost' => 0,
            'parts_cost' => 0,
            'total_cost' => 0,
        ]);

        $response = $this->actingAs($this->workshopUser, 'sanctum')
            ->postJson("/api/workshop/work-orders/{$workOrder->id}/parts", [
                'sparePartId' => $this->sparePart->id,
                'quantity' => 3,
            ]);

        $response->assertStatus(201);
        $response->assertJsonPath('success', true);

        // Verifikasi stok berkurang langsung
        $this->sparePart->refresh();
        $this->assertEquals($initialStock - 3, $this->sparePart->stock_quantity);

        // Verifikasi kalkulasi parts_cost dan total_cost terakumulasi
        $workOrder->refresh();
        $this->assertEquals(350000 * 3, (float) $workOrder->parts_cost);
        $this->assertEquals(350000 * 3, (float) $workOrder->total_cost);
    }

    /**
     * 6. Uji penyelesaian servis (COMPLETED) menghitung total biaya dan mengkapitalisasi HPP kendaraan showroom (Sayap 1).
     */
    public function test_complete_work_order_calculates_total_cost_and_capitalizes_showroom_hpp(): void
    {
        $this->vehicle->update(['purchase_cost' => 500000000]);

        $workOrder = WorkOrder::create([
            'order_number' => 'WO-TEST-COMPLETE-01',
            'service_type' => 'INTERNAL_RECONDITION',
            'customer_id' => $this->customer->id,
            'vehicle_id' => $this->vehicle->id,
            'assigned_mechanic_id' => $this->workshopUser->id,
            'current_mileage' => 12000,
            'customer_complaint' => 'Rekondisi salon & poles bodi showroom',
            'scheduled_date' => now(),
            'status' => 'IN_PROGRESS',
            'labor_cost' => 0,
            'parts_cost' => 350000,
            'total_cost' => 350000,
        ]);

        $response = $this->actingAs($this->workshopUser, 'sanctum')
            ->patchJson("/api/workshop/work-orders/{$workOrder->id}/complete", [
                'laborCost' => 250000,
                'diagnosticResult' => 'Bodi baret halus berhasil di-nano ceramic, filter baru terpasang sempurna.',
                'actionsTaken' => 'Poles 3 step bodi dan salon uap interior interior.',
            ]);

        $response->assertStatus(200);
        $response->assertJsonPath('success', true);
        $response->assertJsonPath('data.status', 'COMPLETED');

        $workOrder->refresh();
        $this->assertEquals(250000, (float) $workOrder->labor_cost);
        $this->assertEquals(600000, (float) $workOrder->total_cost); // 250k jasa + 350k parts
        $this->assertNotNull($workOrder->completed_at);

        // Verifikasi Sayap 1 (Internal Showroom Reconditioning): HPP kendaraan bertambah 600.000
        $this->vehicle->refresh();
        $this->assertEquals(500600000, (float) $this->vehicle->purchase_cost);
    }

    /**
     * 7. Uji Invariant TC-WKS-02: Pembatalan WO IN_PROGRESS memulihkan kuantitas stok fisik suku cadang secara atomik.
     */
    public function test_invariant_tc_wks_02_cancel_work_order_atomically_reverses_stock(): void
    {
        $initialStock = $this->sparePart->stock_quantity; // e.g. 25

        $workOrder = WorkOrder::create([
            'order_number' => 'WO-TEST-CANCEL-01',
            'customer_id' => $this->customer->id,
            'vehicle_id' => $this->vehicle->id,
            'assigned_mechanic_id' => $this->workshopUser->id,
            'current_mileage' => 18000,
            'customer_complaint' => 'Uji pembatalan servis & reversal stok TC-WKS-02',
            'scheduled_date' => now(),
            'status' => 'IN_PROGRESS',
            'labor_cost' => 0,
            'parts_cost' => 700000,
            'total_cost' => 700000,
        ]);

        WorkOrderPart::create([
            'work_order_id' => $workOrder->id,
            'spare_part_id' => $this->sparePart->id,
            'quantity' => 2,
            'unit_price' => $this->sparePart->unit_price,
            'subtotal' => $this->sparePart->unit_price * 2,
        ]);

        // Simulasikan stok sempat berkurang 2 saat mulai IN_PROGRESS
        $this->sparePart->update(['stock_quantity' => $initialStock - 2]);

        $response = $this->actingAs($this->workshopUser, 'sanctum')
            ->patchJson("/api/workshop/work-orders/{$workOrder->id}/cancel");

        $response->assertStatus(200);
        $response->assertJsonPath('success', true);
        $response->assertJsonPath('data.status', 'CANCELLED');

        // Verifikasi stok fisik dipulihkan kembali ke nilai awal (+2)
        $this->sparePart->refresh();
        $this->assertEquals($initialStock, $this->sparePart->stock_quantity);

        // Verifikasi pencatatan buku besar mutasi RESTOCK
        $this->assertDatabaseHas('spare_part_stock_histories', [
            'spare_part_id' => $this->sparePart->id,
            'type' => 'RESTOCK',
            'quantity_delta' => 2,
            'balance_after' => $initialStock,
        ]);
    }

    /**
     * 8. Uji katalog master suku cadang, penyesuaian opname fisik, dan peringatan low-stock.
     */
    public function test_spare_parts_catalog_and_stock_adjustment(): void
    {
        // 1. Katalog
        $listRes = $this->actingAs($this->workshopUser, 'sanctum')
            ->getJson('/api/spare-parts?search=Innova');

        $listRes->assertStatus(200);
        $listRes->assertJsonPath('success', true);

        // 2. Adjust Stock manual opname oleh SPARE_PART_STAFF
        $adjustRes = $this->actingAs($this->sparePartUser, 'sanctum')
            ->postJson("/api/spare-parts/{$this->sparePart->id}/adjust-stock", [
                'type' => 'RESTOCK',
                'quantityDelta' => 10,
                'referenceNote' => 'Penerimaan PO Distributor Baru',
            ]);

        $adjustRes->assertStatus(200);
        $adjustRes->assertJsonPath('success', true);

        $this->sparePart->refresh();
        $this->assertEquals(35, $this->sparePart->stock_quantity);

        // 3. Low stock alerts
        $this->sparePart->update(['stock_quantity' => 3, 'min_stock_threshold' => 5]);
        $alertsRes = $this->actingAs($this->workshopUser, 'sanctum')
            ->getJson('/api/spare-parts/alerts/low-stock');

        $alertsRes->assertStatus(200);
        $this->assertNotEmpty($alertsRes->json('data'));
    }

    /**
     * 9. Uji koreksi stok tidak dapat membuat saldo menjadi negatif.
     */
    public function test_adjust_stock_prevents_negative_balance(): void
    {
        $this->sparePart->update(['stock_quantity' => 5]);

        $response = $this->actingAs($this->sparePartUser, 'sanctum')
            ->postJson("/api/spare-parts/{$this->sparePart->id}/adjust-stock", [
                'type' => 'CORRECTION_MANUAL',
                'quantityDelta' => -20, // Melebihi saldo 5
                'referenceNote' => 'Koreksi salah hitung',
            ]);

        $response->assertStatus(400);
    }

    /**
     * 10. Uji penegakan RBAC: Konsumen dilarang mengakses mutasi bengkel (403 Forbidden).
     */
    public function test_unauthorized_user_cannot_mutate_workshop(): void
    {
        $response = $this->actingAs($this->customerUser, 'sanctum')
            ->postJson('/api/workshop/work-orders', [
                'customerId' => $this->customer->id,
                'vehicleId' => $this->vehicle->id,
                'currentMileage' => 10000,
                'customerComplaint' => 'Upaya ilegal konsumen',
            ]);

        $response->assertStatus(403);
    }
}

