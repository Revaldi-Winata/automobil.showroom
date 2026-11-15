<?php

namespace Tests\Feature;

use Tests\TestCase;
use App\Models\User;
use App\Models\Customer;
use App\Models\Vehicle;
use App\Models\Brand;
use App\Models\VehicleModel;
use App\Models\VehicleVariant;
use App\Models\TestDrive;
use App\Models\SalesOrder;
use App\Models\Booking;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Carbon;

class FourModulesIntegrationTest extends TestCase
{
    use DatabaseTransactions;

    protected User $admin;
    protected User $sales;
    protected Customer $customer;
    protected Vehicle $vehicle;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::factory()->create([
            'role' => 'ADMIN',
            'is_active' => true,
        ]);

        $this->sales = User::factory()->create([
            'role' => 'SALES',
            'is_active' => true,
        ]);

        $brand = Brand::first() ?? Brand::create(['name' => 'Brand Test ' . uniqid()]);
        $model = VehicleModel::first() ?? VehicleModel::create(['brand_id' => $brand->id, 'name' => 'Model Test ' . uniqid(), 'category' => 'MPV']);
        $variant = VehicleVariant::first() ?? VehicleVariant::create([
            'model_id' => $model->id,
            'name' => 'Variant Test ' . uniqid(),
            'year' => 2024,
            'transmission' => 'AUTOMATIC',
            'fuel_type' => 'HYBRID',
            'base_price' => 600000000,
        ]);

        $this->vehicle = Vehicle::create([
            'vin' => 'MHFTEST' . rand(1000000000, 9999999999),
            'engine_number' => 'ENG' . rand(1000000, 9999999),
            'variant_id' => $variant->id,
            'color' => 'White Pearl',
            'manufacture_year' => 2024,
            'status' => 'AVAILABLE',
            'odometer' => 500,
            'plate_number' => 'B ' . rand(1000, 9999) . ' TST',
            'price' => 620000000,
        ]);

        $uniq = uniqid();
        $this->customer = Customer::create([
            'full_name' => 'Budi Walkin ' . $uniq,
            'phone' => '08' . rand(1000000000, 9999999999),
            'email' => 'budi.' . $uniq . '@example.com',
            'type' => 'INDIVIDUAL',
        ]);
    }

    public function test_sales_offline_can_claim_pool_appointment(): void
    {
        $testDrive = TestDrive::create([
            'customer_id' => $this->customer->id,
            'vehicle_id' => $this->vehicle->id,
            'scheduled_date' => Carbon::now()->addDay(),
            'status' => 'CONFIRMED',
            'booking_source' => 'ONLINE_WEBSITE',
            'assigned_sales_id' => null,
        ]);

        $response = $this->actingAs($this->sales, 'sanctum')
            ->patchJson("/api/test-drives/{$testDrive->id}/claim");

        $response->assertStatus(200);
        $this->assertDatabaseHas('test_drives', [
            'id' => $testDrive->id,
            'assigned_sales_id' => $this->sales->id,
            'claimed_by_id' => $this->sales->id,
        ]);
    }

    public function test_start_and_complete_test_drive_session_with_incident(): void
    {
        $testDrive = TestDrive::create([
            'customer_id' => $this->customer->id,
            'vehicle_id' => $this->vehicle->id,
            'scheduled_date' => Carbon::now()->addHour(),
            'status' => 'CONFIRMED',
            'booking_source' => 'OFFLINE_WALKIN',
            'assigned_sales_id' => $this->sales->id,
        ]);

        // 1. Start Session
        $startResponse = $this->actingAs($this->sales, 'sanctum')
            ->postJson("/api/test-drives/{$testDrive->id}/start-session", [
                'startOdometer' => 500,
                'preInspectionNotes' => 'Unit bersih, bahan bakar penuh',
            ]);

        $startResponse->assertStatus(200);
        $this->assertDatabaseHas('test_drives', [
            'id' => $testDrive->id,
            'status' => 'IN_PROGRESS',
            'start_odometer' => 500,
        ]);

        // 2. Complete Session with Incident
        $completeResponse = $this->actingAs($this->sales, 'sanctum')
            ->postJson("/api/test-drives/{$testDrive->id}/complete-session", [
                'endOdometer' => 515,
                'postConditionStatus' => 'INSIDEN_RUSAK',
                'incidentNotes' => 'Baret bumper depan terserempet portal',
            ]);

        $completeResponse->assertStatus(200);
        $this->assertDatabaseHas('test_drives', [
            'id' => $testDrive->id,
            'status' => 'COMPLETED',
            'end_odometer' => 515,
            'post_condition_status' => 'INSIDEN_RUSAK',
        ]);

        // Vehicle mileage should be updated and marked INACTIVE (isolated from showroom pool) due to incident
        $this->vehicle->refresh();
        $this->assertEquals(515, $this->vehicle->odometer);
        $this->assertEquals('INACTIVE', $this->vehicle->status);
    }

    public function test_customer_registration_auto_links_existing_walkin_data(): void
    {
        $response = $this->postJson('/api/auth/register', [
            'fullName' => $this->customer->full_name,
            'email' => $this->customer->email,
            'phone' => $this->customer->phone,
            'password' => 'Password123!',
            'password_confirmation' => 'Password123!',
        ]);

        $response->assertStatus(201);
        $newUser = User::where('email', $this->customer->email)->first();
        $this->assertNotNull($newUser);

        $this->customer->refresh();
        $this->assertEquals($newUser->id, $this->customer->user_id);
    }
}

