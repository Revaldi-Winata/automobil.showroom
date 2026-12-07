<?php

namespace Tests\Feature\Api;

use App\Models\Customer;
use App\Models\Lead;
use App\Models\Quotation;
use App\Models\User;
use App\Models\Vehicle;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

class QuotationApiTest extends TestCase
{
    use DatabaseTransactions;

    protected User $adminUser;
    protected User $salesUser;
    protected User $managerUser;
    protected Customer $customer;
    protected Vehicle $vehicle;
    protected Lead $lead;

    protected function setUp(): void
    {
        parent::setUp();

        $this->adminUser = User::where('email', 'admin@automobil.com')->firstOrFail();
        $this->salesUser = User::where('email', 'sales@automobil.com')->firstOrFail();
        $this->managerUser = User::where('email', 'sales.manager@automobil.com')->firstOrFail();
        $this->customer = Customer::firstOrFail();
        $this->vehicle = Vehicle::where('status', 'AVAILABLE')->firstOrFail();

        $this->lead = Lead::create([
            'customer_id' => $this->customer->id,
            'assigned_sales_id' => $this->salesUser->id,
            'stage' => 'NEGOTIATION',
            'source' => 'WALK_IN',
        ]);
    }

    public function test_get_quotations_returns_paginated_data_and_meta(): void
    {
        $response = $this->actingAs($this->adminUser, 'sanctum')
            ->getJson('/api/sales/quotations?per_page=5&page=1');

        $response->assertStatus(200)
            ->assertJsonStructure([
                'success',
                'statusCode',
                'data',
                'meta' => [
                    'current_page',
                    'last_page',
                    'per_page',
                    'total',
                ],
            ]);
    }

    public function test_sales_creates_quotation_within_threshold_is_issued(): void
    {
        $response = $this->actingAs($this->salesUser, 'sanctum')
            ->postJson('/api/sales/quotations', [
                'leadId' => $this->lead->id,
                'vehicleId' => $this->vehicle->id,
                'discountAmount' => 3000000,
            ]);

        $response->assertStatus(201)
            ->assertJson([
                'success' => true,
                'data' => [
                    'status' => 'ISSUED',
                ],
            ]);
    }

    public function test_sales_creates_quotation_exceeding_threshold_is_draft(): void
    {
        $response = $this->actingAs($this->salesUser, 'sanctum')
            ->postJson('/api/sales/quotations', [
                'leadId' => $this->lead->id,
                'vehicleId' => $this->vehicle->id,
                'discountAmount' => 8000000,
            ]);

        $response->assertStatus(201)
            ->assertJson([
                'success' => true,
                'data' => [
                    'status' => 'DRAFT',
                ],
            ]);
    }

    public function test_manager_creates_quotation_exceeding_threshold_is_issued(): void
    {
        $response = $this->actingAs($this->managerUser, 'sanctum')
            ->postJson('/api/sales/quotations', [
                'leadId' => $this->lead->id,
                'vehicleId' => $this->vehicle->id,
                'discountAmount' => 15000000,
            ]);

        $response->assertStatus(201)
            ->assertJson([
                'success' => true,
                'data' => [
                    'status' => 'ISSUED',
                ],
            ]);
    }

    public function test_manager_can_approve_draft_quotation(): void
    {
        $quotation = Quotation::create([
            'quotation_number' => 'QT-TEST-APPROVE',
            'lead_id' => $this->lead->id,
            'vehicle_id' => $this->vehicle->id,
            'vehicle_price' => $this->vehicle->price,
            'discount_amount' => 10000000,
            'estimated_trade_in' => 0,
            'net_quotation' => $this->vehicle->price - 10000000,
            'status' => 'DRAFT',
            'valid_until' => now()->addDays(14),
        ]);

        $response = $this->actingAs($this->managerUser, 'sanctum')
            ->patchJson("/api/sales/quotations/{$quotation->id}/approve", [
                'approvalNotes' => 'Diskon disetujui untuk promo akhir tahun',
            ]);

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'status' => 'ISSUED',
                ],
            ]);
    }

    public function test_reject_quotation_requires_at_least_five_characters(): void
    {
        $quotation = Quotation::create([
            'quotation_number' => 'QT-TEST-REJECT',
            'lead_id' => $this->lead->id,
            'vehicle_id' => $this->vehicle->id,
            'vehicle_price' => $this->vehicle->price,
            'discount_amount' => 10000000,
            'estimated_trade_in' => 0,
            'net_quotation' => $this->vehicle->price - 10000000,
            'status' => 'DRAFT',
            'valid_until' => now()->addDays(14),
        ]);

        $responseEmpty = $this->actingAs($this->managerUser, 'sanctum')
            ->patchJson("/api/sales/quotations/{$quotation->id}/reject", [
                'rejectionNotes' => '',
            ]);

        $responseEmpty->assertStatus(422)
            ->assertJsonValidationErrors(['rejectionNotes']);

        $responseShort = $this->actingAs($this->managerUser, 'sanctum')
            ->patchJson("/api/sales/quotations/{$quotation->id}/reject", [
                'rejectionNotes' => 'No',
            ]);

        $responseShort->assertStatus(422)
            ->assertJsonValidationErrors(['rejectionNotes']);

        $responseValid = $this->actingAs($this->managerUser, 'sanctum')
            ->patchJson("/api/sales/quotations/{$quotation->id}/reject", [
                'rejectionNotes' => 'Diskon terlalu tinggi untuk margin unit ini',
            ]);

        $responseValid->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'status' => 'REJECTED',
                ],
            ]);
    }

    public function test_sales_staff_forbidden_from_approving(): void
    {
        $quotation = Quotation::create([
            'quotation_number' => 'QT-TEST-FORBID',
            'lead_id' => $this->lead->id,
            'vehicle_id' => $this->vehicle->id,
            'vehicle_price' => $this->vehicle->price,
            'discount_amount' => 10000000,
            'estimated_trade_in' => 0,
            'net_quotation' => $this->vehicle->price - 10000000,
            'status' => 'DRAFT',
            'valid_until' => now()->addDays(14),
        ]);

        $response = $this->actingAs($this->salesUser, 'sanctum')
            ->patchJson("/api/sales/quotations/{$quotation->id}/approve", [
                'approvalNotes' => 'Bypass attempt',
            ]);

        $response->assertStatus(403);
    }
}
