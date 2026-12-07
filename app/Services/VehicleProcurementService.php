<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\Brand;
use App\Models\ConsignmentContract;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\VehicleAdministrativeAudit;
use App\Models\VehicleInboundPhoto;
use App\Models\VehicleInboundProcurement;
use App\Models\VehicleInspectionChecklistItem;
use App\Models\VehicleInspectionOrder;
use App\Models\VehicleModel;
use App\Models\VehicleStatusHistory;
use App\Models\VehicleVariant;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/**
 * Service pengelola pengadaan unit baru/bekas, inspeksi fisik, dan staging showroom (Modul 01).
 */
class VehicleProcurementService
{
    /**
     * Mencari atau membuat Brand -> Model -> Variant secara inline tanpa harus pindah menu Master Mobil.
     */
    public function resolveOrCreateVariant(array $data): int
    {
        if (! empty($data['variant_id'])) {
            return (int) $data['variant_id'];
        }

        $brandName = trim((string) ($data['brand_name'] ?? ''));
        $modelName = trim((string) ($data['model_name'] ?? ''));
        $variantName = trim((string) ($data['variant_name'] ?? 'Standard'));

        if ($brandName === '' || $modelName === '') {
            throw new BadRequestHttpException('Pilih varian yang tersedia atau isi nama merek dan model untuk membuat varian baru.');
        }

        $brand = Brand::firstOrCreate(
            ['name' => $brandName],
            ['country' => $data['brand_country'] ?? null]
        );

        $model = VehicleModel::firstOrCreate(
            ['brand_id' => $brand->id, 'name' => $modelName],
            ['category' => $data['category'] ?? 'MPV']
        );

        $year = (int) ($data['manufacture_year'] ?? date('Y'));
        $variant = VehicleVariant::firstOrCreate(
            [
                'model_id' => $model->id,
                'name' => $variantName,
                'year' => $year,
            ],
            [
                'engine_capacity' => $data['engine_capacity'] ?? 1500,
                'transmission' => $data['transmission'] ?? 'AUTOMATIC',
                'fuel_type' => $data['fuel_type'] ?? 'PETROL',
                'seat_capacity' => $data['seat_capacity'] ?? 5,
                'base_price' => $data['target_selling_price'] ?? 0,
            ]
        );

        return $variant->id;
    }

    /**
     * Membuat tiket pengadaan unit (Inbound Procurement) beserta kontrak titip jual jika CONSIGNMENT.
     */
    public function createProcurement(array $data, User $currentUser, ?array $consignmentData = null): VehicleInboundProcurement
    {
        $maxAttempts = 3;

        for ($attempt = 1; $attempt <= $maxAttempts; $attempt++) {
            try {
                return DB::transaction(function () use ($data, $currentUser, $consignmentData, $attempt) {
                    $variantId = $this->resolveOrCreateVariant($data);

                    $dateStr = now()->format('Y-m');
                    $prefix = "PROC-{$dateStr}-";
                    $lastTicket = VehicleInboundProcurement::where('ticket_number', 'like', "{$prefix}%")
                        ->orderByDesc('ticket_number')
                        ->lockForUpdate()
                        ->value('ticket_number');

                    $nextSeq = $lastTicket ? ((int) substr($lastTicket, strlen($prefix))) + 1 : 1;
                    $nextSeq += ($attempt - 1);
                    $ticketNumber = $prefix . str_pad((string) $nextSeq, 4, '0', STR_PAD_LEFT);

                    $procurementFields = collect($data)->except([
                        'brand_name', 'brand_country', 'model_name', 'category',
                        'variant_name', 'engine_capacity', 'transmission', 'fuel_type', 'seat_capacity',
                    ])->all();

                    $paymentStatus = match ($data['procurement_type'] ?? null) {
                        'CONSIGNMENT' => 'CONSIGNMENT_PAY_ON_SOLD',
                        'USED_TRADE_IN' => 'SETTLED_VIA_TRADE_IN',
                        default => $data['payment_status'] ?? 'UNPAID',
                    };

                    $procurement = VehicleInboundProcurement::create(array_merge($procurementFields, [
                        'variant_id' => $variantId,
                        'ticket_number' => $ticketNumber,
                        'office_staff_id' => $currentUser->id,
                        'stage' => 'PRE_ADMIN_DRAFT',
                        'admin_status' => $data['admin_status'] ?? 'COMPLETE',
                        'inspection_status' => 'PENDING',
                        'approval_status' => 'PENDING',
                        'payment_status' => $paymentStatus,
                        'purchase_cost' => ($data['procurement_type'] ?? null) === 'CONSIGNMENT' ? 0 : ($data['purchase_cost'] ?? 0),
                    ]));

                    if (($data['procurement_type'] ?? null) === 'CONSIGNMENT' && ! empty($consignmentData)) {
                        ConsignmentContract::create([
                            'procurement_id' => $procurement->id,
                            'consignor_name' => $consignmentData['consignor_name'],
                            'consignor_phone' => $consignmentData['consignor_phone'],
                            'consignor_id_number' => $consignmentData['consignor_id_number'] ?? null,
                            'consignor_bank_account' => $consignmentData['consignor_bank_account'] ?? null,
                            'agreed_owner_payout' => $consignmentData['agreed_owner_payout'] ?? $procurement->purchase_cost,
                            'commission_type' => $consignmentData['commission_type'] ?? 'PERCENTAGE',
                            'commission_value' => $consignmentData['commission_value'] ?? 0,
                            'contract_start_date' => $consignmentData['contract_start_date'] ?? now()->toDateString(),
                            'contract_end_date' => $consignmentData['contract_end_date'] ?? null,
                            'status' => 'ACTIVE',
                        ]);
                    }

                    return $procurement->load(['variant.model.brand', 'officeStaff', 'consignmentContract']);
                });
            } catch (\Illuminate\Database\QueryException $e) {
                $isTicketCollision = str_contains($e->getMessage(), 'ticket_number');
                if (! $isTicketCollision || $attempt === $maxAttempts) {
                    throw $e;
                }
            }
        }

        throw new BadRequestHttpException('Gagal menghasilkan nomor tiket pengadaan yang unik.');
    }

    /**
     * Memasukkan hasil pemeriksaan berkas administrasi (Tahap 1 / 2).
     */
    public function submitAdminAudit(int $id, array $data, User $currentUser): VehicleAdministrativeAudit
    {
        return DB::transaction(function () use ($id, $data, $currentUser) {
            $procurement = VehicleInboundProcurement::findOrFail($id);

            $audit = VehicleAdministrativeAudit::create([
                'procurement_id' => $procurement->id,
                'check_stage' => $data['check_stage'],
                'result' => $data['result'],
                'verified_by_id' => $currentUser->id,
                'notes' => $data['notes'],
                'document_urls' => $data['document_urls'] ?? null,
            ]);

            // Update status menu administrasi secara independen (tidak menimpa inspection_status)
            if ($data['result'] === 'PASSED') {
                $updates = ['admin_status' => 'COMPLETE'];
                if ($data['check_stage'] === 'STAGE_1_PRE_ARRIVAL' && $procurement->stage === 'PRE_ADMIN_DRAFT') {
                    $updates['stage'] = 'PRE_ADMIN_VERIFIED';
                } elseif ($data['check_stage'] === 'STAGE_2_POST_ARRIVE' && $procurement->approval_status === 'PENDING') {
                    $updates['stage'] = 'PENDING_APPROVAL';
                }
                $procurement->update($updates);
            }

            return $audit->load('verifiedBy');
        });
    }

    /**
     * Memasukkan lembar hasil inspeksi fisik lapangan beserta checklist items.
     */
    public function submitInspection(int $id, array $data, User $currentUser): VehicleInspectionOrder
    {
        return DB::transaction(function () use ($id, $data, $currentUser) {
            $procurement = VehicleInboundProcurement::findOrFail($id);

            if (isset($data['actual_odometer'])) {
                $procurement->actual_odometer = $data['actual_odometer'];
            }

            $odoMismatch = isset($data['actual_odometer'])
                && $procurement->expected_odometer > 0
                && (int) $data['actual_odometer'] !== (int) $procurement->expected_odometer;

            $hasDiscrepancy = (bool) ($data['has_discrepancy'] ?? false) || $odoMismatch || ! empty($data['arrival_discrepancy_notes']);
            $discrepancyNotes = $data['arrival_discrepancy_notes'] ?? null;
            if ($odoMismatch && empty($discrepancyNotes)) {
                $discrepancyNotes = "Selisih odometer: dikirim {$procurement->expected_odometer} km, fisik {$data['actual_odometer']} km.";
            }

            $procurement->inspection_status = 'COMPLETED';
            $procurement->has_discrepancy = $hasDiscrepancy;
            if ($discrepancyNotes !== null) {
                $procurement->arrival_discrepancy_notes = $discrepancyNotes;
            }
            if ($procurement->approval_status === 'PENDING') {
                $procurement->stage = 'INSPECTION_COMPLETE';
            }
            $procurement->save();

            $inspectionOrder = VehicleInspectionOrder::updateOrCreate(
                ['procurement_id' => $procurement->id],
                [
                    'inspector_id' => $currentUser->id,
                    'overall_grade' => $data['overall_grade'] ?? 'GRADE_A',
                    'is_accident_free' => $data['is_accident_free'] ?? true,
                    'is_flood_free' => $data['is_flood_free'] ?? true,
                    'general_notes' => $data['general_notes'] ?? null,
                    'completed_at' => now(),
                ]
            );

            if (! empty($data['items'])) {
                VehicleInspectionChecklistItem::where('order_id', $inspectionOrder->id)->delete();
                foreach ($data['items'] as $item) {
                    VehicleInspectionChecklistItem::create([
                        'order_id' => $inspectionOrder->id,
                        'category' => $item['category'],
                        'title' => $item['title'],
                        'result' => $item['result'] ?? 'PASS',
                        'defect_notes' => $item['defect_notes'] ?? null,
                        'defect_photo_url' => $item['defect_photo_url'] ?? null,
                    ]);
                }
            }

            return $inspectionOrder->load(['inspector', 'items']);
        });
    }

    /**
     * Persetujuan akhir Manager: Terbitkan unit ke master Vehicle (status AVAILABLE).
     */
    public function approveProcurement(int $id, array $data, User $manager): VehicleInboundProcurement
    {
        if (! in_array($manager->role, ['ADMIN', 'MANAGEMENT'], true)) {
            throw new AccessDeniedHttpException('Hanya Admin atau Management yang berhak menyetujui penerbitan unit pengadaan.');
        }

        return DB::transaction(function () use ($id, $data, $manager) {
            $procurement = VehicleInboundProcurement::lockForUpdate()->findOrFail($id);

            if ($procurement->approval_status !== 'PENDING') {
                throw new BadRequestHttpException('Tiket sudah diproses sebelumnya.');
            }

            $ownershipType = match ($procurement->procurement_type) {
                'CONSIGNMENT' => 'CONSIGNMENT',
                'USED_TRADE_IN' => 'TRADE_IN',
                default => 'DEALER_OWNED',
            };

            $sellingPrice = isset($data['selling_price']) ? $data['selling_price'] : $procurement->target_selling_price;
            $yardSlotLocation = $data['yard_slot_location'] ?? 'Showroom Main Bay';

            $platePolicy = null;
            if (! empty($procurement->plate_number)) {
                if (preg_match('/\d+/', $procurement->plate_number, $matches)) {
                    $lastDigit = (int) substr($matches[0], -1);
                    $platePolicy = ($lastDigit % 2 === 0) ? 'EVEN' : 'ODD';
                }
            }

            // 1. Buat unit kendaraan fisik di tabel master Vehicle
            $vehicle = Vehicle::create([
                'variant_id' => $procurement->variant_id,
                'vin' => $procurement->vin,
                'engine_number' => $procurement->engine_number,
                'plate_number' => $procurement->plate_number,
                'color' => $procurement->color,
                'odometer' => $procurement->actual_odometer ?? $procurement->expected_odometer,
                'manufacture_year' => $procurement->manufacture_year,
                'price' => $sellingPrice,
                'status' => 'AVAILABLE',
                'description' => "Pengadaan {$procurement->procurement_type} via Tiket #{$procurement->ticket_number}",
                'is_trade_in_stock' => $procurement->procurement_type === 'USED_TRADE_IN',
                'ownership_type' => $ownershipType,
                'condition_type' => $procurement->condition_type,
                'bpkb_status' => $procurement->bpkb_status,
                'stnk_status' => $procurement->stnk_status,
                'tax_annual_expiry_date' => $procurement->tax_expiry_date,
                'tax_five_year_expiry_year' => $procurement->plate_expiry_year,
                'plate_policy' => $platePolicy,
                'yard_slot_location' => $yardSlotLocation,
                'purchase_cost' => $procurement->purchase_cost,
            ]);

            // 2. Salin foto-foto pengadaan ke vehicle_photos
            $inboundPhotos = VehicleInboundPhoto::where('procurement_id', $procurement->id)->get();
            foreach ($inboundPhotos as $p) {
                $vehicle->photos()->create([
                    'photo_url' => $p->photo_url,
                    'is_primary' => $p->is_primary,
                    'caption' => "Foto Inbound ({$p->photo_angle})",
                ]);
            }

            // 3. Catat status history
            VehicleStatusHistory::create([
                'vehicle_id' => $vehicle->id,
                'old_status' => 'AVAILABLE',
                'new_status' => 'AVAILABLE',
                'changed_by_id' => $manager->id,
                'notes' => "Unit dipromosikan dari Pengadaan #{$procurement->ticket_number} ke Showroom",
            ]);

            // 4. Update procurement record & link consignment contract if applicable
            $procurement->update([
                'stage' => 'APPROVED',
                'approval_status' => 'APPROVED',
                'manager_approver_id' => $manager->id,
                'manager_decision_date' => now(),
                'manager_notes' => $data['approval_notes'] ?? 'Disetujui untuk dipajang di Showroom',
                'created_vehicle_id' => $vehicle->id,
            ]);

            ConsignmentContract::where('procurement_id', $procurement->id)
                ->update(['vehicle_id' => $vehicle->id]);

            PublicShowroomService::invalidateCatalogCache($vehicle->id);

            AuditLog::create([
                'user_id' => $manager->id,
                'action' => 'APPROVE_INBOUND_PROCUREMENT',
                'module' => 'PROCUREMENT',
                'record_id' => $procurement->id,
                'payload' => json_encode([
                    'ticketNumber' => $procurement->ticket_number,
                    'vehicleId' => $vehicle->id,
                    'sellingPrice' => $sellingPrice,
                ]),
                'ip_address' => request()->ip(),
            ]);

            // 5. Trigger automated customer wishlist matching untuk unit yang baru tersedia (AVAILABLE)
            try {
                app(\App\Services\CrmLeadService::class)->matchWishlistVehicles();
            } catch (\Throwable $e) {
                \Log::warning("Wishlist auto-matching failed on procurement approval: " . $e->getMessage());
            }

            return $procurement->load(['variant.model.brand', 'createdVehicle', 'managerApprover']);
        });
    }

    /**
     * Penolakan tiket pengadaan unit.
     */
    public function rejectProcurement(int $id, array $data, User $manager): VehicleInboundProcurement
    {
        if (! in_array($manager->role, ['ADMIN', 'MANAGEMENT'], true)) {
            throw new AccessDeniedHttpException('Hanya Admin atau Management yang berhak menolak pengadaan unit.');
        }

        return DB::transaction(function () use ($id, $data, $manager) {
            $procurement = VehicleInboundProcurement::lockForUpdate()->findOrFail($id);

            if ($procurement->approval_status !== 'PENDING') {
                throw new BadRequestHttpException('Tiket sudah diproses sebelumnya.');
            }

            $procurement->update([
                'stage' => 'REJECTED',
                'approval_status' => 'REJECTED',
                'manager_approver_id' => $manager->id,
                'manager_decision_date' => now(),
                'rejection_reason' => $data['rejection_reason'] ?? 'Tidak memenuhi standar kelayakan AutoMobil IMS',
            ]);

            return $procurement->load(['variant.model.brand', 'managerApprover']);
        });
    }
}

