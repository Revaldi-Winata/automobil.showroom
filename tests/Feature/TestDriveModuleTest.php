<?php

namespace Tests\Feature;

use App\Models\Brand;
use App\Models\Customer;
use App\Models\TestDrive;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\VehicleModel;
use App\Models\VehicleVariant;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

class TestDriveModuleTest extends TestCase
{
    use DatabaseTransactions;

    protected User $adminUser;
    protected User $salesUser;
    protected User $otherSalesUser;
    protected User $customerUser;
    protected Customer $customer;
    protected Vehicle $availableVehicle;
    protected Vehicle $reservedVehicle;

    protected function setUp(): void
    {
        parent::setUp();

        $this->adminUser = User::factory()->create([
            'role' => 'ADMIN',
            'email' => 'admin.testdrive@autodealer.com',
        ]);

        $this->salesUser = User::factory()->create([
            'role' => 'SALES',
            'email' => 'sales.testdrive@autodealer.com',
        ]);

        $this->otherSalesUser = User::factory()->create([
            'role' => 'SALES',
            'email' => 'sales2.testdrive@autodealer.com',
        ]);

        $this->customerUser = User::factory()->create([
            'role' => 'CUSTOMER',
            'email' => 'cust.testdrive@autodealer.com',
        ]);

        $this->customer = Customer::create([
            'user_id' => $this->customerUser->id,
            'full_name' => 'Budi Pelanggan',
            'phone' => '081234567890',
            'email' => 'cust.testdrive@autodealer.com',
            'classification' => 'INDIVIDUAL_REGULAR',
        ]);

        $variant = VehicleVariant::first();
        if (!$variant) {
            $brand = Brand::firstOrCreate(['name' => 'Toyota']);
            $model = VehicleModel::firstOrCreate(['brand_id' => $brand->id, 'name' => 'Fortuner'], ['category' => 'SUV']);
            $variant = VehicleVariant::firstOrCreate(['model_id' => $model->id, 'name' => '2.8 GR Sport'], [
                'year' => 2023,
                'transmission' => 'AUTOMATIC',
                'fuel_type' => 'DIESEL',
                'base_price' => 500000000,
            ]);
        }

        $this->availableVehicle = Vehicle::create([
            'variant_id' => $variant->id,
            'vin' => 'VIN-TD-AV-' . mt_rand(100000, 999999),
            'engine_number' => 'ENG-TD-' . mt_rand(100000, 999999),
            'plate_number' => 'B ' . mt_rand(1000, 9999) . ' TD',
            'manufacture_year' => 2023,
            'color' => 'Hitam',
            'odometer' => 45000,
            'price' => 550000000,
            'status' => 'AVAILABLE',
        ]);

        $this->reservedVehicle = Vehicle::create([
            'variant_id' => $variant->id,
            'vin' => 'VIN-TD-RES-' . mt_rand(100000, 999999),
            'engine_number' => 'ENG-TD-' . mt_rand(100000, 999999),
            'plate_number' => 'B ' . mt_rand(1000, 9999) . ' TR',
            'manufacture_year' => 2022,
            'color' => 'Putih',
            'odometer' => 30000,
            'price' => 500000000,
            'status' => 'RESERVED',
        ]);
    }

    /**
     * AC-01: Penegakan aturan buffer 2 jam antar-sesi (Invariant TC-DRV-01).
     */
    public function test_two_hour_buffer_enforcement_on_create_and_reschedule(): void
    {
        $firstSessionTime = Carbon::now()->addDays(3)->setHour(10)->setMinute(0)->setSecond(0);

        // Buat sesi pertama jam 10:00 -> Berhasil 201
        $res1 = $this->actingAs($this->salesUser, 'sanctum')->postJson('/api/test-drives', [
            'vehicleId' => $this->availableVehicle->id,
            'customerId' => $this->customer->id,
            'scheduledDate' => $firstSessionTime->toIso8601String(),
            'driverLicenseNo' => 'SIM-327101230495',
            'bookingSource' => 'OFFLINE_WALKIN',
        ]);
        $res1->assertStatus(201)
            ->assertJsonPath('success', true);

        // Buat sesi kedua pada armada sama di jam 15:00 (jeda 5 jam -> aman) -> Berhasil 201
        $secondSessionTime = $firstSessionTime->copy()->addHours(5);
        $res2 = $this->actingAs($this->salesUser, 'sanctum')->postJson('/api/test-drives', [
            'vehicleId' => $this->availableVehicle->id,
            'customerId' => $this->customer->id,
            'scheduledDate' => $secondSessionTime->toIso8601String(),
            'driverLicenseNo' => 'SIM-327101230495',
            'bookingSource' => 'OFFLINE_WALKIN',
        ]);
        $res2->assertStatus(201);
        $testDrive2Id = $res2->json('data.id');

        // Percobaan buat sesi ketiga jam 11:30 (jeda 1.5 jam < 2 jam dari sesi 1) -> Ditolak 409 Conflict
        $conflictTime = $firstSessionTime->copy()->addMinutes(90);
        $resConflict = $this->actingAs($this->salesUser, 'sanctum')->postJson('/api/test-drives', [
            'vehicleId' => $this->availableVehicle->id,
            'customerId' => $this->customer->id,
            'scheduledDate' => $conflictTime->toIso8601String(),
            'driverLicenseNo' => 'SIM-327101230495',
            'bookingSource' => 'OFFLINE_WALKIN',
        ]);
        $resConflict->assertStatus(409);

        // Percobaan reschedule sesi 2 ke jam 11:00 (hanya 1 jam dari sesi 1) -> Ditolak 409
        $rescheduleConflict = $this->actingAs($this->salesUser, 'sanctum')->patchJson("/api/test-drives/{$testDrive2Id}/status", [
            'status' => 'RESCHEDULED',
            'rescheduledDate' => $firstSessionTime->copy()->addHour()->toIso8601String(),
            'salesNotes' => 'Mencoba pindah ke jam 11',
        ]);
        $rescheduleConflict->assertStatus(409);

        // Reschedule sesi 2 ke jadwal yang aman (jam 16:00) -> Berhasil 200
        $validReschedule = $this->actingAs($this->salesUser, 'sanctum')->patchJson("/api/test-drives/{$testDrive2Id}/status", [
            'status' => 'RESCHEDULED',
            'rescheduledDate' => $firstSessionTime->copy()->addHours(6)->toIso8601String(),
            'salesNotes' => 'Pelanggan minta undur jam 4 sore',
        ]);
        $validReschedule->assertStatus(200)
            ->assertJsonPath('data.status', 'RESCHEDULED');
    }

    /**
     * AC-02: Mandatory SIM A License (min 10 digit).
     */
    public function test_mandatory_sim_a_license_validation(): void
    {
        $scheduledTime = Carbon::now()->addDays(2)->setHour(14)->setMinute(0)->setSecond(0);

        // SIM A kosong -> 422
        $resEmpty = $this->actingAs($this->salesUser, 'sanctum')->postJson('/api/test-drives', [
            'vehicleId' => $this->availableVehicle->id,
            'customerId' => $this->customer->id,
            'scheduledDate' => $scheduledTime->toIso8601String(),
            'driverLicenseNo' => '',
        ]);
        $resEmpty->assertStatus(422)
            ->assertJsonValidationErrors(['driverLicenseNo']);

        // SIM A kurang dari 10 karakter -> 422
        $resShort = $this->actingAs($this->salesUser, 'sanctum')->postJson('/api/test-drives', [
            'vehicleId' => $this->availableVehicle->id,
            'customerId' => $this->customer->id,
            'scheduledDate' => $scheduledTime->toIso8601String(),
            'driverLicenseNo' => '12345678', // 8 chars
        ]);
        $resShort->assertStatus(422)
            ->assertJsonValidationErrors(['driverLicenseNo']);
    }

    /**
     * AC-03: Unit wajib AVAILABLE untuk reservasi baru.
     */
    public function test_vehicle_availability_guard(): void
    {
        $scheduledTime = Carbon::now()->addDays(2)->setHour(10)->setMinute(0)->setSecond(0);

        // Mencoba reservasi unit berstatus RESERVED -> 409 Conflict
        $res = $this->actingAs($this->salesUser, 'sanctum')->postJson('/api/test-drives', [
            'vehicleId' => $this->reservedVehicle->id,
            'customerId' => $this->customer->id,
            'scheduledDate' => $scheduledTime->toIso8601String(),
            'driverLicenseNo' => 'SIM-327101230495',
            'bookingSource' => 'OFFLINE_WALKIN',
        ]);

        $res->assertStatus(409);
    }

    /**
     * AC-04: Klaim janji temu pool publik oleh sales.
     */
    public function test_sales_pool_listing_and_claim(): void
    {
        $scheduledTime = Carbon::now()->addDays(2)->setHour(16)->setMinute(0)->setSecond(0);

        // Buat test drive dari pelanggan online/pool tanpa sales
        $testDrive = TestDrive::create([
            'customer_id' => $this->customer->id,
            'vehicle_id' => $this->availableVehicle->id,
            'assigned_sales_id' => null,
            'scheduled_date' => $scheduledTime,
            'status' => 'REQUESTED',
            'booking_source' => 'CUSTOMER_SELF',
            'driver_license_no' => 'SIM-327101230495',
        ]);

        // Sales melihat daftar: pastikan tiket pool muncul di index
        $indexRes = $this->actingAs($this->salesUser, 'sanctum')->getJson('/api/test-drives');
        $indexRes->assertStatus(200);
        $ids = collect($indexRes->json('data'))->pluck('id')->all();
        $this->assertContains($testDrive->id, $ids);

        // Sales mengklaim janji temu tersebut
        $claimRes = $this->actingAs($this->salesUser, 'sanctum')->patchJson("/api/test-drives/{$testDrive->id}/claim");
        $claimRes->assertStatus(200)
            ->assertJsonPath('data.status', 'CONFIRMED');

        $this->assertDatabaseHas('test_drives', [
            'id' => $testDrive->id,
            'status' => 'CONFIRMED',
            'assigned_sales_id' => $this->salesUser->id,
            'claimed_by_id' => $this->salesUser->id,
        ]);
    }

    /**
     * AC-05: Accurate Odometer Tracking & Asset Isolation (KM Akhir < KM Awal ditolak, Insiden Rusak -> INACTIVE).
     */
    public function test_odometer_tracking_and_incident_isolation(): void
    {
        $scheduledTime = Carbon::now()->addDays(1)->setHour(11)->setMinute(0)->setSecond(0);

        $testDrive = TestDrive::create([
            'customer_id' => $this->customer->id,
            'vehicle_id' => $this->availableVehicle->id,
            'assigned_sales_id' => $this->salesUser->id,
            'scheduled_date' => $scheduledTime,
            'status' => 'CONFIRMED',
            'booking_source' => 'OFFLINE_WALKIN',
            'driver_license_no' => 'SIM-327101230495',
        ]);

        // 1. Mulai sesi dengan KM awal 50.000
        $startRes = $this->actingAs($this->salesUser, 'sanctum')->postJson("/api/test-drives/{$testDrive->id}/start-session", [
            'startOdometer' => 50000,
            'preInspectionNotes' => 'Body mulus tanpa lecet',
        ]);
        $startRes->assertStatus(200)
            ->assertJsonPath('data.status', 'IN_PROGRESS');

        $this->assertDatabaseHas('test_drives', [
            'id' => $testDrive->id,
            'status' => 'IN_PROGRESS',
            'start_odometer' => 50000,
        ]);

        // 2. Coba selesaikan dengan KM akhir 49.900 (< KM awal 50.000) -> Wajib 422
        $invalidOdoRes = $this->actingAs($this->salesUser, 'sanctum')->postJson("/api/test-drives/{$testDrive->id}/complete-session", [
            'endOdometer' => 49900,
            'postConditionStatus' => 'AMAN_NORMAL',
        ]);
        $invalidOdoRes->assertStatus(422)
            ->assertJsonValidationErrors(['endOdometer']);

        // 3. Selesaikan dengan KM akhir 50.020 dan INSIDEN_RUSAK -> 200 OK
        $completeRes = $this->actingAs($this->salesUser, 'sanctum')->postJson("/api/test-drives/{$testDrive->id}/complete-session", [
            'endOdometer' => 50020,
            'postConditionStatus' => 'INSIDEN_RUSAK',
            'incidentNotes' => 'Bumper depan membentur trotoar saat manuver putar balik',
            'customerFeedback' => 'Mesin responsif namun rem kurang pakem',
        ]);
        $completeRes->assertStatus(200)
            ->assertJsonPath('data.status', 'COMPLETED')
            ->assertJsonPath('data.post_condition_status', 'INSIDEN_RUSAK');

        $this->assertDatabaseHas('test_drives', [
            'id' => $testDrive->id,
            'status' => 'COMPLETED',
            'start_odometer' => 50000,
            'end_odometer' => 50020,
            'post_condition_status' => 'INSIDEN_RUSAK',
        ]);

        // Pastikan armada kendaraan terisolasi menjadi INACTIVE dan odometernya diperbarui
        $this->availableVehicle->refresh();
        $this->assertEquals('INACTIVE', $this->availableVehicle->status);
        $this->assertEquals(50020, $this->availableVehicle->odometer);
    }
}
