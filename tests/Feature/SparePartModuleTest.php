<?php

namespace Tests\Feature;

use App\Models\AuditLog;
use App\Models\SparePart;
use App\Models\SparePartCategory;
use App\Models\SparePartSale;
use App\Models\SparePartSaleItem;
use App\Models\SparePartStockHistory;
use App\Models\User;
use App\Models\WorkOrder;
use App\Models\WorkOrderPart;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

class SparePartModuleTest extends TestCase
{
    use DatabaseTransactions;

    protected User $adminUser;
    protected User $sparepartUser;
    protected User $workshopUser;
    protected User $financeUser;
    protected User $salesUser;
    protected SparePartCategory $category;

    protected function setUp(): void
    {
        parent::setUp();

        $this->adminUser = User::where('email', 'admin@automobil.com')->firstOrFail();
        $this->sparepartUser = User::where('email', 'sparepart@automobil.com')->firstOrFail();
        $this->workshopUser = User::where('email', 'workshop@automobil.com')->firstOrFail();
        $this->financeUser = User::where('email', 'finance@automobil.com')->firstOrFail();
        $this->salesUser = User::where('email', 'sales@automobil.com')->firstOrFail();

        $this->category = SparePartCategory::firstOrCreate(
            ['name' => 'Kategori Uji Coba'],
            ['description' => 'Untuk unit testing']
        );
    }

    /**
     * [AC-01: Registrasi Master Part]
     */
    public function test_register_master_spare_part_with_initial_stock(): void
    {
        $partNumber = 'TEST-PART-' . mt_rand(10000, 99999);
        $payload = [
            'partNumber' => $partNumber,
            'name' => 'Kampas Rem Depan Uji',
            'categoryId' => $this->category->id,
            'initialStock' => 20,
            'minStockThreshold' => 5,
            'unitPrice' => 450000,
            'unitOfMeasure' => 'SET',
        ];

        $response = $this->actingAs($this->sparepartUser)->postJson('/api/spare-parts', $payload);

        $response->assertStatus(201)
            ->assertJson([
                'success' => true,
                'statusCode' => 201,
                'message' => 'Suku cadang berhasil didaftarkan.',
                'data' => [
                    'partNumber' => $partNumber,
                    'stockQuantity' => 20,
                    'stockStatus' => 'IN_STOCK',
                ],
            ]);

        $this->assertDatabaseHas('spare_parts', [
            'part_number' => $partNumber,
            'stock_quantity' => 20,
        ]);

        $part = SparePart::where('part_number', $partNumber)->firstOrFail();

        // Riwayat RESTOCK tercatat untuk stok awal
        $this->assertDatabaseHas('spare_part_stock_histories', [
            'spare_part_id' => $part->id,
            'type' => 'RESTOCK',
            'quantity_delta' => 20,
            'balance_after' => 20,
        ]);

        // Audit Log tercatat
        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $this->sparepartUser->id,
            'action' => 'CREATE_SPARE_PART',
            'module' => 'SPARE_PARTS',
            'record_id' => $part->id,
        ]);
    }

    /**
     * [AC-02 & AC-04: Level Status Stok & Restock]
     */
    public function test_restock_and_stock_status_levels(): void
    {
        $part = SparePart::create([
            'part_number' => 'PART-LVL-' . mt_rand(10000, 99999),
            'name' => 'Filter Udara Test',
            'category_id' => $this->category->id,
            'stock_quantity' => 0,
            'min_stock_threshold' => 10,
            'unit_price' => 120000,
            'unit_of_measure' => 'PCS',
        ]);

        // Level 1: OUT_OF_STOCK (stok = 0)
        $listRes = $this->actingAs($this->sparepartUser)->getJson("/api/spare-parts?search={$part->part_number}");
        $listRes->assertStatus(200);
        $item = collect($listRes->json('data'))->firstWhere('id', $part->id);
        $this->assertEquals('OUT_OF_STOCK', $item['stockStatus']);

        // Restock +5 unit -> LOW_STOCK (1 <= 5 <= 10)
        $adjustRes = $this->actingAs($this->sparepartUser)->postJson("/api/spare-parts/{$part->id}/adjust-stock", [
            'type' => 'RESTOCK',
            'quantityDelta' => 5,
            'referenceNote' => 'Restock Tahap 1',
        ]);
        $adjustRes->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'sparePart' => [
                        'stockQuantity' => 5,
                        'stockStatus' => 'LOW_STOCK',
                    ],
                ],
            ]);

        // Restock +10 unit -> IN_STOCK (15 > 10)
        $adjustRes2 = $this->actingAs($this->sparepartUser)->postJson("/api/spare-parts/{$part->id}/adjust-stock", [
            'type' => 'RESTOCK',
            'quantityDelta' => 10,
            'referenceNote' => 'Restock Tahap 2',
        ]);
        $adjustRes2->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'sparePart' => [
                        'stockQuantity' => 15,
                        'stockStatus' => 'IN_STOCK',
                    ],
                ],
            ]);
    }

    /**
     * [AC-03: Pencegahan Saldo Negatif pada Opname / Koreksi Manual]
     */
    public function test_prevention_of_negative_stock(): void
    {
        $part = SparePart::create([
            'part_number' => 'PART-NEG-' . mt_rand(10000, 99999),
            'name' => 'Busi Iridium Negatif Test',
            'category_id' => $this->category->id,
            'stock_quantity' => 3,
            'min_stock_threshold' => 5,
            'unit_price' => 75000,
            'unit_of_measure' => 'PCS',
        ]);

        // Pengurangan -5 pada saldo 3 wajib gagal 400 Bad Request
        $response = $this->actingAs($this->sparepartUser)->postJson("/api/spare-parts/{$part->id}/adjust-stock", [
            'type' => 'CORRECTION_MANUAL',
            'quantityDelta' => -5,
            'referenceNote' => 'Koreksi rusak fisik berlebih',
        ]);

        $response->assertStatus(400);

        // Saldo tetap 3 di database
        $this->assertEquals(3, $part->fresh()->stock_quantity);
    }

    /**
     * [AC-05: Pencegahan Hapus SKU Terpakai]
     */
    public function test_prevention_of_deleting_used_sku(): void
    {
        $part = SparePart::create([
            'part_number' => 'PART-USED-' . mt_rand(10000, 99999),
            'name' => 'Oli Mesin SPK Terpakai',
            'category_id' => $this->category->id,
            'stock_quantity' => 10,
            'min_stock_threshold' => 5,
            'unit_price' => 150000,
            'unit_of_measure' => 'LITER',
        ]);

        $sale = SparePartSale::create([
            'receipt_number' => 'NT-TEST-' . mt_rand(1000, 9999),
            'buyer_name' => 'Pembeli Test',
            'cashier_id' => $this->adminUser->id,
            'total_amount' => 150000,
            'payment_status' => 'PAID',
        ]);

        SparePartSaleItem::create([
            'spare_part_sale_id' => $sale->id,
            'spare_part_id' => $part->id,
            'quantity' => 1,
            'unit_price' => 150000,
            'subtotal' => 150000,
        ]);

        // Admin mencoba menghapus part terpakai
        $response = $this->actingAs($this->adminUser)->deleteJson("/api/spare-parts/{$part->id}");

        $response->assertStatus(409);
        $this->assertDatabaseHas('spare_parts', ['id' => $part->id]);
    }

    /**
     * [AC-07: Integritas Hapus Kategori Berisi SKU Aktif]
     */
    public function test_prevention_of_deleting_category_with_parts(): void
    {
        $cat = SparePartCategory::create([
            'name' => 'Kategori Pengereman Khusus ' . mt_rand(100, 999),
            'description' => 'Test kategori aktif',
        ]);

        SparePart::create([
            'part_number' => 'PART-CAT-' . mt_rand(10000, 99999),
            'name' => 'Minyak Rem DOT 4',
            'category_id' => $cat->id,
            'stock_quantity' => 5,
            'min_stock_threshold' => 2,
            'unit_price' => 45000,
            'unit_of_measure' => 'BTL',
        ]);

        $response = $this->actingAs($this->sparepartUser)->deleteJson("/api/spare-parts/categories/{$cat->id}");

        $response->assertStatus(409);
        $this->assertDatabaseHas('spare_part_categories', ['id' => $cat->id]);

        // Setelah part dihapus, kategori dapat dihapus
        SparePart::where('category_id', $cat->id)->delete();
        $responseSuccess = $this->actingAs($this->sparepartUser)->deleteJson("/api/spare-parts/categories/{$cat->id}");
        $responseSuccess->assertStatus(200);
        $this->assertDatabaseMissing('spare_part_categories', ['id' => $cat->id]);
    }

    /**
     * [AC-08: Filter & Server-side Pagination Katalog]
     */
    public function test_catalog_filter_and_pagination(): void
    {
        $response = $this->actingAs($this->sparepartUser)->getJson('/api/spare-parts?page=1&perPage=5');

        $response->assertStatus(200)
            ->assertJsonStructure([
                'success',
                'statusCode',
                'data' => [
                    '*' => [
                        'id',
                        'partNumber',
                        'name',
                        'stockQuantity',
                        'minStockThreshold',
                        'unitPrice',
                        'unitOfMeasure',
                        'stockStatus',
                    ],
                ],
                'meta' => [
                    'currentPage',
                    'lastPage',
                    'perPage',
                    'total',
                ],
            ]);
    }

    /**
     * [AC-09: Analitik Stok & Valuasi]
     */
    public function test_analytics_kpi_and_valuations(): void
    {
        $response = $this->actingAs($this->sparepartUser)->getJson('/api/spare-parts/analytics');

        $response->assertStatus(200)
            ->assertJsonStructure([
                'success',
                'statusCode',
                'data' => [
                    'metrics' => [
                        'totalSkus',
                        'totalUnits',
                        'totalValuation',
                        'lowStockCount',
                    ],
                    'categoryValuations',
                    'fastMovingParts',
                    'criticalStockParts',
                ],
            ]);
    }

    /**
     * Otorisasi: SALES tidak boleh mengakses katalog spare part
     */
    public function test_unauthorized_role_access(): void
    {
        $response = $this->actingAs($this->salesUser)->getJson('/api/spare-parts');
        $response->assertStatus(403);
    }
}
