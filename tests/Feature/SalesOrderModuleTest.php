<?php

namespace Tests\Feature;

use App\Models\AuditLog;
use App\Models\Booking;
use App\Models\Customer;
use App\Models\Lead;
use App\Models\SalesOrder;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\VehicleStatusHistory;
use App\Models\VehicleVariant;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class SalesOrderModuleTest extends TestCase
{
    use DatabaseTransactions;

    protected User $adminUser;
    protected User $salesUser;
    protected User $managerUser;
    protected User $financeUser;
    protected User $customerUser;
    protected User $otherCustomerUser;
    protected Customer $customer;
    protected Customer $otherCustomer;
    protected Vehicle $reservedVehicle;

    protected function setUp(): void
    {
        parent::setUp();

        $this->adminUser = User::where('email', 'admin@automobil.com')->firstOrFail();
        $this->salesUser = User::where('email', 'sales@automobil.com')->firstOrFail();
        $this->managerUser = User::where('email', 'sales.manager@automobil.com')->firstOrFail();
        $this->financeUser = User::where('email', 'finance@automobil.com')->first()
            ?? User::create([
                'full_name' => 'Finance Test',
                'email' => 'finance.test@automobil.com',
                'password' => Hash::make('password'),
                'role' => 'FINANCE_STAFF',
                'is_active' => true,
            ]);

        $this->customerUser = User::where('email', 'customer@automobil.com')->firstOrFail();
        $this->customer = Customer::where('user_id', $this->customerUser->id)->firstOrFail();

        $this->otherCustomerUser = User::create([
            'full_name' => 'Other Customer',
            'email' => 'other.customer.' . mt_rand(1000, 9999) . '@automobil.com',
            'password' => Hash::make('password'),
            'role' => 'CUSTOMER',
            'is_active' => true,
        ]);

        $this->otherCustomer = Customer::create([
            'user_id' => $this->otherCustomerUser->id,
            'full_name' => 'Other Customer',
            'phone' => '0812' . mt_rand(10000000, 99999999),
            'email' => $this->otherCustomerUser->email,
        ]);

        $variant = VehicleVariant::firstOrFail();
        $this->reservedVehicle = Vehicle::create([
            'variant_id' => $variant->id,
            'vin' => 'SPKVIN' . mt_rand(100000, 999999),
            'engine_number' => 'SPKENG' . mt_rand(100000, 999999),
            'plate_number' => 'B ' . mt_rand(1000, 9999) . ' SP',
            'color' => 'Jet Black',
            'odometer' => 10,
            'manufacture_year' => 2025,
            'price' => 500000000,
            'status' => 'RESERVED',
        ]);
    }

    protected function createBookingForTest(string $status = 'CONFIRMED', ?Customer $customer = null): Booking
    {
        $cust = $customer ?? $this->customer;

        return Booking::create([
            'booking_number' => 'BK-TEST-' . mt_rand(10000, 99999),
            'customer_id' => $cust->id,
            'vehicle_id' => $this->reservedVehicle->id,
            'booking_fee' => 5000000,
            'booking_date' => now(),
            'expires_at' => now()->addDays(7),
            'status' => $status,
        ]);
    }

    protected function createSalesOrderForTest(string $status = 'CONFIRMED', ?Customer $customer = null): SalesOrder
    {
        $cust = $customer ?? $this->customer;
        $booking = $this->createBookingForTest('CONVERTED_TO_ORDER', $cust);

        return SalesOrder::create([
            'order_number' => 'SO-' . now()->format('Ymd') . '-' . mt_rand(1000, 9999),
            'customer_id' => $cust->id,
            'vehicle_id' => $this->reservedVehicle->id,
            'sales_id' => $this->salesUser->id,
            'offline_sales_id' => $this->salesUser->id,
            'channel_source' => 'OFFLINE_WALKIN',
            'commission_rate' => 1.0,
            'commission_total' => 5000000,
            'commission_online_percent' => 0,
            'commission_offline_percent' => 100,
            'commission_online_amount' => 0,
            'commission_offline_amount' => 5000000,
            'commission_status' => 'PENDING',
            'booking_id' => $booking->id,
            'vehicle_price' => 500000000,
            'discount_applied' => 0,
            'trade_in_allowance' => 0,
            'booking_fee_credit' => 5000000,
            'additional_costs' => 0,
            'total_order_price' => 500000000,
            'total_paid_amount' => 5000000,
            'outstanding_balance' => 495000000,
            'status' => $status,
            'order_date' => now(),
        ]);
    }

    public function test_rbac_blocks_sales_and_customer_from_updating_order_status_403(): void
    {
        $order = $this->createSalesOrderForTest('CONFIRMED');

        $this->actingAs($this->salesUser)
            ->patchJson("/api/sales/orders/{$order->id}/status", [
                'status' => 'PAID',
            ])
            ->assertStatus(403);

        $this->actingAs($this->customerUser)
            ->patchJson("/api/sales/orders/{$order->id}/status", [
                'status' => 'PAID',
            ])
            ->assertStatus(403);
    }

    public function test_customer_idor_protection_on_sales_order_detail_403(): void
    {
        $ownOrder = $this->createSalesOrderForTest('CONFIRMED', $this->customer);
        $otherOrder = $this->createSalesOrderForTest('CONFIRMED', $this->otherCustomer);

        $this->actingAs($this->customerUser)
            ->getJson("/api/sales/orders/{$ownOrder->id}")
            ->assertStatus(200)
            ->assertJsonPath('data.id', $ownOrder->id);

        $this->actingAs($this->customerUser)
            ->getJson("/api/sales/orders/{$otherOrder->id}")
            ->assertStatus(403)
            ->assertJsonPath('statusCode', 403);
    }

    public function test_create_sales_order_rejects_converted_or_cancelled_booking_422(): void
    {
        $convertedBooking = $this->createBookingForTest('CONVERTED_TO_ORDER');
        $cancelledBooking = $this->createBookingForTest('CANCELLED');

        $this->actingAs($this->salesUser)
            ->postJson('/api/sales/orders', [
                'bookingId' => $convertedBooking->id,
            ])
            ->assertStatus(422);

        $this->actingAs($this->salesUser)
            ->postJson('/api/sales/orders', [
                'bookingId' => $cancelledBooking->id,
            ])
            ->assertStatus(422);
    }

    public function test_create_sales_order_records_audit_log_with_order_notes(): void
    {
        $booking = $this->createBookingForTest('CONFIRMED');

        $response = $this->actingAs($this->salesUser)
            ->postJson('/api/sales/orders', [
                'bookingId' => $booking->id,
                'additionalCosts' => 2500000,
                'orderNotes' => 'Tambahan kaca film premium',
            ]);

        $response->assertStatus(201)
            ->assertJsonPath('data.status', 'CONFIRMED');

        $orderId = $response->json('data.id');
        $booking->refresh();
        $this->assertEquals('CONVERTED_TO_ORDER', $booking->status);

        $audit = AuditLog::where('action', 'CREATE_SALES_ORDER')
            ->where('record_id', $orderId)
            ->first();

        $this->assertNotNull($audit);
        $this->assertStringContainsString('Tambahan kaca film premium', $audit->payload);
    }

    public function test_final_status_and_transition_matrix_guard_422(): void
    {
        $deliveredOrder = $this->createSalesOrderForTest('DELIVERED');
        $cancelledOrder = $this->createSalesOrderForTest('CANCELLED');
        $draftOrder = $this->createSalesOrderForTest('DRAFT');
        $paidOrder = $this->createSalesOrderForTest('PAID');

        // Final states cannot transition
        $this->actingAs($this->managerUser)
            ->patchJson("/api/sales/orders/{$deliveredOrder->id}/status", ['status' => 'CONFIRMED'])
            ->assertStatus(422);

        $this->actingAs($this->managerUser)
            ->patchJson("/api/sales/orders/{$cancelledOrder->id}/status", ['status' => 'CONFIRMED'])
            ->assertStatus(422);

        // Invalid jumps outside matrix
        $this->actingAs($this->managerUser)
            ->patchJson("/api/sales/orders/{$draftOrder->id}/status", ['status' => 'DELIVERED'])
            ->assertStatus(422);

        $this->actingAs($this->managerUser)
            ->patchJson("/api/sales/orders/{$paidOrder->id}/status", ['status' => 'DRAFT'])
            ->assertStatus(422);

        // Same-status transition rejected
        $this->actingAs($this->managerUser)
            ->patchJson("/api/sales/orders/{$paidOrder->id}/status", ['status' => 'PAID'])
            ->assertStatus(422);
    }

    public function test_cancel_order_requires_notes_and_restores_vehicle_to_available(): void
    {
        $order = $this->createSalesOrderForTest('CONFIRMED');

        // Without >= 5 char notes -> 422
        $this->actingAs($this->financeUser)
            ->patchJson("/api/sales/orders/{$order->id}/status", [
                'status' => 'CANCELLED',
                'notes' => 'abc',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['notes']);

        // Valid cancel
        $this->actingAs($this->financeUser)
            ->patchJson("/api/sales/orders/{$order->id}/status", [
                'status' => 'CANCELLED',
                'notes' => 'Pembatalan atas permintaan resmi pelanggan',
            ])
            ->assertStatus(200)
            ->assertJsonPath('data.status', 'CANCELLED');

        $this->reservedVehicle->refresh();
        $this->assertEquals('AVAILABLE', $this->reservedVehicle->status);

        $this->assertTrue(
            VehicleStatusHistory::where('vehicle_id', $this->reservedVehicle->id)
                ->where('old_status', 'RESERVED')
                ->where('new_status', 'AVAILABLE')
                ->exists()
        );

        $this->assertTrue(
            AuditLog::where('action', 'UPDATE_SALES_ORDER_STATUS')
                ->where('record_id', $order->id)
                ->exists()
        );
    }

    public function test_deliver_order_marks_vehicle_and_lead_sold(): void
    {
        $lead = Lead::create([
            'customer_id' => $this->customer->id,
            'interested_vehicle_id' => $this->reservedVehicle->id,
            'assigned_sales_id' => $this->salesUser->id,
            'source' => 'WALK_IN',
            'status' => 'NEGOTIATION',
        ]);

        $order = $this->createSalesOrderForTest('PAID');

        $this->actingAs($this->adminUser)
            ->patchJson("/api/sales/orders/{$order->id}/status", [
                'status' => 'DELIVERED',
                'notes' => 'BASTK ditandatangani di showroom',
            ])
            ->assertStatus(200)
            ->assertJsonPath('data.status', 'DELIVERED');

        $this->reservedVehicle->refresh();
        $lead->refresh();

        $this->assertEquals('SOLD', $this->reservedVehicle->status);
        $this->assertEquals('SOLD', $lead->status);
    }

    public function test_server_side_pagination_filter_and_kpi_summary(): void
    {
        $order1 = $this->createSalesOrderForTest('CONFIRMED');
        $order2 = $this->createSalesOrderForTest('PAID');

        $response = $this->actingAs($this->managerUser)
            ->getJson('/api/sales/orders?page=1&per_page=10&status=CONFIRMED&search=' . urlencode($order1->order_number));

        $response->assertStatus(200)
            ->assertJsonStructure([
                'success',
                'statusCode',
                'data',
                'meta' => ['currentPage', 'perPage', 'total', 'lastPage'],
                'summary' => ['total', 'confirmed', 'paid', 'delivered'],
            ])
            ->assertJsonPath('meta.currentPage', 1)
            ->assertJsonPath('meta.perPage', 10)
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.id', $order1->id);

        // per_page > 100 is clamped to 100
        $clamped = $this->actingAs($this->managerUser)
            ->getJson('/api/sales/orders?per_page=200');
        $clamped->assertStatus(200)
            ->assertJsonPath('meta.perPage', 100);

        $this->assertNotEquals($order1->id, $order2->id);
    }
}
