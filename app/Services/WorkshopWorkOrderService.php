<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\Customer;
use App\Models\Mechanic;
use App\Models\MechanicEvaluation;
use App\Models\Payment;
use App\Models\SparePart;
use App\Models\SparePartStockHistory;
use App\Models\User;
use App\Models\WorkOrder;
use App\Models\WorkOrderPart;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;

/**
 * Service pengelola modul Bengkel AutoMobil.
 * Mengorkestrasi tiket antrean & penugasan multi-mekanik manual oleh SA, pemeriksaan & estimasi negosiasi,
 * pemotongan stok suku cadang real-time anti-race condition (TC-WKS-01/02), kapitalisasi HPP internal,
 * dan penerusan tagihan ke Kasir Bengkel.
 */
class WorkshopWorkOrderService
{
    private function defaultRelations(): array
    {
        return ['customer', 'vehicle.variant.model.brand', 'mechanic', 'mechanics', 'partsUsed.sparePart', 'payments'];
    }

    private function extractMechanicIds(array $data): array
    {
        $ids = [];
        if (!empty($data['mechanic_ids']) && is_array($data['mechanic_ids'])) {
            foreach ($data['mechanic_ids'] as $mId) {
                if ((int) $mId > 0) {
                    $ids[] = (int) $mId;
                }
            }
        }
        if (!empty($data['mechanic_id']) && (int) $data['mechanic_id'] > 0) {
            $ids[] = (int) $data['mechanic_id'];
        }
        return array_values(array_unique($ids));
    }

    private function getWorkOrderMechanicIds(WorkOrder $workOrder): array
    {
        $pivotIds = $workOrder->mechanics()->pluck('mechanics.id')->map(fn ($id) => (int) $id)->all();
        if ($workOrder->mechanic_id) {
            $pivotIds[] = (int) $workOrder->mechanic_id;
        }
        return array_values(array_unique(array_filter($pivotIds)));
    }

    /**
     * Menerbitkan Tiket Masuk Servis & Antrean dari Meja Depan SA.
     * Mekanik tidak dipilih otomatis; jika SA memilih mekanik saat intake, mobil langsung masuk Pit (INSPECTION_DIAGNOSING).
     */
    public function createIntakeTicket(array $data, User $currentUser, string $auditAction = 'CREATE_INTAKE_TICKET'): WorkOrder
    {
        return DB::transaction(function () use ($data, $currentUser, $auditAction) {
            $dateStr = now()->format('Ymd');
            $todayCount = WorkOrder::whereDate('created_at', now()->toDateString())->count() + 1;
            $queueNumber = 'A-' . str_pad((string) $todayCount, 2, '0', STR_PAD_LEFT);
            $randSuffix = str_pad((string) mt_rand(1000, 9999), 4, '0', STR_PAD_LEFT);
            $ticketNumber = "TKT-{$dateStr}-{$randSuffix}";
            $orderNumber = "WO-{$dateStr}-{$randSuffix}";

            $serviceType = $data['service_type'] ?? 'GENERAL_SERVICE_EXTERNAL';
            $customerId = $data['customer_id'] ?? null;

            // Jika walk-in tanpa customer_id tapi ada nama & hp, buat/cari profil customer tanpa wajib akun
            if (!$customerId && !empty($data['customer_name'])) {
                $phone = !empty($data['customer_phone']) ? $data['customer_phone'] : '-';
                if ($phone !== '-') {
                    $customer = Customer::firstOrCreate(
                        ['phone' => $phone],
                        [
                            'user_id' => null,
                            'full_name' => $data['customer_name'],
                            'classification' => 'INDIVIDUAL_REGULAR',
                        ]
                    );
                } else {
                    $customer = Customer::create([
                        'user_id' => null,
                        'full_name' => $data['customer_name'],
                        'phone' => '-',
                        'classification' => 'INDIVIDUAL_REGULAR',
                    ]);
                }
                $customerId = $customer->id;
            }

            if (!$customerId) {
                $fallback = Customer::first();
                if ($fallback) {
                    $customerId = $fallback->id;
                }
            }

            $vehicleId = $data['vehicle_id'] ?? null;
            $externalVehicleName = $data['external_vehicle_name'] ?? null;
            $externalLicensePlate = $data['external_license_plate'] ?? null;
            $mechanicIds = $this->extractMechanicIds($data);
            $primaryMechanicId = $mechanicIds[0] ?? null;
            $assignedMechanicId = $data['assigned_mechanic_id'] ?? null;
            $isWarranty = (bool) ($data['is_aftersales_warranty'] ?? false);
            $initialLabor = (float) ($data['labor_cost'] ?? 0);

            $status = $data['status'] ?? 'TICKET_REGISTERED';
            $parkingBay = $data['parking_bay_location'] ?? 'Parkiran Antrean A';

            if (!empty($mechanicIds) && $status === 'TICKET_REGISTERED') {
                $status = 'INSPECTION_DIAGNOSING';
                $parkingBay = $data['parking_bay_location'] ?? 'Pit Servis #1 (Car Lift)';
            }

            $workOrder = WorkOrder::create([
                'order_number' => $orderNumber,
                'queue_number' => $queueNumber,
                'intake_ticket_number' => $ticketNumber,
                'parking_bay_location' => $parkingBay,
                'service_type' => $serviceType,
                'customer_id' => $customerId,
                'vehicle_id' => $vehicleId,
                'external_vehicle_name' => $externalVehicleName,
                'external_license_plate' => $externalLicensePlate,
                'mechanic_id' => $primaryMechanicId,
                'assigned_mechanic_id' => $assignedMechanicId,
                'current_mileage' => $data['current_mileage'] ?? 0,
                'customer_complaint' => $data['customer_complaint'] ?? 'Servis berkala & pemeriksaan umum',
                'scheduled_date' => $data['scheduled_date'] ?? now(),
                'status' => $status,
                'payment_status' => 'UNPAID',
                'is_aftersales_warranty' => $isWarranty,
                'labor_cost' => $initialLabor,
                'parts_cost' => 0,
                'total_cost' => $initialLabor,
            ]);

            if (!empty($mechanicIds)) {
                $workOrder->mechanics()->sync($mechanicIds);
                if ($status === 'INSPECTION_DIAGNOSING') {
                    Mechanic::whereIn('id', $mechanicIds)
                        ->whereNotIn('status', ['OFF', 'INACTIVE'])
                        ->update(['status' => 'ON_DUTY']);
                }
            }

            AuditLog::create([
                'user_id' => $currentUser->id,
                'action' => $auditAction,
                'module' => 'WORKSHOP',
                'record_id' => $workOrder->id,
                'payload' => json_encode([
                    'queueNumber' => $queueNumber,
                    'ticketNumber' => $ticketNumber,
                    'orderNumber' => $orderNumber,
                    'status' => $status,
                    'mechanicIds' => $mechanicIds,
                ]),
                'ip_address' => request()->ip(),
            ]);

            return $workOrder->load($this->defaultRelations());
        });
    }

    /**
     * Memindahkan mobil dari Parkiran Antrean ke Pit Servis Bengkel dengan teknisi yang dipilih langsung oleh SA.
     */
    public function bringVehicleToPit(int $workOrderId, array $data, User $currentUser): WorkOrder
    {
        return DB::transaction(function () use ($workOrderId, $data, $currentUser) {
            $workOrder = WorkOrder::lockForUpdate()->findOrFail($workOrderId);

            if (!in_array($workOrder->status, ['TICKET_REGISTERED', 'REQUESTED', 'INSPECTION_DIAGNOSING'], true)) {
                throw new BadRequestHttpException('Kendaraan hanya dapat masuk ke pit dari status antrean atau pemeriksaan.');
            }

            $oldMechanicIds = $this->getWorkOrderMechanicIds($workOrder);
            $mechanicIds = $this->extractMechanicIds($data);
            if (empty($mechanicIds)) {
                $mechanicIds = $oldMechanicIds;
            }

            if (empty($mechanicIds)) {
                throw new BadRequestHttpException('Mohon pilih minimal 1 teknisi mekanik sebelum memasukkan kendaraan ke Pit.');
            }

            $removedIds = array_diff($oldMechanicIds, $mechanicIds);
            foreach ($removedIds as $remId) {
                $this->releaseMechanicIfIdle((int) $remId, $workOrder->id);
            }

            $workOrder->mechanics()->sync($mechanicIds);
            Mechanic::whereIn('id', $mechanicIds)
                ->whereNotIn('status', ['OFF', 'INACTIVE'])
                ->update(['status' => 'ON_DUTY']);

            $mileage = isset($data['current_mileage']) ? (int) $data['current_mileage'] : $workOrder->current_mileage;

            $workOrder->update([
                'status' => 'INSPECTION_DIAGNOSING',
                'mechanic_id' => $mechanicIds[0],
                'current_mileage' => $mileage,
                'parking_bay_location' => $data['pit_location'] ?? 'Pit Servis #1 (Car Lift)',
            ]);

            AuditLog::create([
                'user_id' => $currentUser->id,
                'action' => 'MOVE_VEHICLE_TO_PIT',
                'module' => 'WORKSHOP',
                'record_id' => $workOrder->id,
                'payload' => json_encode(['mechanicIds' => $mechanicIds, 'status' => 'INSPECTION_DIAGNOSING']),
                'ip_address' => request()->ip(),
            ]);

            return $workOrder->load($this->defaultRelations());
        });
    }

    /**
     * Menugaskan / mengganti satu atau lebih mekanik pada SPK secara manual oleh SA.
     */
    public function reassignMechanic(int $workOrderId, array|int $mechanicInput, User $currentUser): WorkOrder
    {
        return DB::transaction(function () use ($workOrderId, $mechanicInput, $currentUser) {
            $workOrder = WorkOrder::lockForUpdate()->findOrFail($workOrderId);

            if (in_array($workOrder->status, ['COMPLETED', 'CLOSED', 'CANCELLED'], true)) {
                throw new BadRequestHttpException('SPK yang sudah selesai atau dibatalkan tidak dapat diganti mekaniknya.');
            }

            $mechanicIds = is_array($mechanicInput)
                ? array_values(array_unique(array_filter(array_map('intval', $mechanicInput))))
                : [(int) $mechanicInput];

            if (empty($mechanicIds)) {
                throw new BadRequestHttpException('Pilih minimal 1 teknisi mekanik.');
            }

            $validCount = Mechanic::lockForUpdate()->whereIn('id', $mechanicIds)->count();
            if ($validCount !== count($mechanicIds)) {
                throw new BadRequestHttpException('Salah satu mekanik yang dipilih tidak ditemukan.');
            }

            $oldMechanicIds = $this->getWorkOrderMechanicIds($workOrder);
            $removedIds = array_diff($oldMechanicIds, $mechanicIds);

            $workOrder->mechanics()->sync($mechanicIds);

            foreach ($removedIds as $oldId) {
                $this->releaseMechanicIfIdle((int) $oldId, $workOrder->id);
            }

            $nextStatus = in_array($workOrder->status, ['TICKET_REGISTERED', 'REQUESTED'], true)
                ? 'INSPECTION_DIAGNOSING'
                : $workOrder->status;

            $workOrder->update([
                'mechanic_id' => $mechanicIds[0],
                'status' => $nextStatus,
                'parking_bay_location' => in_array($workOrder->status, ['TICKET_REGISTERED', 'REQUESTED'], true)
                    ? 'Pit Servis #1 (Car Lift)'
                    : $workOrder->parking_bay_location,
            ]);

            if (in_array($nextStatus, ['INSPECTION_DIAGNOSING', 'ESTIMATION_APPROVED', 'WAITING_PAYMENT_APPROVAL', 'PAID_READY_TO_EXECUTE', 'IN_PROGRESS'], true)) {
                Mechanic::whereIn('id', $mechanicIds)
                    ->whereNotIn('status', ['OFF', 'INACTIVE'])
                    ->update(['status' => 'ON_DUTY']);
            }

            AuditLog::create([
                'user_id' => $currentUser->id,
                'action' => 'REASSIGN_WORKSHOP_MECHANIC',
                'module' => 'WORKSHOP',
                'record_id' => $workOrder->id,
                'payload' => json_encode(['oldMechanicIds' => $oldMechanicIds, 'newMechanicIds' => $mechanicIds]),
                'ip_address' => request()->ip(),
            ]);

            return $workOrder->load($this->defaultRelations());
        });
    }

    /**
     * SA input hasil pemeriksaan mekanik & memilih sparepart di SPK.
     * Penambahan item sparepart langsung memotong stok gudang secara atomik (lockForUpdate) agar sinkron
     * secara real-time dengan transaksi Kasir Sparepart dan mencegah race condition.
     */
    public function submitChecklistAndPartsRequisition(int $workOrderId, array $data, User $currentUser): WorkOrder
    {
        return DB::transaction(function () use ($workOrderId, $data, $currentUser) {
            $workOrder = WorkOrder::lockForUpdate()->findOrFail($workOrderId);

            if (!in_array($workOrder->status, ['INSPECTION_DIAGNOSING', 'TICKET_REGISTERED', 'REQUESTED', 'ESTIMATION_APPROVED', 'WAITING_PAYMENT_APPROVAL'], true)) {
                throw new BadRequestHttpException('Estimasi pengerjaan hanya dapat diubah sebelum servis dikonfirmasi mulai.');
            }

            // Opsional sinkronisasi mekanik jika dikirim bersamaan
            $incomingMechanicIds = $this->extractMechanicIds($data);
            if (!empty($incomingMechanicIds)) {
                $oldMechanicIds = $this->getWorkOrderMechanicIds($workOrder);
                $removedIds = array_diff($oldMechanicIds, $incomingMechanicIds);
                $workOrder->mechanics()->sync($incomingMechanicIds);
                foreach ($removedIds as $remId) {
                    $this->releaseMechanicIfIdle((int) $remId, $workOrder->id);
                }
                Mechanic::whereIn('id', $incomingMechanicIds)
                    ->whereNotIn('status', ['OFF', 'INACTIVE'])
                    ->update(['status' => 'ON_DUTY']);
                $workOrder->mechanic_id = $incomingMechanicIds[0];
            }

            $laborCost = (float) ($data['labor_cost'] ?? $workOrder->labor_cost ?? 150000);
            $checklistData = $data['standard_checklist_data'] ?? $workOrder->standard_checklist_data;
            $handwrittenNotes = $data['mechanic_handwritten_notes'] ?? $workOrder->mechanic_handwritten_notes;
            $diagnosticResult = $data['diagnostic_result'] ?? $workOrder->diagnostic_result;
            $mileage = isset($data['current_mileage']) ? (int) $data['current_mileage'] : $workOrder->current_mileage;

            if (isset($data['parts']) && is_array($data['parts'])) {
                $existingRows = WorkOrderPart::where('work_order_id', $workOrder->id)
                    ->get()
                    ->keyBy('spare_part_id');

                $desiredMap = [];
                foreach ($data['parts'] as $p) {
                    $partId = (int) ($p['spare_part_id'] ?? 0);
                    $qty = max(0, (int) ($p['quantity'] ?? 0));
                    if ($partId > 0 && $qty > 0) {
                        $desiredMap[$partId] = ($desiredMap[$partId] ?? 0) + $qty;
                    }
                }

                $allPartIds = array_values(array_unique(array_merge(
                    $existingRows->keys()->map(fn ($id) => (int) $id)->all(),
                    array_keys($desiredMap)
                )));
                sort($allPartIds);

                foreach ($allPartIds as $partId) {
                    /** @var WorkOrderPart|null $existing */
                    $existing = $existingRows->get($partId);
                    $alreadyDeducted = ($existing && $existing->stock_deducted) ? (int) $existing->quantity : 0;
                    $targetQty = (int) ($desiredMap[$partId] ?? 0);
                    $delta = $targetQty - $alreadyDeducted;

                    $sparePart = SparePart::lockForUpdate()->findOrFail($partId);

                    if ($delta > 0) {
                        if ($sparePart->stock_quantity < $delta) {
                            throw new ConflictHttpException(
                                "Stok suku cadang '{$sparePart->name}' ({$sparePart->part_number}) tidak mencukupi di gudang. Dibutuhkan tambahan: {$delta}, Tersedia: {$sparePart->stock_quantity} (TC-WKS-01)."
                            );
                        }
                        $newStock = $sparePart->stock_quantity - $delta;
                        $sparePart->update(['stock_quantity' => $newStock]);

                        SparePartStockHistory::create([
                            'spare_part_id' => $sparePart->id,
                            'type' => 'CONSUMPTION_WORK_ORDER',
                            'quantity_delta' => -$delta,
                            'balance_after' => $newStock,
                            'reference_note' => "Alokasi sparepart SPK #{$workOrder->order_number}",
                        ]);
                    } elseif ($delta < 0) {
                        $returnQty = abs($delta);
                        $newStock = $sparePart->stock_quantity + $returnQty;
                        $sparePart->update(['stock_quantity' => $newStock]);

                        SparePartStockHistory::create([
                            'spare_part_id' => $sparePart->id,
                            'type' => 'RESTOCK',
                            'quantity_delta' => $returnQty,
                            'balance_after' => $newStock,
                            'reference_note' => "Pengembalian stok perubahan item SPK #{$workOrder->order_number}",
                        ]);
                    }

                    if ($targetQty > 0) {
                        $subtotal = bcmul((string) $sparePart->unit_price, (string) $targetQty, 2);
                        if ($existing) {
                            $existing->update([
                                'quantity' => $targetQty,
                                'unit_price' => $sparePart->unit_price,
                                'subtotal' => $subtotal,
                                'stock_deducted' => true,
                            ]);
                        } else {
                            WorkOrderPart::create([
                                'work_order_id' => $workOrder->id,
                                'spare_part_id' => $sparePart->id,
                                'quantity' => $targetQty,
                                'unit_price' => $sparePart->unit_price,
                                'subtotal' => $subtotal,
                                'stock_deducted' => true,
                            ]);
                        }
                    } elseif ($existing) {
                        $existing->delete();
                    }
                }
            }

            $totalPartsCost = (float) WorkOrderPart::where('work_order_id', $workOrder->id)->sum('subtotal');
            $grossTotal = $laborCost + $totalPartsCost;

            // Garansi Aftersales Showroom 1 Tahun: subsidi biaya jasa saja (sparepart tetap berbayar)
            $isWarranty = (bool) ($data['is_aftersales_warranty'] ?? $workOrder->is_aftersales_warranty);
            $discountAmount = 0;
            if ($isWarranty) {
                $requestedDiscount = isset($data['warranty_discount_amount'])
                    ? (float) $data['warranty_discount_amount']
                    : $laborCost;
                $discountAmount = min($laborCost, max(0, $requestedDiscount));
            }
            $netTotal = max(0, $grossTotal - $discountAmount);

            $targetStatus = 'ESTIMATION_APPROVED';

            $workOrder->update([
                'current_mileage' => $mileage,
                'labor_cost' => $laborCost,
                'parts_cost' => $totalPartsCost,
                'warranty_discount_amount' => $discountAmount,
                'is_aftersales_warranty' => $isWarranty,
                'total_cost' => $netTotal,
                'standard_checklist_data' => $checklistData,
                'mechanic_handwritten_notes' => $handwrittenNotes,
                'diagnostic_result' => $diagnosticResult,
                'status' => $targetStatus,
            ]);

            AuditLog::create([
                'user_id' => $currentUser->id,
                'action' => 'SUBMIT_SERVICE_ESTIMATION',
                'module' => 'WORKSHOP',
                'record_id' => $workOrder->id,
                'payload' => json_encode([
                    'totalCost' => $netTotal,
                    'laborCost' => $laborCost,
                    'partsCost' => $totalPartsCost,
                    'discount' => $discountAmount,
                    'status' => $targetStatus,
                ]),
                'ip_address' => request()->ip(),
            ]);

            return $workOrder->load($this->defaultRelations());
        });
    }

    /**
     * Customer setuju setelah negosiasi -> SA konfirmasi dan mekanik mulai mengerjakan servis (IN_PROGRESS).
     * Untuk item part yang belum terpotong stoknya (mis. data lama/legacy), potong secara atomik di sini (TC-WKS-01).
     */
    public function startServiceExecution(int $workOrderId, User $currentUser): WorkOrder
    {
        return DB::transaction(function () use ($workOrderId, $currentUser) {
            $workOrder = WorkOrder::lockForUpdate()->findOrFail($workOrderId);

            if (!in_array($workOrder->status, ['ESTIMATION_APPROVED', 'INSPECTION_DIAGNOSING', 'WAITING_PAYMENT_APPROVAL', 'PAID_READY_TO_EXECUTE', 'REQUESTED'], true)) {
                throw new BadRequestHttpException('Pengerjaan fisik hanya dapat dimulai dari tahap pemeriksaan atau estimasi.');
            }

            $pendingParts = WorkOrderPart::where('work_order_id', $workOrder->id)
                ->where('stock_deducted', false)
                ->orderBy('spare_part_id')
                ->get();

            // 1. Verifikasi kecukupan stok untuk item yang belum dialokasikan
            foreach ($pendingParts as $part) {
                $sparePart = SparePart::lockForUpdate()->find($part->spare_part_id);
                if (!$sparePart) {
                    throw new ConflictHttpException(
                        "Suku cadang dengan ID #{$part->spare_part_id} tidak ditemukan di master gudang (TC-WKS-01)."
                    );
                }
                if ($sparePart->stock_quantity < $part->quantity) {
                    throw new ConflictHttpException(
                        "Stok suku cadang '{$sparePart->name}' ({$sparePart->part_number}) tidak mencukupi di gudang. Dibutuhkan: {$part->quantity}, Tersedia: {$sparePart->stock_quantity} (TC-WKS-01)."
                    );
                }
            }

            // 2. Potong stok gudang secara atomik
            foreach ($pendingParts as $part) {
                $sparePart = SparePart::lockForUpdate()->find($part->spare_part_id);
                $newStock = $sparePart->stock_quantity - $part->quantity;
                $sparePart->update(['stock_quantity' => $newStock]);

                SparePartStockHistory::create([
                    'spare_part_id' => $sparePart->id,
                    'type' => 'CONSUMPTION_WORK_ORDER',
                    'quantity_delta' => -$part->quantity,
                    'balance_after' => $newStock,
                    'reference_note' => "Eksekusi pengerjaan Servis AutoMobil SPK #{$workOrder->order_number}",
                ]);

                $part->update(['stock_deducted' => true]);
            }

            $workOrder->update([
                'status' => 'IN_PROGRESS',
                'confirmed_at' => $workOrder->confirmed_at ?? now(),
            ]);

            $mechanicIds = $this->getWorkOrderMechanicIds($workOrder);
            if (!empty($mechanicIds)) {
                Mechanic::whereIn('id', $mechanicIds)
                    ->whereNotIn('status', ['OFF', 'INACTIVE'])
                    ->update(['status' => 'ON_DUTY']);
            }

            AuditLog::create([
                'user_id' => $currentUser->id,
                'action' => 'START_SERVICE_EXECUTION',
                'module' => 'WORKSHOP',
                'record_id' => $workOrder->id,
                'payload' => json_encode(['orderNumber' => $workOrder->order_number]),
                'ip_address' => request()->ip(),
            ]);

            return $workOrder->load($this->defaultRelations());
        });
    }

    /**
     * Menyelesaikan servis kendaraan (COMPLETED).
     * - Seluruh mekanik yang ditugaskan kembali AVAILABLE + masing-masing mendapat +15 poin KPI tetap.
     * - INTERNAL_RECONDITION menambah HPP unit showroom tanpa tagihan kasir.
     * - Garansi Rp 0 selesai sebagai WAIVED_WARRANTY tanpa tagihan kasir.
     * - Servis berbayar otomatis menerbitkan tagihan PENDING_VERIFICATION ke Kasir Bengkel.
     */
    public function completeService(int $workOrderId, array $data, User $currentUser): WorkOrder
    {
        return DB::transaction(function () use ($workOrderId, $data, $currentUser) {
            $workOrder = WorkOrder::lockForUpdate()->findOrFail($workOrderId);

            if ($workOrder->status !== 'IN_PROGRESS') {
                throw new BadRequestHttpException('Hanya SPK dengan status IN_PROGRESS yang dapat diselesaikan.');
            }

            $laborCost = isset($data['labor_cost']) && $data['labor_cost'] !== null
                ? (float) $data['labor_cost']
                : (float) $workOrder->labor_cost;

            $partsCost = (float) $workOrder->parts_cost;
            $discount = $workOrder->is_aftersales_warranty
                ? min($laborCost, (float) $workOrder->warranty_discount_amount)
                : 0.0;
            $totalCost = max(0, ($laborCost + $partsCost) - $discount);

            $dateStr = now()->format('Ymd');
            $randSuffix = str_pad((string) mt_rand(1000, 9999), 4, '0', STR_PAD_LEFT);
            $invoiceNumber = $workOrder->invoice_number ?? "INV-WKS-{$dateStr}-{$randSuffix}";

            $paymentStatus = 'PENDING_VERIFICATION';
            $paidAt = null;
            $paymentMethod = null;

            if ($workOrder->service_type === 'INTERNAL_RECONDITION') {
                $paymentStatus = 'WAIVED_INTERNAL';
                $paidAt = now();
                $paymentMethod = 'INTERNAL_HPP';
            } elseif ($totalCost <= 0) {
                $paymentStatus = 'WAIVED_WARRANTY';
                $paidAt = now();
                $paymentMethod = 'AFTER_SALES_WARRANTY';
            }

            $updatePayload = [
                'status' => 'COMPLETED',
                'payment_status' => $paymentStatus,
                'invoice_number' => $invoiceNumber,
                'paid_at' => $paidAt,
                'payment_method' => $paymentMethod,
                'labor_cost' => $laborCost,
                'parts_cost' => $partsCost,
                'warranty_discount_amount' => $discount,
                'total_cost' => $totalCost,
                'actions_taken' => $data['actions_taken'] ?? $workOrder->actions_taken ?? 'Pengerjaan servis berkala selesai diuji coba.',
                'completed_at' => now(),
            ];

            if (!empty($data['diagnostic_result'])) {
                $updatePayload['diagnostic_result'] = $data['diagnostic_result'];
            }

            $workOrder->update($updatePayload);

            // Teruskan tagihan ke Kasir Bengkel hanya jika servis berbayar (bukan rekondisi internal / garansi Rp 0)
            if ($paymentStatus === 'PENDING_VERIFICATION') {
                Payment::firstOrCreate(
                    ['work_order_id' => $workOrder->id],
                    [
                        'payment_number' => "PAY-WKS-{$dateStr}-{$randSuffix}",
                        'transaction_category' => 'WORKSHOP',
                        'amount' => $totalCost,
                        'payment_type' => 'SERVICE_FEE',
                        'payment_method' => 'PENDING',
                        'reference_proof' => "Tagihan Servis Bengkel SPK #{$workOrder->order_number} (Faktur #{$invoiceNumber})",
                        'status' => 'PENDING_VERIFICATION',
                        'paid_at' => now(),
                    ]
                );
            }

            // Kapitalisasi HPP kendaraan stok showroom HANYA untuk rekondisi internal
            if ($workOrder->service_type === 'INTERNAL_RECONDITION' && $workOrder->vehicle_id) {
                $vehicle = $workOrder->vehicle()->lockForUpdate()->first();
                if ($vehicle) {
                    $vehicle->purchase_cost = bcadd((string) $vehicle->purchase_cost, (string) $totalCost, 2);
                    $vehicle->save();
                }
            }

            // Berikan Poin KPI tetap (+15 poin per SPK selesai) kepada setiap mekanik yang ditugaskan & bebaskan bila idle
            $mechanicIds = $this->getWorkOrderMechanicIds($workOrder);
            if (!empty($mechanicIds)) {
                $kpiReward = 15;
                $mechanics = Mechanic::lockForUpdate()->whereIn('id', $mechanicIds)->get();
                foreach ($mechanics as $mechanic) {
                    $mechanic->increment('kpi_points', $kpiReward);
                    $mechanic->increment('completed_jobs_count', 1);

                    MechanicEvaluation::create([
                        'mechanic_id' => $mechanic->id,
                        'recorded_by_id' => $currentUser->id,
                        'work_order_id' => $workOrder->id,
                        'type' => 'KPI_JOB_COMPLETION',
                        'points_delta' => $kpiReward,
                        'title' => "Penyelesaian Servis SPK #{$workOrder->order_number}",
                        'description' => "Penyelesaian servis kendaraan tuntas sesuai standar bengkel (+{$kpiReward} poin KPI tetap).",
                        'incident_date' => now()->toDateString(),
                    ]);

                    $this->releaseMechanicIfIdle($mechanic->id, $workOrder->id);
                }
            }

            AuditLog::create([
                'user_id' => $currentUser->id,
                'action' => 'COMPLETE_WORK_ORDER',
                'module' => 'WORKSHOP',
                'record_id' => $workOrder->id,
                'payload' => json_encode([
                    'orderNumber' => $workOrder->order_number,
                    'paymentStatus' => $paymentStatus,
                    'totalCost' => $totalCost,
                ]),
                'ip_address' => request()->ip(),
            ]);

            return $workOrder->load($this->defaultRelations());
        });
    }

    /**
     * Mempersiapkan data cetak Lembar Estimasi (Belum Confirm) maupun Invoice Resmi AutoMobil.
     */
    public function getInvoicePrintData(int $workOrderId): array
    {
        $workOrder = WorkOrder::with([
            'customer',
            'vehicle.variant.model.brand',
            'mechanic',
            'mechanics',
            'partsUsed.sparePart',
            'payments.verifiedBy',
        ])->findOrFail($workOrderId);

        $verifiedPayment = $workOrder->payments()->where('status', 'VERIFIED')->with('verifiedBy')->latest()->first();

        $isCompleted = in_array($workOrder->status, ['COMPLETED', 'CLOSED'], true);
        $isWaived = in_array($workOrder->payment_status, ['WAIVED_INTERNAL', 'WAIVED_WARRANTY'], true);
        $isPaid = $workOrder->payment_status === 'PAID' || $isWaived || (bool) $verifiedPayment;

        if (!$isCompleted) {
            $printStage = 'ESTIMATION';
            $documentTitle = 'LEMBAR ESTIMASI SERVIS (BELUM KONFIRMASI)';
            $watermark = 'ESTIMASI — BELUM KONFIRMASI';
        } elseif ($isPaid) {
            $printStage = 'PAID';
            $documentTitle = 'INVOICE RESMI SERVIS';
            $watermark = 'LUNAS / VERIFIED';
        } else {
            $printStage = 'UNPAID_INVOICE';
            $documentTitle = 'INVOICE TAGIHAN SERVIS (BAWA KE KASIR)';
            $watermark = 'MENUNGGU PEMBAYARAN KASIR';
        }

        return [
            'dealership' => [
                'name' => 'AutoMobil',
                'division' => 'Bengkel & Service Center',
                'address' => 'Jl. Boulevard Otomotif Raya No. 88, Jakarta Selatan',
                'phone' => '(021) 8899-2345',
                'officialWebsite' => 'https://automobil.id',
            ],
            'printStage' => $printStage,
            'documentTitle' => $documentTitle,
            'isPaid' => $isPaid,
            'paymentStatus' => $workOrder->payment_status ?? 'UNPAID',
            'workOrderStatus' => $workOrder->status,
            'serviceType' => $workOrder->service_type,
            'invoiceNumber' => $workOrder->invoice_number ?? "EST-{$workOrder->order_number}",
            'intakeTicketNumber' => $workOrder->intake_ticket_number,
            'queueNumber' => $workOrder->queue_number,
            'orderNumber' => $workOrder->order_number,
            'transactionDate' => $workOrder->paid_at?->toIso8601String()
                ?? $workOrder->completed_at?->toIso8601String()
                ?? $workOrder->updated_at?->toIso8601String()
                ?? now()->toIso8601String(),
            'paymentMethod' => $verifiedPayment?->payment_method ?? $workOrder->payment_method ?? 'BELUM DIBAYAR',
            'isAftersalesWarranty' => (bool) $workOrder->is_aftersales_warranty,
            'customer' => [
                'fullName' => $workOrder->customer?->fullName ?? 'Pelanggan Umum',
                'phone' => $workOrder->customer?->phone ?? '-',
                'address' => $workOrder->customer?->address ?? '-',
            ],
            'vehicle' => [
                'name' => $workOrder->display_vehicle_name,
                'plateNumber' => $workOrder->display_license_plate,
                'mileage' => $workOrder->current_mileage,
                'vin' => $workOrder->vehicle?->vin ?? '-',
            ],
            'mechanic' => [
                'name' => $workOrder->mechanics->isNotEmpty()
                    ? $workOrder->mechanics->pluck('name')->implode(', ')
                    : ($workOrder->mechanic?->name ?? 'Teknisi AutoMobil'),
                'code' => $workOrder->mechanics->isNotEmpty()
                    ? $workOrder->mechanics->pluck('code')->implode(', ')
                    : ($workOrder->mechanic?->code ?? 'MCH-01'),
            ],
            'mechanics' => $workOrder->mechanics->isNotEmpty()
                ? $workOrder->mechanics->map(fn ($m) => ['id' => $m->id, 'name' => $m->name, 'code' => $m->code])->values()
                : ($workOrder->mechanic ? [['id' => $workOrder->mechanic->id, 'name' => $workOrder->mechanic->name, 'code' => $workOrder->mechanic->code]] : []),
            'complaint' => $workOrder->customer_complaint,
            'diagnosticResult' => $workOrder->diagnostic_result,
            'mechanicNotes' => $workOrder->mechanic_handwritten_notes,
            'actionsTaken' => $workOrder->actions_taken,
            'services' => [
                [
                    'name' => 'Ongkos Kerja Jasa Mekanik AutoMobil',
                    'category' => 'JASA_SERVIS',
                    'cost' => (float) $workOrder->labor_cost,
                ],
            ],
            'parts' => $workOrder->partsUsed->map(function ($p) {
                return [
                    'partNumber' => $p->sparePart?->part_number ?? '-',
                    'name' => $p->sparePart?->name ?? 'Suku Cadang',
                    'quantity' => $p->quantity,
                    'unitOfMeasure' => $p->sparePart?->unit_of_measure ?? 'PCS',
                    'unitPrice' => (float) $p->unit_price,
                    'subtotal' => (float) $p->subtotal,
                ];
            }),
            'financial' => [
                'laborCost' => (float) $workOrder->labor_cost,
                'partsCost' => (float) $workOrder->parts_cost,
                'grossTotal' => (float) ($workOrder->labor_cost + $workOrder->parts_cost),
                'warrantyDiscount' => (float) $workOrder->warranty_discount_amount,
                'grandTotal' => (float) $workOrder->total_cost,
                'cashReceived' => $verifiedPayment?->cash_received !== null ? (float) $verifiedPayment->cash_received : null,
                'changeAmount' => $verifiedPayment?->change_amount !== null ? (float) $verifiedPayment->change_amount : null,
            ],
            'verifiedBy' => $verifiedPayment?->verifiedBy ? [
                'fullName' => $verifiedPayment->verifiedBy->full_name,
                'role' => $verifiedPayment->verifiedBy->role,
            ] : null,
            'watermark' => $watermark,
        ];
    }

    /**
     * Mengambil riwayat kendaraan yang telah selesai diservis (Log Service).
     */
    public function getServiceLogs(array $filters = []): array
    {
        $query = WorkOrder::with([
            'customer.user',
            'vehicle.variant.model.brand',
            'mechanic',
            'mechanics',
            'partsUsed.sparePart',
            'payments.verifiedBy',
        ])
        ->whereIn('status', ['COMPLETED', 'CLOSED'])
        ->orderBy('completed_at', 'desc')
        ->orderBy('updated_at', 'desc');

        if (!empty($filters['customer_user_id'])) {
            $customerUserId = (int) $filters['customer_user_id'];
            $query->whereHas('customer', fn ($cq) => $cq->where('user_id', $customerUserId));
        }

        if (!empty($filters['search'])) {
            $s = trim($filters['search']);
            $query->where(function ($q) use ($s) {
                $q->where('order_number', 'like', "%{$s}%")
                    ->orWhere('invoice_number', 'like', "%{$s}%")
                    ->orWhere('queue_number', 'like', "%{$s}%")
                    ->orWhere('external_license_plate', 'like', "%{$s}%")
                    ->orWhere('external_vehicle_name', 'like', "%{$s}%")
                    ->orWhereHas('vehicle', function ($vq) use ($s) {
                        $vq->where('plate_number', 'like', "%{$s}%")
                            ->orWhere('vin', 'like', "%{$s}%");
                    })
                    ->orWhereHas('customer', function ($cq) use ($s) {
                        $cq->where('full_name', 'like', "%{$s}%")
                            ->orWhere('phone', 'like', "%{$s}%");
                    });
            });
        }

        if (!empty($filters['mechanic_id'])) {
            $mId = (int) $filters['mechanic_id'];
            $query->where(function ($q) use ($mId) {
                $q->where('mechanic_id', $mId)
                    ->orWhereHas('mechanics', fn ($mq) => $mq->where('mechanics.id', $mId));
            });
        }

        if (!empty($filters['service_type'])) {
            $query->where('service_type', $filters['service_type']);
        }

        return $query->get()->toArray();
    }

    public function createWorkOrder(array $data, User $currentUser): WorkOrder
    {
        $data['status'] = $data['status'] ?? 'REQUESTED';
        $data['auto_dispatch'] = $data['auto_dispatch'] ?? false;
        return $this->createIntakeTicket($data, $currentUser, 'CREATE_WORK_ORDER');
    }

    public function startWorkOrder(int $workOrderId, User $currentUser): WorkOrder
    {
        return $this->startServiceExecution($workOrderId, $currentUser);
    }

    public function completeWorkOrder(int $workOrderId, array $data, User $currentUser): WorkOrder
    {
        return $this->completeService($workOrderId, $data, $currentUser);
    }

    public function addPartToWorkOrder(int $workOrderId, array $data, User $currentUser): WorkOrder
    {
        return DB::transaction(function () use ($workOrderId, $data) {
            $workOrder = WorkOrder::lockForUpdate()->findOrFail($workOrderId);
            $sparePart = SparePart::lockForUpdate()->findOrFail($data['spare_part_id']);
            $quantity = (int) $data['quantity'];

            if (in_array($workOrder->status, ['COMPLETED', 'CLOSED', 'CANCELLED'], true)) {
                throw new BadRequestHttpException('Tidak dapat menambahkan suku cadang pada SPK yang sudah selesai atau dibatalkan.');
            }

            $existingPart = WorkOrderPart::where('work_order_id', $workOrder->id)
                ->where('spare_part_id', $sparePart->id)
                ->first();

            // Hitung kebutuhan stok baru secara real-time agar selaras dengan Kasir Sparepart (anti race condition)
            $additionalDeductQty = $quantity;
            if ($existingPart && !$existingPart->stock_deducted) {
                $additionalDeductQty += $existingPart->quantity;
            }

            if ($sparePart->stock_quantity < $additionalDeductQty) {
                throw new ConflictHttpException("Stok suku cadang tidak mencukupi di gudang (TC-WKS-01).");
            }

            $newStock = $sparePart->stock_quantity - $additionalDeductQty;
            $sparePart->update(['stock_quantity' => $newStock]);

            SparePartStockHistory::create([
                'spare_part_id' => $sparePart->id,
                'type' => 'CONSUMPTION_WORK_ORDER',
                'quantity_delta' => -$additionalDeductQty,
                'balance_after' => $newStock,
                'reference_note' => "Penambahan suku cadang pada SPK #{$workOrder->order_number}",
            ]);

            $unitPrice = $sparePart->unit_price;
            if ($existingPart) {
                $existingPart->quantity += $quantity;
                $existingPart->subtotal = bcmul((string) $existingPart->unit_price, (string) $existingPart->quantity, 2);
                $existingPart->stock_deducted = true;
                $existingPart->save();
            } else {
                $subtotal = bcmul((string) $unitPrice, (string) $quantity, 2);
                WorkOrderPart::create([
                    'work_order_id' => $workOrder->id,
                    'spare_part_id' => $sparePart->id,
                    'quantity' => $quantity,
                    'unit_price' => $unitPrice,
                    'subtotal' => $subtotal,
                    'stock_deducted' => true,
                ]);
            }

            $totalPartsCost = (float) WorkOrderPart::where('work_order_id', $workOrder->id)->sum('subtotal');
            $discount = $workOrder->is_aftersales_warranty ? (float) $workOrder->warranty_discount_amount : 0.0;
            $workOrder->parts_cost = $totalPartsCost;
            $workOrder->total_cost = max(0, ((float) $workOrder->labor_cost + $totalPartsCost) - $discount);
            $workOrder->save();

            return $workOrder->load($this->defaultRelations());
        });
    }

    public function cancelWorkOrder(int $workOrderId, User $currentUser): WorkOrder
    {
        return DB::transaction(function () use ($workOrderId, $currentUser) {
            $workOrder = WorkOrder::lockForUpdate()->findOrFail($workOrderId);

            if (in_array($workOrder->status, ['COMPLETED', 'CLOSED'], true)) {
                throw new BadRequestHttpException('Work Order yang telah selesai tidak dapat dibatalkan.');
            }

            // Pulihkan kembali seluruh stok suku cadang yang sudah dialokasikan/terpotong (TC-WKS-02)
            $deductedParts = WorkOrderPart::where('work_order_id', $workOrder->id)
                ->when($workOrder->status !== 'IN_PROGRESS', fn ($q) => $q->where('stock_deducted', true))
                ->orderBy('spare_part_id')
                ->get();

            foreach ($deductedParts as $part) {
                $sparePart = SparePart::lockForUpdate()->find($part->spare_part_id);
                if ($sparePart) {
                    $newStock = $sparePart->stock_quantity + $part->quantity;
                    $sparePart->update(['stock_quantity' => $newStock]);

                    SparePartStockHistory::create([
                        'spare_part_id' => $sparePart->id,
                        'type' => 'RESTOCK',
                        'quantity_delta' => $part->quantity,
                        'balance_after' => $newStock,
                        'reference_note' => "Pengembalian stok suku cadang akibat pembatalan Work Order #{$workOrder->order_number} (TC-WKS-02)",
                    ]);
                }
                $part->update(['stock_deducted' => false]);
            }

            $workOrder->update([
                'status' => 'CANCELLED',
                'payment_status' => 'CANCELLED',
            ]);

            $mechanicIds = $this->getWorkOrderMechanicIds($workOrder);
            foreach ($mechanicIds as $mechId) {
                $this->releaseMechanicIfIdle($mechId, $workOrder->id);
            }

            AuditLog::create([
                'user_id' => $currentUser->id,
                'action' => 'CANCEL_WORK_ORDER',
                'module' => 'WORKSHOP',
                'record_id' => $workOrder->id,
                'payload' => json_encode(['orderNumber' => $workOrder->order_number]),
                'ip_address' => request()->ip(),
            ]);

            return $workOrder->load($this->defaultRelations());
        });
    }

    /**
     * Kembalikan mekanik ke status AVAILABLE jika tidak memiliki SPK aktif lain di pit/pengerjaan.
     */
    protected function releaseMechanicIfIdle(int $mechanicId, int $excludeWorkOrderId): bool
    {
        $activeCount = WorkOrder::where('id', '!=', $excludeWorkOrderId)
            ->whereIn('status', ['INSPECTION_DIAGNOSING', 'ESTIMATION_APPROVED', 'WAITING_PAYMENT_APPROVAL', 'PAID_READY_TO_EXECUTE', 'IN_PROGRESS'])
            ->where(function ($q) use ($mechanicId) {
                $q->where('mechanic_id', $mechanicId)
                    ->orWhereHas('mechanics', fn ($mq) => $mq->where('mechanics.id', $mechanicId));
            })
            ->count();

        if ($activeCount === 0) {
            Mechanic::where('id', $mechanicId)
                ->whereNotIn('status', ['OFF', 'INACTIVE'])
                ->update(['status' => 'AVAILABLE']);
            return true;
        }

        return false;
    }
}
