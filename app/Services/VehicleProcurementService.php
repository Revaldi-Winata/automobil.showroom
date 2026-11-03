<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\VehicleAdministrativeAudit;
use App\Models\VehicleInboundPhoto;
use App\Models\VehicleInboundProcurement;
use App\Models\VehicleInspectionChecklistItem;
use App\Models\VehicleInspectionOrder;
use App\Models\VehicleStatusHistory;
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
     * Membuat tiket pengadaan unit (Inbound Procurement).
     */
    public function createProcurement(array $data, User $currentUser): VehicleInboundProcurement
    {
        $dateStr = now()->format('Y-m');
        $randSuffix = str_pad((string) mt_rand(100, 999), 3, '0', STR_PAD_LEFT);
        $ticketNumber = "PROC-{$dateStr}-{$randSuffix}";

        return VehicleInboundProcurement::create(array_merge($data, [
            'ticket_number' => $ticketNumber,
            'office_staff_id' => $currentUser->id,
            'stage' => 'PRE_ADMIN_DRAFT',
        ]))->load(['variant.model.brand', 'officeStaff']);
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

            // Update status stage procurement
            if ($data['check_stage'] === 'STAGE_1_PRE_ARRIVAL' && $data['result'] === 'PASSED') {
                $procurement->update(['stage' => 'PRE_ADMIN_VERIFIED']);
            } elseif ($data['check_stage'] === 'STAGE_2_POST_ARRIVE' && $data['result'] === 'PASSED') {
                $procurement->update(['stage' => 'PENDING_APPROVAL']);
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
            $procurement->stage = 'INSPECTION_COMPLETE';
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
        if (! in_array($manager->role, ['SALES_MANAGER', 'ADMIN', 'MANAGEMENT'], true)) {
            throw new AccessDeniedHttpException('Hanya Manager atau Admin yang berhak menyetujui penerbitan unit pengadaan.');
        }

        return DB::transaction(function () use ($id, $data, $manager) {
            $procurement = VehicleInboundProcurement::lockForUpdate()->findOrFail($id);

            if ($procurement->stage === 'APPROVED') {
                throw new BadRequestHttpException('Tiket pengadaan ini sudah disetujui sebelumnya.');
            }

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

            // 4. Update procurement record
            $procurement->update([
                'stage' => 'APPROVED',
                'manager_approver_id' => $manager->id,
                'manager_decision_date' => now(),
                'manager_notes' => $data['approval_notes'] ?? 'Disetujui untuk dipajang di Showroom',
                'created_vehicle_id' => $vehicle->id,
            ]);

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

            return $procurement->load(['variant.model.brand', 'createdVehicle', 'managerApprover']);
        });
    }

    /**
     * Penolakan tiket pengadaan unit.
     */
    public function rejectProcurement(int $id, array $data, User $manager): VehicleInboundProcurement
    {
        $procurement = VehicleInboundProcurement::findOrFail($id);

        $procurement->update([
            'stage' => 'REJECTED',
            'manager_approver_id' => $manager->id,
            'manager_decision_date' => now(),
            'rejection_reason' => $data['rejection_reason'] ?? 'Tidak memenuhi standar kelayakan AutoMobil IMS',
        ]);

        return $procurement->load(['variant.model.brand', 'managerApprover']);
    }
}

