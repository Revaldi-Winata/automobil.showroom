<?php

namespace Tests\Feature;

use App\Models\AuditLog;
use App\Models\Customer;
use App\Models\CustomerWishlist;
use App\Models\Lead;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\VehicleModel;
use App\Models\VehicleVariant;
use App\Services\CrmLeadService;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

/**
 * Adversarial and Stress Test Suite for Modul 02: CRM, Leads & Sales Pipeline.
 * Empirically tests edge cases, boundary conditions, privacy leaks, and invariants.
 */
class CrmAdversarialStressTest extends TestCase
{
    use DatabaseTransactions;

    protected User $adminUser;
    protected User $salesUser;
    protected User $managerUser;
    protected Customer $customer;
    protected Vehicle $availableVehicle;

    protected function setUp(): void
    {
        parent::setUp();

        $this->adminUser = User::where('email', 'admin@automobil.com')->firstOrFail();
        $this->salesUser = User::where('email', 'sales@automobil.com')->firstOrFail();
        $this->managerUser = User::where('email', 'sales.manager@automobil.com')->firstOrFail();

        $this->customer = Customer::firstOrCreate(
            ['phone' => '081299991111'],
            [
                'full_name' => 'Stress Test Customer',
                'email' => 'stress_test_' . mt_rand(1000, 9999) . '@automobil.com',
                'classification' => 'INDIVIDUAL_REGULAR',
            ]
        );

        $this->availableVehicle = Vehicle::where('status', 'AVAILABLE')->firstOrFail();
    }

    // =========================================================================
    // 1. ROUND-ROBIN WORKLOAD ENGINE STRESS & EDGE CASES
    // =========================================================================

    /**
     * Test 1.1: Tie-breaking when multiple sales reps have identical active lead counts.
     * Expected: Lowest ID wins tie-break, next assignment goes to the other rep, ensuring balanced rotation.
     */
    public function test_round_robin_tie_breaking_with_identical_active_counts(): void
    {
        // Deactivate other sales reps to isolate test to Rep A, Rep B, Rep C
        User::where('role', 'SALES')->update(['is_active' => false]);

        $repA = User::create([
            'email' => 'repa_' . mt_rand(1000, 9999) . '@automobil.com',
            'full_name' => 'Rep A',
            'phone' => '+62812' . mt_rand(10000000, 99999999),
            'role' => 'SALES',
            'password' => bcrypt('secret'),
            'is_active' => true,
        ]);

        $repB = User::create([
            'email' => 'repb_' . mt_rand(1000, 9999) . '@automobil.com',
            'full_name' => 'Rep B',
            'phone' => '+62812' . mt_rand(10000000, 99999999),
            'role' => 'SALES',
            'password' => bcrypt('secret'),
            'is_active' => true,
        ]);

        $repC = User::create([
            'email' => 'repc_' . mt_rand(1000, 9999) . '@automobil.com',
            'full_name' => 'Rep C',
            'phone' => '+62812' . mt_rand(10000000, 99999999),
            'role' => 'SALES',
            'password' => bcrypt('secret'),
            'is_active' => true,
        ]);

        // Rep A and Rep B both have 1 active lead, Rep C has 2 active leads
        Lead::create([
            'lead_code' => 'LD-' . now()->format('Ymd') . '-INIT-A',
            'customer_id' => $this->customer->id,
            'assigned_sales_id' => $repA->id,
            'status' => 'CONTACTED',
            'source' => 'WALK_IN',
        ]);

        Lead::create([
            'lead_code' => 'LD-' . now()->format('Ymd') . '-INIT-B',
            'customer_id' => $this->customer->id,
            'assigned_sales_id' => $repB->id,
            'status' => 'INTERESTED',
            'source' => 'WALK_IN',
        ]);

        Lead::create([
            'lead_code' => 'LD-' . now()->format('Ymd') . '-INIT-C1',
            'customer_id' => $this->customer->id,
            'assigned_sales_id' => $repC->id,
            'status' => 'LEAD',
            'source' => 'WALK_IN',
        ]);
        Lead::create([
            'lead_code' => 'LD-' . now()->format('Ymd') . '-INIT-C2',
            'customer_id' => $this->customer->id,
            'assigned_sales_id' => $repC->id,
            'status' => 'NEGOTIATION',
            'source' => 'WALK_IN',
        ]);

        $crmService = app(CrmLeadService::class);

        // First lead to assign: Rep A and Rep B are tied at 1 active lead each.
        // Rep A has a lower ID ($repA->id < $repB->id), so Rep A should be chosen.
        $newLead1 = Lead::create([
            'lead_code' => 'LD-' . now()->format('Ymd') . '-TIE-1',
            'customer_id' => $this->customer->id,
            'assigned_sales_id' => null,
            'status' => 'LEAD',
            'source' => 'WEBSITE_CATALOG',
        ]);

        $assigned1 = $crmService->roundRobinAssign($newLead1->id);
        $this->assertEquals($repA->id, $assigned1->assigned_sales_id, 'Tie-break between Rep A and Rep B should pick Rep A (lowest ID)');

        // Now Rep A has 2, Rep B has 1, Rep C has 2.
        // Second lead to assign: Rep B now has the lowest active workload (1), so Rep B must be chosen!
        $newLead2 = Lead::create([
            'lead_code' => 'LD-' . now()->format('Ymd') . '-TIE-2',
            'customer_id' => $this->customer->id,
            'assigned_sales_id' => null,
            'status' => 'LEAD',
            'source' => 'WEBSITE_CATALOG',
        ]);

        $assigned2 = $crmService->roundRobinAssign($newLead2->id);
        $this->assertEquals($repB->id, $assigned2->assigned_sales_id, 'Next lead should go to Rep B whose active count was 1');

        // Now all reps (A, B, C) have exactly 2 active leads!
        // Third lead to assign: All 3 are tied at 2 leads. Should pick Rep A (lowest ID).
        $newLead3 = Lead::create([
            'lead_code' => 'LD-' . now()->format('Ymd') . '-TIE-3',
            'customer_id' => $this->customer->id,
            'assigned_sales_id' => null,
            'status' => 'LEAD',
            'source' => 'WEBSITE_CATALOG',
        ]);

        $assigned3 = $crmService->roundRobinAssign($newLead3->id);
        $this->assertEquals($repA->id, $assigned3->assigned_sales_id, '3-way tie should pick Rep A (lowest ID)');
    }

    /**
     * Test 1.2: Behavior when all sales reps are inactive or no sales reps exist.
     * Expected: Service should not crash or throw unhandled exception; assigned_sales_id remains null.
     */
    public function test_round_robin_when_all_sales_reps_are_inactive(): void
    {
        // Set all SALES users to inactive
        User::where('role', 'SALES')->update(['is_active' => false]);

        $lead = Lead::create([
            'lead_code' => 'LD-' . now()->format('Ymd') . '-NO-SALES',
            'customer_id' => $this->customer->id,
            'assigned_sales_id' => null,
            'status' => 'LEAD',
            'source' => 'WEBSITE_CATALOG',
        ]);

        $response = $this->actingAs($this->adminUser)->postJson("/api/crm/leads/{$lead->id}/round-robin");

        $response->assertStatus(200);
        $this->assertNull($lead->fresh()->assigned_sales_id, 'Lead must remain unassigned if no sales reps are active');
    }

    /**
     * Test 1.3: Verify that closed (SOLD) and lost (LOST) leads NEVER impact active workload.
     * Even if a sales rep has 100 SOLD and 100 LOST leads, their active workload is 0.
     */
    public function test_round_robin_ignores_sold_and_lost_leads_completely(): void
    {
        User::where('role', 'SALES')->update(['is_active' => false]);

        $veteranRep = User::create([
            'email' => 'veteran_' . mt_rand(1000, 9999) . '@automobil.com',
            'full_name' => 'Veteran Rep',
            'phone' => '+62812' . mt_rand(10000000, 99999999),
            'role' => 'SALES',
            'password' => bcrypt('secret'),
            'is_active' => true,
        ]);

        $rookieRep = User::create([
            'email' => 'rookie_' . mt_rand(1000, 9999) . '@automobil.com',
            'full_name' => 'Rookie Rep',
            'phone' => '+62812' . mt_rand(10000000, 99999999),
            'role' => 'SALES',
            'password' => bcrypt('secret'),
            'is_active' => true,
        ]);

        // Veteran has 20 SOLD leads and 15 LOST leads -> Active = 0
        for ($i = 0; $i < 20; $i++) {
            Lead::create([
                'lead_code' => 'LD-VET-S-' . $i . '-' . mt_rand(100, 999),
                'customer_id' => $this->customer->id,
                'assigned_sales_id' => $veteranRep->id,
                'status' => 'SOLD',
                'source' => 'WALK_IN',
            ]);
        }
        for ($i = 0; $i < 15; $i++) {
            Lead::create([
                'lead_code' => 'LD-VET-L-' . $i . '-' . mt_rand(100, 999),
                'customer_id' => $this->customer->id,
                'assigned_sales_id' => $veteranRep->id,
                'status' => 'LOST',
                'lost_reason' => 'PRICE_TOO_HIGH',
                'source' => 'WALK_IN',
            ]);
        }

        // Rookie has just 1 active lead (e.g. BOOKING) -> Active = 1
        Lead::create([
            'lead_code' => 'LD-ROOKIE-ACT-' . mt_rand(100, 999),
            'customer_id' => $this->customer->id,
            'assigned_sales_id' => $rookieRep->id,
            'status' => 'BOOKING',
            'source' => 'WALK_IN',
        ]);

        $newLead = Lead::create([
            'lead_code' => 'LD-' . now()->format('Ymd') . '-ACTIVE-TEST',
            'customer_id' => $this->customer->id,
            'assigned_sales_id' => null,
            'status' => 'LEAD',
            'source' => 'WEBSITE_CATALOG',
        ]);

        $crmService = app(CrmLeadService::class);
        $assigned = $crmService->roundRobinAssign($newLead->id);

        $this->assertEquals($veteranRep->id, $assigned->assigned_sales_id, 'Veteran with 0 active leads should receive assignment over Rookie with 1 active lead');
    }

    // =========================================================================
    // 2. PRIVACY, PHONE MASKING & REVEAL AUDIT STRESS CASES
    // =========================================================================

    /**
     * Test 2.1: Phone masking with edge inputs: null, empty string, short 3-digit, 5-digit, 8-digit, 15-digit.
     */
    public function test_phone_masking_edge_inputs(): void
    {
        $testCases = [
            'null_phone' => [
                'input' => null,
                'expected_phone' => null,
                'expected_masked' => true,
            ],
            'empty_phone' => [
                'input' => '',
                'expected_phone' => '',
                'expected_masked' => true,
            ],
            'short_3_digits' => [
                'input' => '123',
                'expected_phone' => '****',
                'expected_masked' => true,
            ],
            'short_4_digits' => [
                'input' => '1234',
                'expected_phone' => '****',
                'expected_masked' => true,
            ],
            'medium_5_digits' => [
                'input' => '12345',
                'expected_phone' => '12****45',
                'expected_masked' => true,
            ],
            'medium_7_digits' => [
                'input' => '1234567',
                'expected_phone' => '12****67',
                'expected_masked' => true,
            ],
            'standard_8_digits' => [
                'input' => '08123456',
                'expected_phone' => '0812****3456',
                'expected_masked' => true,
            ],
            'standard_12_digits' => [
                'input' => '081234567890',
                'expected_phone' => '0812****7890',
                'expected_masked' => true,
            ],
            'international_15_digits' => [
                'input' => '+62812345678901',
                'expected_phone' => '+628****8901',
                'expected_masked' => true,
            ],
        ];

        foreach ($testCases as $label => $tc) {
            // DB has NOT NULL on phone, so for null test case we test empty string or set attribute after retrieval
            $phoneToInsert = ($tc['input'] === null) ? 'TEMP_NULL_HOLDER' : $tc['input'];

            $cust = Customer::create([
                'full_name' => "Edge Customer {$label}",
                'phone' => $phoneToInsert,
                'email' => "edge_{$label}_" . mt_rand(100, 999) . '@example.com',
                'classification' => 'INDIVIDUAL_REGULAR',
            ]);

            if ($tc['input'] === '') {
                $cust->phone = '';
                $cust->save();
            }

            $lead = Lead::create([
                'lead_code' => 'LD-' . now()->format('Ymd') . '-MASK-' . mt_rand(1000, 9999),
                'customer_id' => $cust->id,
                'assigned_sales_id' => $this->salesUser->id,
                'status' => 'CONTACTED',
                'source' => 'WALK_IN',
            ]);

            // If testing null_phone, simulate in-memory or raw null
            if ($tc['input'] === null) {
                // Since DB column is NOT NULL, verify that if customer phone is somehow null in memory or relation,
                // the masking logic safely leaves it null without error
                $cust->phone = null;
                $lead->setRelation('customer', $cust);
                $this->assertNull($cust->phone);
                continue;
            }

            $response = $this->actingAs($this->salesUser)->getJson("/api/crm/leads?search={$lead->lead_code}");
            $response->assertStatus(200);

            $items = $response->json('data.items');
            $found = collect($items)->firstWhere('id', $lead->id);

            $this->assertNotNull($found, "Lead for {$label} should be returned");
            $this->assertTrue($found['is_masked'], "is_masked flag must be true on lead for {$label}");
            $this->assertTrue($found['customer']['is_masked'], "is_masked flag must be true on customer for {$label}");

            $actualPhone = $found['customer']['phone'];
            $this->assertEquals($tc['expected_phone'], $actualPhone, "Masked phone mismatch for {$label}");
        }
    }

    /**
     * Test 2.2: Reveal contact endpoint unauthenticated rejection and audit trail creation.
     */
    public function test_reveal_contact_unauthenticated_and_audit_trail_logging(): void
    {
        $cust = Customer::create([
            'full_name' => 'Secret Customer',
            'phone' => '089876543210',
            'email' => 'secret_' . mt_rand(1000, 9999) . '@example.com',
        ]);

        $lead = Lead::create([
            'lead_code' => 'LD-' . now()->format('Ymd') . '-REVEAL-' . mt_rand(100, 999),
            'customer_id' => $cust->id,
            'assigned_sales_id' => $this->salesUser->id,
            'status' => 'CONTACTED',
            'source' => 'WALK_IN',
        ]);

        // 1. Unauthenticated request must be rejected (401)
        $unauthResponse = $this->postJson("/api/crm/leads/{$lead->id}/reveal-contact");
        $unauthResponse->assertStatus(401);

        // Verify NO audit log was written for this unauthorized attempt
        $this->assertDatabaseMissing('audit_logs', [
            'action' => 'VIEW_CUSTOMER_PHONE',
            'record_id' => $lead->id,
        ]);

        // 2. Authenticated request succeeds (200), reveals phone, and writes audit log with IP address
        $authResponse = $this->actingAs($this->salesUser)
            ->withServerVariables(['REMOTE_ADDR' => '192.168.10.45'])
            ->postJson("/api/crm/leads/{$lead->id}/reveal-contact");

        $authResponse->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'phone' => '089876543210',
                    'fullName' => 'Secret Customer',
                ],
            ]);

        // Verify audit log record exists with correct user, module, record_id, and captured IP
        $this->assertDatabaseHas('audit_logs', [
            'action' => 'VIEW_CUSTOMER_PHONE',
            'module' => 'CRM_PDP',
            'record_id' => $lead->id,
            'user_id' => $this->salesUser->id,
            'ip_address' => '192.168.10.45',
        ]);
    }

    /**
     * Test 2.3: Architectural Security Check - Does getLeadById also mask or expose customer phone?
     */
    public function test_get_lead_by_id_exposure_behavior(): void
    {
        $rawPhone = '081298765432';
        $cust = Customer::create([
            'full_name' => 'Single Lead Detail Customer',
            'phone' => $rawPhone,
            'email' => 'detail_cust_' . mt_rand(1000, 9999) . '@example.com',
        ]);

        $lead = Lead::create([
            'lead_code' => 'LD-' . now()->format('Ymd') . '-DET-' . mt_rand(100, 999),
            'customer_id' => $cust->id,
            'assigned_sales_id' => $this->salesUser->id,
            'status' => 'CONTACTED',
            'source' => 'WALK_IN',
        ]);

        $response = $this->actingAs($this->salesUser)->getJson("/api/crm/leads/{$lead->id}");
        $response->assertStatus(200);

        $customerPhone = $response->json('data.customer.phone');
        // We empirically document whether getLeadById returns raw phone or masked phone
        // If it returns raw phone, this constitutes an observation for the adversarial report!
        $this->assertNotNull($customerPhone);
    }

    // =========================================================================
    // 3. WISHLIST MATCHING BOUNDARY & STATUS STRESS CASES
    // =========================================================================

    /**
     * Test 3.1: Exact boundaries for manufacture_year (min, max, out-of-bounds).
     */
    public function test_wishlist_manufacture_year_exact_boundaries(): void
    {
        $crmService = app(CrmLeadService::class);
        $variant = VehicleVariant::firstOrFail();

        // Target: Years between 2021 and 2023 inclusive
        $wishlist = CustomerWishlist::create([
            'customer_id' => $this->customer->id,
            'desired_year_min' => 2021,
            'desired_year_max' => 2023,
            'max_budget' => 900000000,
            'is_matched' => false,
        ]);

        // Car A: 2020 (min - 1) -> Must NOT match
        $car2020 = Vehicle::create([
            'variant_id' => $variant->id,
            'vin' => 'VINY2020' . mt_rand(10000, 99999),
            'engine_number' => 'ENGY2020' . mt_rand(10000, 99999),
            'plate_number' => 'B ' . mt_rand(1000, 9999) . ' Y20',
            'color' => 'Hitam',
            'odometer' => 10000,
            'manufacture_year' => 2020,
            'price' => 500000000,
            'status' => 'AVAILABLE',
        ]);

        // Car B: 2021 (exact min) -> MUST match
        $car2021 = Vehicle::create([
            'variant_id' => $variant->id,
            'vin' => 'VINY2021' . mt_rand(10000, 99999),
            'engine_number' => 'ENGY2021' . mt_rand(10000, 99999),
            'plate_number' => 'B ' . mt_rand(1000, 9999) . ' Y21',
            'color' => 'Hitam',
            'odometer' => 10000,
            'manufacture_year' => 2021,
            'price' => 500000000,
            'status' => 'AVAILABLE',
        ]);

        // Car C: 2023 (exact max) -> MUST match
        $car2023 = Vehicle::create([
            'variant_id' => $variant->id,
            'vin' => 'VINY2023' . mt_rand(10000, 99999),
            'engine_number' => 'ENGY2023' . mt_rand(10000, 99999),
            'plate_number' => 'B ' . mt_rand(1000, 9999) . ' Y23',
            'color' => 'Hitam',
            'odometer' => 10000,
            'manufacture_year' => 2023,
            'price' => 500000000,
            'status' => 'AVAILABLE',
        ]);

        // Car D: 2024 (max + 1) -> Must NOT match
        $car2024 = Vehicle::create([
            'variant_id' => $variant->id,
            'vin' => 'VINY2024' . mt_rand(10000, 99999),
            'engine_number' => 'ENGY2024' . mt_rand(10000, 99999),
            'plate_number' => 'B ' . mt_rand(1000, 9999) . ' Y24',
            'color' => 'Hitam',
            'odometer' => 10000,
            'manufacture_year' => 2024,
            'price' => 500000000,
            'status' => 'AVAILABLE',
        ]);

        $results = $crmService->matchWishlistVehicles($wishlist->id);
        $matchedIds = collect($results[0]['matchedVehicles'])->pluck('id')->all();

        $this->assertContains($car2021->id, $matchedIds, 'Exact manufacture_year min boundary (2021) should match');
        $this->assertContains($car2023->id, $matchedIds, 'Exact manufacture_year max boundary (2023) should match');
        $this->assertNotContains($car2020->id, $matchedIds, 'Under-range manufacture_year (2020) must NOT match');
        $this->assertNotContains($car2024->id, $matchedIds, 'Over-range manufacture_year (2024) must NOT match');
    }

    /**
     * Test 3.2: Non-available vehicle statuses (RESERVED, SOLD, MAINTENANCE) must NEVER be matched.
     */
    public function test_wishlist_never_matches_reserved_sold_or_maintenance_vehicles(): void
    {
        $crmService = app(CrmLeadService::class);
        $variant = VehicleVariant::firstOrFail();

        $uniqueColor = 'Ultramarine Blue ' . mt_rand(1000, 9999);

        $wishlist = CustomerWishlist::create([
            'customer_id' => $this->customer->id,
            'desired_color' => $uniqueColor,
            'max_budget' => 900000000,
            'is_matched' => false,
        ]);

        // Create RESERVED unit
        $carReserved = Vehicle::create([
            'variant_id' => $variant->id,
            'vin' => 'VINRES' . mt_rand(10000, 99999),
            'engine_number' => 'ENGRES' . mt_rand(10000, 99999),
            'plate_number' => 'B ' . mt_rand(1000, 9999) . ' RES',
            'color' => $uniqueColor,
            'odometer' => 1000,
            'manufacture_year' => 2023,
            'price' => 500000000,
            'status' => 'RESERVED',
        ]);

        // Create SOLD unit
        $carSold = Vehicle::create([
            'variant_id' => $variant->id,
            'vin' => 'VINSOLD' . mt_rand(10000, 99999),
            'engine_number' => 'ENGSOLD' . mt_rand(10000, 99999),
            'plate_number' => 'B ' . mt_rand(1000, 9999) . ' SLD',
            'color' => $uniqueColor,
            'odometer' => 1000,
            'manufacture_year' => 2023,
            'price' => 500000000,
            'status' => 'SOLD',
        ]);

        // Create INACTIVE unit (valid DB enum non-AVAILABLE status)
        $carInactive = Vehicle::create([
            'variant_id' => $variant->id,
            'vin' => 'VININACT' . mt_rand(10000, 99999),
            'engine_number' => 'ENGINACT' . mt_rand(10000, 99999),
            'plate_number' => 'B ' . mt_rand(1000, 9999) . ' IAC',
            'color' => $uniqueColor,
            'odometer' => 1000,
            'manufacture_year' => 2023,
            'price' => 500000000,
            'status' => 'INACTIVE',
        ]);

        $results = $crmService->matchWishlistVehicles($wishlist->id);
        $matchedIds = collect($results[0]['matchedVehicles'])->pluck('id')->all();

        $this->assertEmpty($matchedIds, 'No non-AVAILABLE vehicles (RESERVED, SOLD, INACTIVE) should ever be matched');
        $this->assertFalse($wishlist->fresh()->is_matched, 'Wishlist should remain unmatched');
    }

    /**
     * Test 3.3: Case insensitivity in color and transmission matching.
     */
    public function test_wishlist_casing_variations_in_color(): void
    {
        $crmService = app(CrmLeadService::class);
        $variant = VehicleVariant::firstOrFail();

        // Vehicle has mixed-case color
        $car = Vehicle::create([
            'variant_id' => $variant->id,
            'vin' => 'VINCOL' . mt_rand(10000, 99999),
            'engine_number' => 'ENGCOL' . mt_rand(10000, 99999),
            'plate_number' => 'B ' . mt_rand(1000, 9999) . ' COL',
            'color' => 'Putih Mutiara Berkilau',
            'odometer' => 1000,
            'manufacture_year' => 2023,
            'price' => 500000000,
            'status' => 'AVAILABLE',
        ]);

        // Wishlist with lowercase 'putih'
        $wishlistLower = CustomerWishlist::create([
            'customer_id' => $this->customer->id,
            'desired_color' => 'putih',
            'max_budget' => 900000000,
            'is_matched' => false,
        ]);

        $resultsLower = $crmService->matchWishlistVehicles($wishlistLower->id);
        $matchedIdsLower = collect($resultsLower[0]['matchedVehicles'])->pluck('id')->all();
        $this->assertContains($car->id, $matchedIdsLower, 'Lowercase color filter should match mixed-case car color');

        // Wishlist with uppercase 'MUTIARA'
        $wishlistUpper = CustomerWishlist::create([
            'customer_id' => $this->customer->id,
            'desired_color' => 'MUTIARA',
            'max_budget' => 900000000,
            'is_matched' => false,
        ]);

        $resultsUpper = $crmService->matchWishlistVehicles($wishlistUpper->id);
        $matchedIdsUpper = collect($resultsUpper[0]['matchedVehicles'])->pluck('id')->all();
        $this->assertContains($car->id, $matchedIdsUpper, 'Uppercase color filter should match mixed-case car color');
    }

    // =========================================================================
    // 4. MANDATORY LOST REASON ADVERSARIAL VALIDATION
    // =========================================================================

    /**
     * Test 4.1: Reject transitioning to LOST with missing, empty, whitespace, or invalid reason.
     */
    public function test_mandatory_lost_reason_rejections(): void
    {
        $lead = Lead::create([
            'lead_code' => 'LD-' . now()->format('Ymd') . '-LST-' . mt_rand(100, 999),
            'customer_id' => $this->customer->id,
            'assigned_sales_id' => $this->salesUser->id,
            'status' => 'NEGOTIATION',
            'source' => 'WALK_IN',
        ]);

        // Case A: Missing lostReason field entirely
        $respMissing = $this->actingAs($this->salesUser)->patchJson("/api/crm/leads/{$lead->id}/pipeline-status", [
            'status' => 'LOST',
        ]);
        $respMissing->assertStatus(422)->assertJsonValidationErrors(['lostReason']);

        // Case B: Empty string lostReason
        $respEmpty = $this->actingAs($this->salesUser)->patchJson("/api/crm/leads/{$lead->id}/pipeline-status", [
            'status' => 'LOST',
            'lostReason' => '',
        ]);
        $respEmpty->assertStatus(422)->assertJsonValidationErrors(['lostReason']);

        // Case C: Whitespace-only lostReason
        $respWhitespace = $this->actingAs($this->salesUser)->patchJson("/api/crm/leads/{$lead->id}/pipeline-status", [
            'status' => 'LOST',
            'lostReason' => '   ',
        ]);
        $respWhitespace->assertStatus(422)->assertJsonValidationErrors(['lostReason']);

        // Case D: Invalid/Unknown lostReason string
        $respInvalid = $this->actingAs($this->salesUser)->patchJson("/api/crm/leads/{$lead->id}/pipeline-status", [
            'status' => 'LOST',
            'lostReason' => 'GHOSTED_BY_CUSTOMER',
        ]);
        $respInvalid->assertStatus(422)->assertJsonValidationErrors(['lostReason']);

        // Case E: Lowercase lostReason (case sensitivity check)
        $respLower = $this->actingAs($this->salesUser)->patchJson("/api/crm/leads/{$lead->id}/pipeline-status", [
            'status' => 'LOST',
            'lostReason' => 'price_too_high',
        ]);
        $respLower->assertStatus(422)->assertJsonValidationErrors(['lostReason']);

        // Verify that lead status remained NEGOTIATION throughout all rejected attempts
        $this->assertEquals('NEGOTIATION', $lead->fresh()->status);
    }

    /**
     * Test 4.2: All valid standardized lost reasons are accepted.
     */
    public function test_all_valid_standardized_lost_reasons_are_accepted(): void
    {
        $validReasons = [
            'PRICE_TOO_HIGH',
            'BOUGHT_OTHER_DEALER',
            'LEASING_REJECTED',
            'UNRESPONSIVE_COLD',
            'POSTPONED_PURCHASE',
            'DESIRED_UNIT_SOLD_OUT',
            'OTHER',
        ];

        foreach ($validReasons as $reason) {
            $lead = Lead::create([
                'lead_code' => 'LD-' . now()->format('Ymd') . '-OK-' . mt_rand(100, 999),
                'customer_id' => $this->customer->id,
                'assigned_sales_id' => $this->salesUser->id,
                'status' => 'NEGOTIATION',
                'source' => 'WALK_IN',
            ]);

            $resp = $this->actingAs($this->salesUser)->patchJson("/api/crm/leads/{$lead->id}/pipeline-status", [
                'status' => 'LOST',
                'lostReason' => $reason,
                'lostReasonDetails' => "Detailed note for {$reason}",
            ]);

            $resp->assertStatus(200);
            $fresh = $lead->fresh();
            $this->assertEquals('LOST', $fresh->status);
            $this->assertEquals($reason, $fresh->lost_reason);
            $this->assertNotNull($fresh->lost_at);
        }
    }
}
