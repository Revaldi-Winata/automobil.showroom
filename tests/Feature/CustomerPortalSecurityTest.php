<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\Brand;
use App\Models\Customer;
use App\Models\FinancingApplication;
use App\Models\LeasingProvider;
use App\Models\Payment;
use App\Models\SalesOrder;
use App\Models\ServiceReminder;
use App\Models\ServiceReservation;
use App\Models\TestDrive;
use App\Models\TradeInRecord;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\VehicleHandover;
use App\Models\VehicleModel;
use App\Models\VehicleVariant;
use App\Models\Warranty;
use App\Models\WebChatRoom;
use App\Models\WorkOrder;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CustomerPortalSecurityTest extends TestCase
{
    use DatabaseTransactions;

    private User $customerUserA;
    private Customer $customerA;
    private User $customerUserB;
    private Customer $customerB;
    private Vehicle $vehicleA;
    private Vehicle $vehicleB;

    protected function setUp(): void
    {
        parent::setUp();

        $suffix = Str::random(6);
        $this->customerUserA = User::create([
            'full_name' => 'Pelanggan A',
            'email' => "customera.{$suffix}@example.com",
            'password' => bcrypt('password'),
            'phone' => '081111' . rand(100000, 999999),
            'role' => 'CUSTOMER',
            'is_active' => true,
        ]);
        $this->customerA = Customer::create([
            'user_id' => $this->customerUserA->id,
            'full_name' => 'Pelanggan A',
            'phone' => $this->customerUserA->phone,
            'email' => $this->customerUserA->email,
            'classification' => 'INDIVIDUAL_REGULAR',
        ]);

        $this->customerUserB = User::create([
            'full_name' => 'Pelanggan B',
            'email' => "customerb.{$suffix}@example.com",
            'password' => bcrypt('password'),
            'phone' => '082222' . rand(100000, 999999),
            'role' => 'CUSTOMER',
            'is_active' => true,
        ]);
        $this->customerB = Customer::create([
            'user_id' => $this->customerUserB->id,
            'full_name' => 'Pelanggan B',
            'phone' => $this->customerUserB->phone,
            'email' => $this->customerUserB->email,
            'classification' => 'INDIVIDUAL_REGULAR',
        ]);

        $brand = Brand::firstOrCreate(['name' => 'Toyota']);
        $model = VehicleModel::firstOrCreate(['brand_id' => $brand->id, 'name' => 'Avanza'], ['category' => 'MPV']);
        $variant = VehicleVariant::firstOrCreate(
            ['model_id' => $model->id, 'name' => '1.5 G CVT'],
            [
                'year' => 2023,
                'transmission' => 'AUTOMATIC',
                'fuel_type' => 'PETROL',
                'engine_capacity' => 1496,
                'seat_capacity' => 7,
                'base_price' => 240000000,
            ]
        );

        $this->vehicleA = Vehicle::create([
            'variant_id' => $variant->id,
            'vin' => 'VINA' . Str::upper(Str::random(10)),
            'engine_number' => 'ENGA' . Str::upper(Str::random(6)),
            'plate_number' => 'B ' . rand(1000, 9999) . ' AA',
            'color' => 'Putih',
            'manufacture_year' => 2023,
            'odometer' => 12000,
            'price' => 240000000,
            'status' => 'AVAILABLE',
        ]);

        $this->vehicleB = Vehicle::create([
            'variant_id' => $variant->id,
            'vin' => 'VINB' . Str::upper(Str::random(10)),
            'engine_number' => 'ENGB' . Str::upper(Str::random(6)),
            'plate_number' => 'B ' . rand(1000, 9999) . ' BB',
            'color' => 'Hitam',
            'manufacture_year' => 2024,
            'odometer' => 5000,
            'price' => 255000000,
            'status' => 'AVAILABLE',
        ]);
    }

    public function test_cross_customer_isolation_across_endpoints(): void
    {
        $orderA = SalesOrder::create([
            'order_number' => 'SPK-TEST-A001',
            'customer_id' => $this->customerA->id,
            'vehicle_id' => $this->vehicleA->id,
            'channel_source' => 'ONLINE',
            'vehicle_price' => 240000000,
            'total_order_price' => 240000000,
            'total_paid_amount' => 50000000,
            'outstanding_balance' => 190000000,
            'status' => 'CONFIRMED',
        ]);

        $orderB = SalesOrder::create([
            'order_number' => 'SPK-TEST-B001',
            'customer_id' => $this->customerB->id,
            'vehicle_id' => $this->vehicleB->id,
            'channel_source' => 'ONLINE',
            'vehicle_price' => 255000000,
            'total_order_price' => 255000000,
            'total_paid_amount' => 255000000,
            'outstanding_balance' => 0,
            'status' => 'PAID',
        ]);

        $provider = LeasingProvider::firstOrCreate(
            ['name' => 'BCA Finance'],
            ['code' => 'BCAF', 'is_active' => true]
        );

        $finA = FinancingApplication::create([
            'sales_order_id' => $orderA->id,
            'leasing_provider_id' => $provider->id,
            'leasing_provider_name' => 'BCA Finance',
            'down_payment' => 50000000,
            'financed_amount' => 190000000,
            'tenor_months' => 36,
            'annual_interest_rate' => 6.5,
            'estimated_monthly_cost' => 6300000,
            'status' => 'SUBMITTED',
        ]);

        $finB = FinancingApplication::create([
            'sales_order_id' => $orderB->id,
            'leasing_provider_id' => $provider->id,
            'leasing_provider_name' => 'BCA Finance',
            'down_payment' => 55000000,
            'financed_amount' => 200000000,
            'tenor_months' => 48,
            'annual_interest_rate' => 7.0,
            'estimated_monthly_cost' => 5300000,
            'status' => 'APPROVED',
        ]);

        $warrantyA = Warranty::create([
            'vehicle_id' => $this->vehicleA->id,
            'warranty_code' => 'WAR-TEST-A01',
            'duration_months' => 36,
            'max_mileage' => 100000,
            'start_date' => now()->subMonth(),
            'end_date' => now()->addMonths(35),
            'status' => 'ACTIVE',
        ]);

        $warrantyB = Warranty::create([
            'vehicle_id' => $this->vehicleB->id,
            'warranty_code' => 'WAR-TEST-B01',
            'duration_months' => 36,
            'max_mileage' => 100000,
            'start_date' => now()->subMonth(),
            'end_date' => now()->addMonths(35),
            'status' => 'ACTIVE',
        ]);

        $woB = WorkOrder::create([
            'order_number' => 'WO-TEST-B001',
            'customer_id' => $this->customerB->id,
            'vehicle_id' => $this->vehicleB->id,
            'service_type' => 'AFTERSALES_SHOWROOM',
            'scheduled_date' => now(),
            'current_mileage' => 15000,
            'customer_complaint' => 'Ganti oli berkala',
            'status' => 'IN_PROGRESS',
            'labor_cost' => 250000,
            'parts_cost' => 350000,
            'total_cost' => 600000,
        ]);

        $payA = Payment::create([
            'payment_number' => 'PAY-TEST-A001',
            'transaction_category' => 'SALES',
            'sales_order_id' => $orderA->id,
            'amount' => 50000000,
            'payment_type' => 'DOWN_PAYMENT',
            'payment_method' => 'BANK_TRANSFER',
            'status' => 'VERIFIED',
            'is_active' => true,
            'paid_at' => now(),
        ]);

        $payB = Payment::create([
            'payment_number' => 'PAY-TEST-B001',
            'transaction_category' => 'SALES',
            'sales_order_id' => $orderB->id,
            'amount' => 255000000,
            'payment_type' => 'SETTLEMENT',
            'payment_method' => 'BANK_TRANSFER',
            'status' => 'VERIFIED',
            'is_active' => true,
            'paid_at' => now(),
        ]);

        Sanctum::actingAs($this->customerUserA);

        $this->getJson("/api/sales/orders/{$orderB->id}")->assertStatus(403);
        $this->getJson("/api/financing/applications/{$finB->id}")->assertStatus(403);
        $this->getJson("/api/after-sales/warranties/{$warrantyB->id}")->assertStatus(403);
        $this->getJson("/api/workshop/work-orders/{$woB->id}")->assertStatus(403);
        $this->getJson("/api/payments/{$payB->id}")->assertStatus(403);
        $this->getJson("/api/payments/{$payB->id}/receipt")->assertStatus(403);

        $paymentsRes = $this->getJson('/api/payments')->assertStatus(200);
        $this->assertCount(1, $paymentsRes->json('data.items'));
        $this->assertEquals($payA->id, $paymentsRes->json('data.items.0.id'));

        $finRes = $this->getJson('/api/financing/applications')->assertStatus(200);
        $this->assertCount(1, $finRes->json('data.items'));
        $this->assertEquals($finA->id, $finRes->json('data.items.0.id'));

        $warRes = $this->getJson('/api/after-sales/warranties')->assertStatus(200);
        $this->assertCount(1, $warRes->json('data'));
        $this->assertEquals($warrantyA->id, $warRes->json('data.0.id'));
    }

    public function test_customer_web_chat_creates_open_room_and_handles_closed_room(): void
    {
        Sanctum::actingAs($this->customerUserA);

        $sendRes = $this->postJson('/api/customer/web-chat/messages', [
            'message' => 'Halo sales, apakah unit Avanza masih tersedia?',
            'vehicleId' => $this->vehicleA->id,
        ])->assertStatus(201);

        $roomId = $sendRes->json('data.roomId');
        $this->assertNotNull($roomId);

        $room = WebChatRoom::find($roomId);
        $this->assertEquals($this->customerUserA->id, $room->user_id);
        $this->assertEquals($this->customerA->id, $room->customer_id);
        $this->assertEquals('OPEN', $room->status);

        $room->update(['status' => 'CLOSED']);

        $this->postJson('/api/customer/web-chat/messages', [
            'roomId' => $roomId,
            'message' => 'Pesan ke room tertutup',
        ])->assertStatus(409);

        $newSessionRes = $this->postJson('/api/customer/web-chat/messages', [
            'message' => 'Mulai sesi baru untuk konsultasi kredit.',
        ])->assertStatus(201);

        $this->assertNotEquals($roomId, $newSessionRes->json('data.roomId'));
    }

    public function test_customer_can_cancel_own_active_booking_but_cannot_cancel_completed(): void
    {
        $booking = Booking::create([
            'booking_number' => 'BKG-TEST-A001',
            'vehicle_id' => $this->vehicleA->id,
            'customer_id' => $this->customerA->id,
            'booking_fee' => 5000000,
            'status' => 'PENDING',
            'expires_at' => now()->addDays(3),
        ]);

        Sanctum::actingAs($this->customerUserB);
        $this->patchJson("/api/sales/bookings/{$booking->id}/cancel")->assertStatus(403);

        Sanctum::actingAs($this->customerUserA);
        $this->patchJson("/api/sales/bookings/{$booking->id}/cancel")
            ->assertStatus(200)
            ->assertJsonPath('data.status', 'CANCELLED');

        $this->patchJson("/api/sales/bookings/{$booking->id}/cancel")
            ->assertStatus(422);
    }

    public function test_customer_test_drive_auto_scopes_customer_id_and_source(): void
    {
        Sanctum::actingAs($this->customerUserA);

        $res = $this->postJson('/api/test-drives', [
            'vehicleId' => $this->vehicleA->id,
            'customerId' => $this->customerB->id,
            'scheduledDate' => now()->addDays(2)->format('Y-m-d'),
            'scheduledTime' => '10:30',
            'notes' => 'Ingin test drive pagi',
        ])->assertStatus(201);

        $td = TestDrive::find($res->json('data.id'));
        $this->assertEquals($this->customerA->id, $td->customer_id);
        $this->assertEquals('CUSTOMER_SELF', $td->booking_source);
    }

    public function test_customer_trade_in_requires_active_own_sales_order(): void
    {
        $orderB = SalesOrder::create([
            'order_number' => 'SPK-TEST-B002',
            'customer_id' => $this->customerB->id,
            'vehicle_id' => $this->vehicleB->id,
            'channel_source' => 'ONLINE',
            'vehicle_price' => 255000000,
            'total_order_price' => 255000000,
            'total_paid_amount' => 50000000,
            'outstanding_balance' => 205000000,
            'status' => 'CONFIRMED',
        ]);

        $orderA = SalesOrder::create([
            'order_number' => 'SPK-TEST-A002',
            'customer_id' => $this->customerA->id,
            'vehicle_id' => $this->vehicleA->id,
            'channel_source' => 'ONLINE',
            'vehicle_price' => 240000000,
            'total_order_price' => 240000000,
            'total_paid_amount' => 40000000,
            'outstanding_balance' => 200000000,
            'status' => 'CONFIRMED',
        ]);

        Sanctum::actingAs($this->customerUserA);

        $this->postJson('/api/trade-in/request', [
            'salesOrderId' => $orderB->id,
            'vehicleBrand' => 'Honda',
            'vehicleModel' => 'Jazz',
            'manufactureYear' => 2019,
            'odometerReading' => 45000,
            'licensePlate' => 'B 9999 XYZ',
        ])->assertStatus(403);

        $this->postJson('/api/trade-in/request', [
            'salesOrderId' => $orderA->id,
            'vehicleBrand' => 'Honda',
            'vehicleModel' => 'Jazz',
            'manufactureYear' => 2019,
            'odometerReading' => 45000,
            'licensePlate' => 'B 9999 XYZ',
        ])->assertStatus(201);
    }

    public function test_service_reservation_validates_operating_hours_and_profile_update(): void
    {
        Sanctum::actingAs($this->customerUserA);

        $this->postJson('/api/service-reservations', [
            'vehicleId' => $this->vehicleA->id,
            'preferredDate' => now()->addDays(2)->format('Y-m-d'),
            'preferredTime' => '19:30',
            'complaint' => 'Servis berkala',
        ])->assertStatus(422);

        $this->postJson('/api/service-reservations', [
            'vehicleId' => $this->vehicleA->id,
            'preferredDate' => now()->addDays(2)->format('Y-m-d'),
            'preferredTime' => '10:00',
            'complaint' => 'Servis berkala 10.000 KM',
        ])->assertStatus(201);

        $this->putJson('/api/customer/profile', [
            'fullName' => 'Pelanggan A Updated',
            'phone' => '0812345abc',
        ])->assertStatus(422);

        $this->putJson('/api/customer/profile', [
            'fullName' => 'Pelanggan A Updated',
            'phone' => '081234567890',
            'city' => 'Jakarta Selatan',
        ])->assertStatus(200)
            ->assertJsonPath('data.fullName', 'Pelanggan A Updated');
    }
}
