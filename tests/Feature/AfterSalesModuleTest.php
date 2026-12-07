<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\Customer;
use App\Models\SalesOrder;
use App\Models\ServiceReminder;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\VehicleHandover;
use App\Models\VehicleVariant;
use App\Models\Warranty;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AfterSalesModuleTest extends TestCase
{
    use DatabaseTransactions;

    protected User $adminUser;
    protected User $salesUser;
    protected User $inventoryUser;
    protected User $workshopUser;
    protected User $financeUser;
    protected User $customerUser;
    protected Customer $customer;

    protected function setUp(): void
    {
        parent::setUp();

        $this->adminUser = User::where('email', 'admin@automobil.com')->firstOrFail();
        $this->salesUser = User::where('email', 'sales@automobil.com')->firstOrFail();
        $this->customerUser = User::where('email', 'customer@automobil.com')->firstOrFail();
        $this->customer = Customer::where('user_id', $this->customerUser->id)->firstOrFail();

        $this->inventoryUser = User::where('role', 'INVENTORY_STAFF')->first()
            ?? User::create([
                'full_name' => 'Inventory Test',
                'email' => 'inv.test.' . mt_rand(1000, 9999) . '@automobil.com',
                'password' => Hash::make('password'),
                'role' => 'INVENTORY_STAFF',
                'is_active' => true,
            ]);

        $this->workshopUser = User::where('role', 'WORKSHOP_STAFF')->first()
            ?? User::create([
                'full_name' => 'Workshop Test',
                'email' => 'workshop.test.' . mt_rand(1000, 9999) . '@automobil.com',
                'password' => Hash::make('password'),
                'role' => 'WORKSHOP_STAFF',
                'is_active' => true,
            ]);

        $this->financeUser = User::where('role', 'FINANCE_STAFF')->first()
            ?? User::create([
                'full_name' => 'Finance Test',
                'email' => 'finance.test.' . mt_rand(1000, 9999) . '@automobil.com',
                'password' => Hash::make('password'),
                'role' => 'FINANCE_STAFF',
                'is_active' => true,
            ]);
    }

    protected function createSalesOrder(string $status = 'PAID'): SalesOrder
    {
        $variant = VehicleVariant::firstOrFail();
        $vehicle = Vehicle::create([
            'variant_id' => $variant->id,
            'vin' => 'ASVIN' . mt_rand(100000, 999999),
            'engine_number' => 'ASENG' . mt_rand(100000, 999999),
            'plate_number' => 'B ' . mt_rand(1000, 9999) . ' AS',
            'color' => 'Pearl White',
            'odometer' => 5,
            'manufacture_year' => 2025,
            'price' => 450000000,
            'status' => 'RESERVED',
        ]);

        $booking = Booking::create([
            'booking_number' => 'BK-AS-' . mt_rand(10000, 99999),
            'customer_id' => $this->customer->id,
            'vehicle_id' => $vehicle->id,
            'booking_fee' => 5000000,
            'booking_date' => now(),
            'expires_at' => now()->addDays(7),
            'status' => 'CONVERTED_TO_ORDER',
        ]);

        return SalesOrder::create([
            'order_number' => 'SO-AS-' . now()->format('Ymd') . '-' . mt_rand(1000, 9999),
            'customer_id' => $this->customer->id,
            'vehicle_id' => $vehicle->id,
            'sales_id' => $this->salesUser->id,
            'offline_sales_id' => $this->salesUser->id,
            'channel_source' => 'OFFLINE_WALKIN',
            'commission_rate' => 1.0,
            'commission_total' => 4500000,
            'commission_online_percent' => 0,
            'commission_offline_percent' => 100,
            'commission_online_amount' => 0,
            'commission_offline_amount' => 4500000,
            'commission_status' => 'PENDING',
            'booking_id' => $booking->id,
            'vehicle_price' => 450000000,
            'discount_applied' => 0,
            'trade_in_allowance' => 0,
            'booking_fee_credit' => 5000000,
            'additional_costs' => 0,
            'total_order_price' => 450000000,
            'paid_amount' => 450000000,
            'outstanding_balance' => 0,
            'payment_method' => 'CASH',
            'status' => $status,
        ]);
    }

    protected function fullChecklist(): array
    {
        return [
            'cleanliness' => true,
            'toolKit' => true,
            'registrationDoc' => true,
            'duplicateKeys' => true,
            'manualBook' => true,
            'firstAidKit' => true,
            'fuelQuarter' => true,
            'featureDemo' => true,
            'physicalInspection' => true,
            'signCustomer' => true,
        ];
    }

    public function test_rbac_blocks_unauthorized_roles_and_restricts_workshop_and_inventory(): void
    {
        $order = $this->createSalesOrder('PAID');

        $this->actingAs($this->customerUser)
            ->getJson('/api/after-sales/summary')
            ->assertStatus(403);

        $this->actingAs($this->financeUser)
            ->getJson('/api/after-sales/handovers')
            ->assertStatus(403);

        // WORKSHOP_STAFF: read-only + reminders, forbidden on handover mutations
        $this->actingAs($this->workshopUser)
            ->getJson('/api/after-sales/handovers')
            ->assertStatus(200);

        $this->actingAs($this->workshopUser)
            ->postJson('/api/after-sales/handovers', [
                'salesOrderId' => $order->id,
                'scheduledDate' => now()->addDay()->toIso8601String(),
            ])
            ->assertStatus(403);

        // INVENTORY_STAFF: allowed on handovers, forbidden on reminders
        $this->actingAs($this->inventoryUser)
            ->postJson('/api/after-sales/reminders', [
                'customerId' => $this->customer->id,
                'reminderDate' => now()->addDays(7)->toIso8601String(),
                'serviceMileage' => 5000,
                'reminderNotes' => 'Servis berkala',
            ])
            ->assertStatus(403);
    }

    public function test_schedule_handover_happy_path_and_non_paid_guard(): void
    {
        $paidOrder = $this->createSalesOrder('PAID');
        $confirmedOrder = $this->createSalesOrder('CONFIRMED');

        $this->actingAs($this->salesUser)
            ->postJson('/api/after-sales/handovers', [
                'salesOrderId' => $confirmedOrder->id,
                'scheduledDate' => now()->addDay()->toIso8601String(),
            ])
            ->assertStatus(422);

        $res = $this->actingAs($this->salesUser)
            ->postJson('/api/after-sales/handovers', [
                'salesOrderId' => $paidOrder->id,
                'scheduledDate' => now()->addDay()->toIso8601String(),
                'notes' => 'Siapkan karpet tambahan',
            ]);

        $res->assertStatus(201);
        $this->assertDatabaseHas('vehicle_handovers', [
            'sales_order_id' => $paidOrder->id,
            'status' => 'SCHEDULED',
        ]);
    }

    public function test_reschedule_handover_and_409_when_completed(): void
    {
        $order = $this->createSalesOrder('PAID');
        $handover = VehicleHandover::create([
            'sales_order_id' => $order->id,
            'vehicle_id' => $order->vehicle_id,
            'scheduled_date' => now()->addDay(),
            'status' => 'SCHEDULED',
        ]);

        $newDate = now()->addDays(3)->startOfHour()->toIso8601String();

        $this->actingAs($this->salesUser)
            ->patchJson("/api/after-sales/handovers/{$handover->id}/reschedule", [
                'scheduledDate' => $newDate,
                'notes' => 'Konsumen minta mundur',
            ])
            ->assertStatus(200);

        $handover->refresh();
        $this->assertSame('RESCHEDULED', $handover->status);

        // Complete handover
        $this->actingAs($this->salesUser)
            ->patchJson("/api/after-sales/handovers/{$handover->id}/complete", [
                'checklist' => $this->fullChecklist(),
            ])
            ->assertStatus(200);

        // Reschedule after COMPLETED -> 409
        $this->actingAs($this->salesUser)
            ->patchJson("/api/after-sales/handovers/{$handover->id}/reschedule", [
                'scheduledDate' => now()->addDays(5)->toIso8601String(),
            ])
            ->assertStatus(409);
    }

    public function test_complete_handover_enforces_10_point_checklist_and_idempotency_409(): void
    {
        $order = $this->createSalesOrder('PAID');
        $handover = VehicleHandover::create([
            'sales_order_id' => $order->id,
            'vehicle_id' => $order->vehicle_id,
            'scheduled_date' => now()->addDay(),
            'status' => 'SCHEDULED',
        ]);

        $incomplete = $this->fullChecklist();
        $incomplete['signCustomer'] = false;

        $this->actingAs($this->salesUser)
            ->patchJson("/api/after-sales/handovers/{$handover->id}/complete", [
                'checklist' => $incomplete,
            ])
            ->assertStatus(422);

        $this->assertDatabaseMissing('warranties', ['vehicle_id' => $order->vehicle_id]);

        // Valid completion
        $this->actingAs($this->salesUser)
            ->patchJson("/api/after-sales/handovers/{$handover->id}/complete", [
                'checklist' => $this->fullChecklist(),
                'notes' => 'Unit diterima sempurna',
            ])
            ->assertStatus(200);

        $this->assertDatabaseHas('warranties', [
            'vehicle_id' => $order->vehicle_id,
            'duration_months' => 36,
            'max_mileage' => 100000,
            'status' => 'ACTIVE',
        ]);
        $this->assertDatabaseHas('sales_orders', ['id' => $order->id, 'status' => 'DELIVERED']);
        $this->assertDatabaseHas('vehicles', ['id' => $order->vehicle_id, 'status' => 'SOLD']);

        // Second complete -> 409 Conflict
        $this->actingAs($this->salesUser)
            ->patchJson("/api/after-sales/handovers/{$handover->id}/complete", [
                'checklist' => $this->fullChecklist(),
            ])
            ->assertStatus(409);
    }

    public function test_multi_unit_customer_receives_separate_initial_service_reminders(): void
    {
        $beforeCount = ServiceReminder::where('customer_id', $this->customer->id)
            ->where('service_mileage', 1000)
            ->count();

        $order1 = $this->createSalesOrder('PAID');
        $order2 = $this->createSalesOrder('PAID');

        $h1 = VehicleHandover::create([
            'sales_order_id' => $order1->id,
            'vehicle_id' => $order1->vehicle_id,
            'scheduled_date' => now()->addDay(),
            'status' => 'SCHEDULED',
        ]);
        $h2 = VehicleHandover::create([
            'sales_order_id' => $order2->id,
            'vehicle_id' => $order2->vehicle_id,
            'scheduled_date' => now()->addDay(),
            'status' => 'SCHEDULED',
        ]);

        $this->actingAs($this->adminUser)
            ->patchJson("/api/after-sales/handovers/{$h1->id}/complete", ['checklist' => $this->fullChecklist()])
            ->assertStatus(200);

        $this->actingAs($this->adminUser)
            ->patchJson("/api/after-sales/handovers/{$h2->id}/complete", ['checklist' => $this->fullChecklist()])
            ->assertStatus(200);

        $afterCount = ServiceReminder::where('customer_id', $this->customer->id)
            ->where('service_mileage', 1000)
            ->count();

        $this->assertSame($beforeCount + 2, $afterCount);
    }

    public function test_create_and_mark_service_reminder_sent(): void
    {
        $res = $this->actingAs($this->workshopUser)
            ->postJson('/api/after-sales/reminders', [
                'customerId' => $this->customer->id,
                'reminderDate' => now()->addDays(14)->toIso8601String(),
                'serviceMileage' => 10000,
                'reminderNotes' => 'Servis berkala 10.000 KM',
            ]);

        $res->assertStatus(201);
        $reminderId = $res->json('data.id');
        $this->assertFalse((bool) $res->json('data.isSent'));

        $sendRes = $this->actingAs($this->workshopUser)
            ->patchJson("/api/after-sales/reminders/{$reminderId}/send");

        $sendRes->assertStatus(200);
        $this->assertTrue((bool) $sendRes->json('data.isSent'));
    }
}
