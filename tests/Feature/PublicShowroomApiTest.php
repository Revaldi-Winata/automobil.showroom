<?php

namespace Tests\Feature;

use App\Models\Brand;
use App\Models\TestDrive;
use App\Models\Vehicle;
use App\Models\VehicleModel;
use App\Models\VehicleVariant;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PublicShowroomApiTest extends TestCase
{
    use RefreshDatabase;

    protected Vehicle $vehicle;

    protected function setUp(): void
    {
        parent::setUp();

        $this->vehicle = $this->createDummyVehicle();
    }

    protected function createDummyVehicle(): Vehicle
    {
        $brand = Brand::firstOrCreate(['name' => 'Toyota Test'], ['country' => 'Japan']);
        $model = VehicleModel::firstOrCreate(['name' => 'Innova Test', 'brand_id' => $brand->id], ['category' => 'MPV']);
        $variant = VehicleVariant::firstOrCreate(
            ['name' => '2.0 V Test', 'model_id' => $model->id],
            [
                'transmission' => 'AUTOMATIC',
                'fuel_type' => 'PETROL',
                'engine_capacity' => 2000,
                'seat_capacity' => 7,
                'base_price' => 500000000,
                'year' => 2024,
            ]
        );

        return Vehicle::create([
            'variant_id' => $variant->id,
            'vin' => 'MHF11TEST9928101',
            'engine_number' => 'ENG998811',
            'plate_number' => 'B 1234 TEST',
            'color' => 'White Pearl',
            'odometer' => 1200,
            'manufacture_year' => 2024,
            'price' => 580000000,
            'purchase_cost' => 450000000,
            'status' => 'AVAILABLE',
            'condition_type' => 'BRAND_NEW',
            'plate_policy' => 'EVEN',
        ]);
    }

    /**
     * Test 1: Publik dapat mengakses katalog tanpa otentikasi.
     */
    public function test_public_can_access_catalog_without_authentication(): void
    {
        $response = $this->getJson('/api/public/vehicles');

        $response->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonStructure([
                'success',
                'statusCode',
                'data' => [
                    'items',
                    'meta' => [
                        'currentPage',
                        'lastPage',
                        'perPage',
                        'total',
                    ],
                ],
            ]);
    }

    /**
     * Test 2: Endpoint publik TIDAK membocorkan purchase_cost.
     */
    public function test_public_vehicle_catalog_strictly_omits_purchase_cost(): void
    {
        $response = $this->getJson('/api/public/vehicles');

        $response->assertStatus(200);
        $content = $response->getContent();

        $this->assertStringNotContainsString('purchase_cost', $content);
        $this->assertStringNotContainsString('purchaseCost', $content);
    }

    /**
     * Test 3: Publik dapat melihat detail mobil dengan spesifikasi lengkap.
     */
    public function test_public_can_fetch_vehicle_detail_by_id_or_slug(): void
    {
        $response = $this->getJson("/api/public/vehicles/{$this->vehicle->id}");

        $response->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.id', $this->vehicle->id)
            ->assertJsonStructure([
                'success',
                'data' => [
                    'id',
                    'slug',
                    'title',
                    'brand',
                    'model',
                    'price',
                    'photos',
                    'inspection',
                    'specifications',
                    'financingEstimate',
                ],
            ]);

        $content = $response->getContent();
        $this->assertStringNotContainsString('purchase_cost', $content);
        $this->assertStringNotContainsString('purchaseCost', $content);
    }

    /**
     * Test 4: Publik dapat mengambil metadata faset filter.
     */
    public function test_public_can_fetch_filter_metadata(): void
    {
        $response = $this->getJson('/api/public/filters');

        $response->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonStructure([
                'data' => [
                    'brands',
                    'categories',
                    'transmissions',
                    'fuelTypes',
                    'priceRange',
                ],
            ]);
    }

    /**
     * Test 5: Pengiriman formulir inquiry sukses tanpa membocorkan data pribadi customer.
     */
    public function test_public_inquiry_submission_creates_lead_without_exposing_customer_pii(): void
    {
        $payload = [
            'fullName' => 'Dewi Lestari',
            'phone' => '081299887766',
            'email' => 'dewi@example.com',
            'vehicleId' => $this->vehicle->id,
            'message' => 'Saya tertarik dengan unit ini, apakah tersedia promo bunga 0%?',
            'preferredContact' => 'WHATSAPP',
            '_hp_verification' => '', // Valid (kosong)
        ];

        $response = $this->postJson('/api/public/inquiries', $payload);

        $response->assertStatus(201)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.status', 'RECEIVED')
            ->assertJsonStructure([
                'success',
                'statusCode',
                'message',
                'data' => [
                    'inquiryCode',
                    'leadCode',
                    'status',
                ],
            ]);

        // Verifikasi bahwa data sensitif profil pelanggan tidak diekspos balik
        $response->assertJsonMissing(['full_name' => 'Dewi Lestari'])
            ->assertJsonMissing(['phone' => '081299887766']);
    }

    /**
     * Test 6: Honeypot anti-bot mendeteksi dan menolak bot (HTTP 422).
     */
    public function test_public_inquiry_with_honeypot_is_rejected_422(): void
    {
        $payload = [
            'fullName' => 'Spam Bot',
            'phone' => '0899999999',
            'message' => 'Spam link advertisement',
            '_hp_verification' => 'I am a spam bot', // Terisi -> BOT!
        ];

        $response = $this->postJson('/api/public/inquiries', $payload);
        $response->assertStatus(422);
    }

    /**
     * Test 7: Uji kendara (Test Drive) menegakkan Invariant TC-DRV-01 (Buffer 2 jam).
     */
    public function test_public_test_drive_submission_enforces_buffer_2_hours_tc_drv_01(): void
    {
        $scheduledTime = Carbon::now()->addDays(2)->setHour(14)->setMinute(0)->setSecond(0);

        // Booking pertama berhasil
        $payload1 = [
            'fullName' => 'Arya Saloka',
            'phone' => '081388776655',
            'email' => 'arya@example.com',
            'vehicleId' => $this->vehicle->id,
            'scheduledDate' => $scheduledTime->toIso8601String(),
            'driverLicenseNo' => '3271012304950001',
            'notes' => 'Ingin test drive rute tol',
            '_hp_verification' => '',
        ];

        $response1 = $this->postJson('/api/public/test-drives', $payload1);
        $response1->assertStatus(201)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.status', 'REQUESTED');

        // Booking kedua pada armada sama dengan selisih 1 jam (< 2 jam buffer) harus DITOLAK HTTP 409
        $conflictTime = $scheduledTime->copy()->addHour();
        $payload2 = [
            'fullName' => 'Rina Gunawan',
            'phone' => '081311223344',
            'email' => 'rina@example.com',
            'vehicleId' => $this->vehicle->id,
            'scheduledDate' => $conflictTime->toIso8601String(),
            'driverLicenseNo' => '3271012304950002',
            'notes' => 'Test drive sore',
            '_hp_verification' => '',
        ];

        $response2 = $this->postJson('/api/public/test-drives', $payload2);
        $response2->assertStatus(409)
            ->assertJsonPath('success', false);
    }
}
