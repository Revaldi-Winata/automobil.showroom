<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\Customer;
use App\Models\Lead;
use App\Models\Quotation;
use App\Models\TestDrive;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\VehicleVariant;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class BookingModuleTest extends TestCase
{
    use DatabaseTransactions;

    protected User $adminUser;
    protected User $salesUser;
    protected User $managerUser;
    protected User $customerUser;
    protected Customer $customer;
    protected Vehicle $availableVehicle;

    protected function setUp(): void
    {
        parent::setUp();

        $this->adminUser = User::where('email', 'admin@automobil.com')->firstOrFail();
        $this->salesUser = User::where('email', 'sales@automobil.com')->firstOrFail();
        $this->managerUser = User::where('email', 'sales.manager@automobil.com')->firstOrFail();
        $this->customerUser = User::where('email', 'customer@automobil.com')->firstOrFail();
        $this->customer = Customer::where('user_id', $this->customerUser->id)->firstOrFail();

        $variant = VehicleVariant::firstOrFail();
        $this->availableVehicle = Vehicle::create([
            'variant_id' => $variant->id,
            'vin' => 'BOOKVIN' . mt_rand(100000, 999999),
            'engine_number' => 'BENG' . mt_rand(100000, 999999),
            'plate_number' => 'B ' . mt_rand(1000, 9999) . ' BK',
            'color' => 'Pearl White',
            'odometer' => 15,
            'manufacture_year' => 2025,
            'price' => 450000000,
            'status' => 'AVAILABLE',
        ]);
    }

    public function test_create_booking_validation_boundaries_422(): void
    {
        $responseMinFee = $this->actingAs($this->salesUser)->postJson('/api/sales/bookings', [
            'vehicleId' => $this->availableVehicle->id,
            'customerId' => $this->customer->id,
            'bookingFee' => 500000,
        ]);

        $responseMinFee->assertStatus(422)
            ->assertJsonValidationErrors(['bookingFee']);

        $responsePastExpiry = $this->actingAs($this->salesUser)->postJson('/api/sales/bookings', [
            'vehicleId' => $this->availableVehicle->id,
            'customerId' => $this->customer->id,
            'bookingFee' => 5000000,
            'expiresAt' => now()->utc()->subDay()->toIso8601String(),
        ]);

        $responsePastExpiry->assertStatus(422)
            ->assertJsonValidationErrors(['expiresAt']);

        $responseTooLongExpiry = $this->actingAs($this->salesUser)->postJson('/api/sales/bookings', [
            'vehicleId' => $this->availableVehicle->id,
            'customerId' => $this->customer->id,
            'bookingFee' => 5000000,
            'expiresAt' => now()->utc()->addDays(31)->toIso8601String(),
        ]);

        $responseTooLongExpiry->assertStatus(422)
            ->assertJsonValidationErrors(['expiresAt']);

        $this->availableVehicle->refresh();
        $this->assertEquals('AVAILABLE', $this->availableVehicle->status);
    }

    public function test_create_booking_invalid_quotation_422(): void
    {
        $lead = Lead::create([
            'customer_id' => $this->customer->id,
            'interested_vehicle_id' => $this->availableVehicle->id,
            'assigned_sales_id' => $this->salesUser->id,
            'source' => 'WALK_IN',
            'status' => 'NEGOTIATION',
        ]);

        $rejectedQuotation = Quotation::create([
            'quotation_number' => 'QT-TEST-' . mt_rand(1000, 9999),
            'lead_id' => $lead->id,
            'vehicle_id' => $this->availableVehicle->id,
            'vehicle_price' => 450000000,
            'discount_amount' => 0,
            'estimated_trade_in' => 0,
            'net_quotation' => 450000000,
            'status' => 'REJECTED',
            'valid_until' => now()->utc()->addDays(7),
        ]);

        $response = $this->actingAs($this->salesUser)->postJson('/api/sales/bookings', [
            'vehicleId' => $this->availableVehicle->id,
            'customerId' => $this->customer->id,
            'quotationId' => $rejectedQuotation->id,
            'bookingFee' => 5000000,
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['quotationId']);
    }

    public function test_create_booking_happy_path_syncs_quotation_lead_and_test_drive_conflict(): void
    {
        $lead = Lead::create([
            'customer_id' => $this->customer->id,
            'interested_vehicle_id' => $this->availableVehicle->id,
            'assigned_sales_id' => $this->salesUser->id,
            'source' => 'WALK_IN',
            'status' => 'NEGOTIATION',
        ]);

        $quotation = Quotation::create([
            'quotation_number' => 'QT-TEST-' . mt_rand(1000, 9999),
            'lead_id' => $lead->id,
            'vehicle_id' => $this->availableVehicle->id,
            'vehicle_price' => 450000000,
            'discount_amount' => 5000000,
            'estimated_trade_in' => 0,
            'net_quotation' => 445000000,
            'status' => 'ISSUED',
            'valid_until' => now()->utc()->addDays(7),
        ]);

        $testDrive = TestDrive::create([
            'customer_id' => $this->customer->id,
            'vehicle_id' => $this->availableVehicle->id,
            'assigned_sales_id' => $this->salesUser->id,
            'scheduled_date' => now()->utc()->addDays(2),
            'status' => 'CONFIRMED',
            'driver_license_no' => 'SIM-123456789',
            'has_conflict_alert' => false,
        ]);

        $response = $this->actingAs($this->salesUser)->postJson('/api/sales/bookings', [
            'vehicleId' => $this->availableVehicle->id,
            'customerId' => $this->customer->id,
            'quotationId' => $quotation->id,
            'bookingFee' => 5000000,
            'expiresAt' => now()->utc()->addDays(7)->toIso8601String(),
        ]);

        $response->assertStatus(201);

        $this->availableVehicle->refresh();
        $quotation->refresh();
        $lead->refresh();
        $testDrive->refresh();

        $this->assertEquals('RESERVED', $this->availableVehicle->status);
        $this->assertEquals('ACCEPTED', $quotation->status);
        $this->assertEquals('BOOKING', $lead->status);
        $this->assertTrue((bool) $testDrive->has_conflict_alert);
    }

    public function test_create_booking_conflict_409_when_vehicle_already_reserved(): void
    {
        $this->actingAs($this->salesUser)->postJson('/api/sales/bookings', [
            'vehicleId' => $this->availableVehicle->id,
            'customerId' => $this->customer->id,
            'bookingFee' => 5000000,
        ])->assertStatus(201);

        $conflictResponse = $this->actingAs($this->salesUser)->postJson('/api/sales/bookings', [
            'vehicleId' => $this->availableVehicle->id,
            'customerId' => $this->customer->id,
            'bookingFee' => 5000000,
        ]);

        $conflictResponse->assertStatus(409);
    }

    public function test_cancel_booking_rollbacks_vehicle_and_lead_and_rejects_duplicate_cancel(): void
    {
        $lead = Lead::create([
            'customer_id' => $this->customer->id,
            'interested_vehicle_id' => $this->availableVehicle->id,
            'assigned_sales_id' => $this->salesUser->id,
            'source' => 'WALK_IN',
            'status' => 'NEGOTIATION',
        ]);

        $createRes = $this->actingAs($this->salesUser)->postJson('/api/sales/bookings', [
            'vehicleId' => $this->availableVehicle->id,
            'customerId' => $this->customer->id,
            'bookingFee' => 5000000,
        ])->assertStatus(201);

        $bookingId = $createRes->json('data.id');
        $lead->refresh();
        $this->assertEquals('BOOKING', $lead->status);

        $cancelRes = $this->actingAs($this->salesUser)->patchJson("/api/sales/bookings/{$bookingId}/cancel", [
            'reason' => 'Customer berubah pikiran',
        ]);

        $cancelRes->assertStatus(200);

        $this->availableVehicle->refresh();
        $lead->refresh();
        $this->assertEquals('AVAILABLE', $this->availableVehicle->status);
        $this->assertEquals('NEGOTIATION', $lead->status);

        $this->actingAs($this->salesUser)->patchJson("/api/sales/bookings/{$bookingId}/cancel")
            ->assertStatus(409);
    }

    public function test_release_expired_bookings_updates_vehicle_lead_and_expired_quotation(): void
    {
        $lead = Lead::create([
            'customer_id' => $this->customer->id,
            'interested_vehicle_id' => $this->availableVehicle->id,
            'assigned_sales_id' => $this->salesUser->id,
            'source' => 'WALK_IN',
            'status' => 'BOOKING',
        ]);

        $quotation = Quotation::create([
            'quotation_number' => 'QT-EXP-' . mt_rand(1000, 9999),
            'lead_id' => $lead->id,
            'vehicle_id' => $this->availableVehicle->id,
            'vehicle_price' => 450000000,
            'discount_amount' => 0,
            'estimated_trade_in' => 0,
            'net_quotation' => 450000000,
            'status' => 'ACCEPTED',
            'valid_until' => now()->utc()->subDay(),
        ]);

        $this->availableVehicle->update(['status' => 'RESERVED']);

        $booking = Booking::create([
            'booking_number' => 'BK-EXP-' . mt_rand(1000, 9999),
            'customer_id' => $this->customer->id,
            'vehicle_id' => $this->availableVehicle->id,
            'quotation_id' => $quotation->id,
            'booking_fee' => 5000000,
            'booking_date' => now()->utc()->subDays(8),
            'expires_at' => now()->utc()->subHour(),
            'status' => 'CONFIRMED',
        ]);

        $response = $this->actingAs($this->managerUser)->postJson('/api/sales/bookings/release-expired');

        $response->assertStatus(200);

        $booking->refresh();
        $this->availableVehicle->refresh();
        $lead->refresh();
        $quotation->refresh();

        $this->assertEquals('EXPIRED', $booking->status);
        $this->assertEquals('AVAILABLE', $this->availableVehicle->status);
        $this->assertEquals('NEGOTIATION', $lead->status);
        $this->assertEquals('EXPIRED', $quotation->status);
    }

    public function test_sales_cannot_release_expired_bookings_403(): void
    {
        $this->actingAs($this->salesUser)
            ->postJson('/api/sales/bookings/release-expired')
            ->assertStatus(403);
    }

    public function test_customer_ownership_isolation_for_view_and_cancel(): void
    {
        $otherUser = User::create([
            'full_name' => 'Other Customer',
            'email' => 'other.customer.' . mt_rand(1000, 9999) . '@example.com',
            'password' => Hash::make('password123'),
            'role' => 'CUSTOMER',
            'phone' => '081299998888',
            'is_active' => true,
        ]);

        $otherCustomer = Customer::create([
            'user_id' => $otherUser->id,
            'full_name' => 'Other Customer',
            'phone' => '081299998888',
            'email' => $otherUser->email,
            'classification' => 'INDIVIDUAL_REGULAR',
        ]);

        $otherBooking = Booking::create([
            'booking_number' => 'BK-OWN-' . mt_rand(1000, 9999),
            'customer_id' => $otherCustomer->id,
            'vehicle_id' => $this->availableVehicle->id,
            'booking_fee' => 5000000,
            'booking_date' => now()->utc(),
            'expires_at' => now()->utc()->addDays(7),
            'status' => 'CONFIRMED',
        ]);

        $listResponse = $this->actingAs($this->customerUser)->getJson('/api/sales/bookings');
        $listResponse->assertStatus(200);
        $ids = collect($listResponse->json('data'))->pluck('id')->all();
        $this->assertNotContains($otherBooking->id, $ids);

        $this->actingAs($this->customerUser)
            ->patchJson("/api/sales/bookings/{$otherBooking->id}/cancel")
            ->assertStatus(403);
    }
}
