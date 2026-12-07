<?php

namespace Tests\Feature;

use App\Models\ConsignmentContract;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\VehicleInboundProcurement;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

class ProcurementAndShowroomIntegrationTest extends TestCase
{
    use DatabaseTransactions;

    public function test_inline_consignment_procurement_independent_menus_and_public_portal_sync(): void
    {
        $staff = User::factory()->create([
            'role' => 'INVENTORY_STAFF',
            'full_name' => 'Staff Pengadaan',
        ]);
        $inspector = User::factory()->create([
            'role' => 'WORKSHOP_STAFF',
            'full_name' => 'Inspektor Lapangan',
        ]);
        $manager = User::factory()->create([
            'role' => 'MANAGEMENT',
            'full_name' => 'Manager Showroom',
        ]);
        $salesManager = User::factory()->create([
            'role' => 'SALES_MANAGER',
            'full_name' => 'Sales Manager',
        ]);

        // 1. Menu Pengadaan & Administrasi: Inline Brand/Model/Variant + Titip Jual (CONSIGNMENT)
        $createRes = $this->actingAs($staff)->postJson('/api/vehicles/procurements', [
            'procurementType' => 'CONSIGNMENT',
            'vendorName' => 'Pak Hendra',
            'vendorContactPhone' => '08123456789',
            'scheduledArrivalDate' => now()->toDateString(),
            'brandName' => 'Mazda',
            'modelName' => 'CX-5',
            'category' => 'SUV',
            'variantName' => 'Elite 2.5',
            'transmission' => 'AUTOMATIC',
            'fuelType' => 'PETROL',
            'vin' => 'JMZKF123456789001',
            'engineNumber' => 'PY123456',
            'color' => 'Soul Red Crystal',
            'manufactureYear' => 2023,
            'plateNumber' => 'B 1888 MZD',
            'conditionType' => 'USED_CERTIFIED',
            'expectedOdometer' => 15000,
            'purchaseCost' => 420000000,
            'targetSellingPrice' => 465000000,
            'bpkbStatus' => 'IN_HAND',
            'stnkStatus' => 'ACTIVE',
            'hasFakturOriginal' => true,
            'hasSpareKey' => true,
            'hasServiceBook' => true,
            'consignorName' => 'Pak Hendra',
            'consignorPhone' => '08123456789',
            'agreedOwnerPayout' => 420000000,
            'commissionType' => 'PERCENTAGE',
            'commissionValue' => 5,
        ]);

        $createRes->assertStatus(201);
        $procurementId = $createRes->json('data.id');

        $procurement = VehicleInboundProcurement::findOrFail($procurementId);
        $this->assertEquals('COMPLETE', $procurement->admin_status);
        $this->assertEquals('PENDING', $procurement->inspection_status);
        $this->assertEquals('PENDING', $procurement->approval_status);
        $this->assertEquals('CONSIGNMENT_PAY_ON_SOLD', $procurement->payment_status);
        $this->assertEquals(0, (float) $procurement->purchase_cost);
        $this->assertDatabaseHas('consignment_contracts', [
            'procurement_id' => $procurementId,
            'consignor_name' => 'Pak Hendra',
        ]);

        // Duplicate VIN must be rejected with 422
        $dupRes = $this->actingAs($staff)->postJson('/api/vehicles/procurements', [
            'procurementType' => 'BRAND_NEW_FACTORY',
            'vendorName' => 'PT ATPM',
            'scheduledArrivalDate' => now()->toDateString(),
            'brandName' => 'Mazda',
            'modelName' => 'CX-5',
            'vin' => 'JMZKF123456789001',
            'engineNumber' => 'PY999999',
            'color' => 'Black',
            'manufactureYear' => 2026,
            'conditionType' => 'BRAND_NEW',
            'purchaseCost' => 500000000,
        ]);
        $dupRes->assertStatus(422);

        // Brand New Factory with DP_PAID cashier fields
        $newUnitRes = $this->actingAs($staff)->postJson('/api/vehicles/procurements', [
            'procurementType' => 'BRAND_NEW_FACTORY',
            'doReferenceNumber' => 'DO-2026-8899',
            'vendorName' => 'PT Toyota Astra Motor',
            'vendorBankAccount' => 'Mandiri 1230009988',
            'scheduledArrivalDate' => now()->toDateString(),
            'brandName' => 'Toyota',
            'modelName' => 'Innova Zenix',
            'variantName' => 'Q HV',
            'vin' => 'MHFAB998877665544',
            'engineNumber' => 'M20A-889900',
            'color' => 'Attitude Black',
            'manufactureYear' => 2026,
            'conditionType' => 'BRAND_NEW',
            'purchaseCost' => 560000000,
            'paymentStatus' => 'DP_PAID',
            'dpAmount' => 100000000,
        ]);
        $newUnitRes->assertStatus(201);
        $this->assertDatabaseHas('vehicle_inbound_procurements', [
            'id' => $newUnitRes->json('data.id'),
            'do_reference_number' => 'DO-2026-8899',
            'payment_status' => 'DP_PAID',
        ]);

        // 2. Menu Inspeksi Unit: Inspeksi fisik + catat selisih kedatangan (tanpa menimpa admin_status)
        $inspectRes = $this->actingAs($inspector)->postJson("/api/vehicles/procurements/{$procurementId}/inspection", [
            'overallGrade' => 'GRADE_B',
            'isAccidentFree' => true,
            'isFloodFree' => true,
            'actualOdometer' => 15450,
            'hasDiscrepancy' => true,
            'arrivalDiscrepancyNotes' => 'Odometer fisik 15.450 km (selisih 450 km) dan baret halus di bumper depan.',
            'generalNotes' => 'Mesin kering, kaki-kaki senyap.',
            'items' => [
                [
                    'category' => 'BODY_EXTERIOR',
                    'title' => 'Bumper Depan',
                    'result' => 'ATTENTION_DEFECT',
                    'defectNotes' => 'Baret halus sisi kiri bawah',
                ],
                [
                    'category' => 'ENGINE_BAY',
                    'title' => 'Kebocoran Oli',
                    'result' => 'PASS',
                ],
            ],
        ]);

        $inspectRes->assertStatus(200);
        $procurement->refresh();
        $this->assertEquals('COMPLETE', $procurement->admin_status);
        $this->assertEquals('COMPLETED', $procurement->inspection_status);
        $this->assertTrue($procurement->has_discrepancy);

        // 3. Menu Approval Manajemen: Role guard & Approve unit ke Stok Showroom
        $this->actingAs($salesManager)
            ->patchJson("/api/vehicles/procurements/{$procurementId}/approve", ['sellingPrice' => 465000000])
            ->assertStatus(403);

        $this->actingAs($staff)
            ->patchJson("/api/vehicles/procurements/{$procurementId}/reject", ['rejectionReason' => 'Test'])
            ->assertStatus(403);

        $approveRes = $this->actingAs($manager)->patchJson("/api/vehicles/procurements/{$procurementId}/approve", [
            'selling_price' => 465000000,
            'yard_slot_location' => 'Showroom Bay B2',
        ]);

        $approveRes->assertStatus(200);
        $procurement->refresh();
        $this->assertEquals('APPROVED', $procurement->approval_status);
        $this->assertNotNull($procurement->created_vehicle_id);
        $this->assertMatchesRegularExpression('/^PROC-\d{4}-\d{2}-\d{4}$/', $procurement->ticket_number);

        // Re-approve or re-reject already processed ticket must return 400
        $this->actingAs($manager)
            ->patchJson("/api/vehicles/procurements/{$procurementId}/approve", ['sellingPrice' => 465000000])
            ->assertStatus(400);

        $this->actingAs($manager)
            ->patchJson("/api/vehicles/procurements/{$procurementId}/reject", ['rejectionReason' => 'Late reject'])
            ->assertStatus(400);

        // Server-side summary & pagination check on procurements and vehicles
        $this->actingAs($staff)
            ->getJson('/api/vehicles/procurements?page=1&limit=15&grade=GRADE_B')
            ->assertStatus(200)
            ->assertJsonStructure([
                'data' => [
                    'items',
                    'meta' => ['total', 'page', 'limit', 'totalPages'],
                    'summary' => ['total', 'draftAdmin', 'completeAdmin', 'pendingInspection', 'completedInspection', 'pendingApproval', 'approved', 'rejected'],
                ],
            ]);

        $this->actingAs($staff)
            ->getJson('/api/vehicles?page=1&limit=15')
            ->assertStatus(200)
            ->assertJsonStructure([
                'data' => [
                    'items',
                    'meta' => ['total', 'page', 'limit', 'totalPages'],
                    'summary' => ['total', 'available', 'reserved', 'sold'],
                ],
            ]);

        $vehicle = Vehicle::findOrFail($procurement->created_vehicle_id);
        $this->assertEquals('CONSIGNMENT', $vehicle->ownership_type);
        $this->assertEquals('AVAILABLE', $vehicle->status);

        $contract = ConsignmentContract::where('procurement_id', $procurementId)->firstOrFail();
        $this->assertEquals($vehicle->id, $contract->vehicle_id);

        // 4. Portal Publik: Nopol, tipe kepemilikan, dan status BPKB tampil lengkap
        $publicRes = $this->getJson("/api/vehicles/{$vehicle->id}");
        $publicRes->assertStatus(200)
            ->assertJsonPath('data.plateNumber', 'B 1888 MZD')
            ->assertJsonPath('data.ownershipType', 'CONSIGNMENT')
            ->assertJsonPath('data.bpkbStatus', 'IN_HAND');

        // 5. Menu Stok Mobil: Kelola Foto Display & Sinkronisasi ke Portal Publik
        $addPhotoRes = $this->actingAs($staff)->postJson("/api/vehicles/{$vehicle->id}/photos", [
            'photoUrl' => 'https://example.com/studio-mazda.jpg',
            'caption' => 'Studio Front',
            'isPrimary' => true,
        ]);
        $addPhotoRes->assertStatus(201);
        $photoId = $addPhotoRes->json('data.id');

        $this->getJson("/api/vehicles/{$vehicle->id}")
            ->assertStatus(200)
            ->assertJsonPath('data.primaryPhoto', 'https://example.com/studio-mazda.jpg');

        $this->actingAs($staff)->deleteJson("/api/vehicles/{$vehicle->id}/photos/{$photoId}")
            ->assertStatus(200);
    }
}

