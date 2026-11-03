<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\SparePart;
use App\Models\SparePartStockHistory;
use App\Models\User;
use App\Models\WorkOrder;
use App\Models\WorkOrderPart;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/**
 * Service pengelola modul Bengkel & Surat Perintah Kerja / Work Order (Modul 9).
 * Menegakkan Invariant TC-WKS-01 & TC-WKS-02:
 * 1. Pemotongan stok kuantitas suku cadang secara atomik saat pengerjaan servis dimulai (IN_PROGRESS).
 * 2. Validasi ketersediaan stok; melempar INSUFFICIENT_SPARE_PART_STOCK jika stok tidak cukup.
 * 3. Pemulihan stok suku cadang (reversal) secara otomatis jika Work Order yang sedang dikerjakan dibatalkan (CANCELLED).
 */
class WorkshopWorkOrderService
{
    /**
     * Membuat Work Order (SPK Servis) baru.
     */
    public function createWorkOrder(array $data, User $currentUser): WorkOrder
    {
        $dateStr = now()->format('Ymd');
        $randSuffix = str_pad((string) mt_rand(1000, 9999), 4, '0', STR_PAD_LEFT);
        $orderNumber = "WO-{$dateStr}-{$randSuffix}";

        return WorkOrder::create([
            'order_number' => $orderNumber,
            'customer_id' => $data['customer_id'],
            'vehicle_id' => $data['vehicle_id'],
            'assigned_mechanic_id' => $data['assigned_mechanic_id'] ?? null,
            'current_mileage' => $data['current_mileage'],
            'customer_complaint' => $data['customer_complaint'],
            'scheduled_date' => $data['scheduled_date'] ?? now(),
            'status' => 'REQUESTED',
            'labor_cost' => 0,
            'parts_cost' => 0,
            'total_cost' => 0,
        ])->load(['customer', 'vehicle.variant.model.brand', 'assignedMechanic', 'partsUsed.sparePart']);
    }

    /**
     * Menambahkan suku cadang ke dalam Work Order (atomik).
     */
    public function addPartToWorkOrder(int $workOrderId, array $data, User $currentUser): WorkOrder
    {
        return DB::transaction(function () use ($workOrderId, $data, $currentUser) {
            $workOrder = WorkOrder::lockForUpdate()->findOrFail($workOrderId);

            if (in_array($workOrder->status, ['COMPLETED', 'CANCELLED'], true)) {
                throw new BadRequestHttpException('Tidak dapat menambahkan suku cadang pada Work Order yang telah selesai atau dibatalkan.');
            }

            $sparePart = SparePart::lockForUpdate()->findOrFail($data['spare_part_id']);
            $quantity = (int) $data['quantity'];

            // Jika status work order sudah IN_PROGRESS, mutasi stok langsung dikurangi
            if ($workOrder->status === 'IN_PROGRESS') {
                if ($sparePart->stock_quantity < $quantity) {
                    throw new ConflictHttpException(
                        "Stok suku cadang '{$sparePart->name}' ({$sparePart->part_number}) tidak mencukupi. Dibutuhkan: {$quantity}, Tersedia: {$sparePart->stock_quantity} (Invariant TC-WKS-01)."
                    );
                }

                $newStock = $sparePart->stock_quantity - $quantity;
                $sparePart->update(['stock_quantity' => $newStock]);

                SparePartStockHistory::create([
                    'spare_part_id' => $sparePart->id,
                    'type' => 'CONSUMPTION_WORK_ORDER',
                    'quantity_delta' => -$quantity,
                    'balance_after' => $newStock,
                    'reference_note' => "Penambahan suku cadang saat pengerjaan Work Order #{$workOrder->order_number}",
                ]);
            }

            $unitPrice = $sparePart->unit_price;
            $subtotal = bcmul((string) $unitPrice, (string) $quantity, 2);

            WorkOrderPart::create([
                'work_order_id' => $workOrder->id,
                'spare_part_id' => $sparePart->id,
                'quantity' => $quantity,
                'unit_price' => $unitPrice,
                'subtotal' => $subtotal,
            ]);

            // Hitung ulang akumulasi parts_cost dan total_cost
            $totalPartsCost = WorkOrderPart::where('work_order_id', $workOrder->id)->sum('subtotal');
            $workOrder->parts_cost = $totalPartsCost;
            $workOrder->total_cost = bcadd((string) $workOrder->labor_cost, (string) $totalPartsCost, 2);
            $workOrder->save();

            return $workOrder->load(['customer', 'vehicle.variant.model.brand', 'assignedMechanic', 'partsUsed.sparePart']);
        });
    }

    /**
     * Memulai pengerjaan Work Order (IN_PROGRESS) dan memotong stok seluruh part yang tercatat secara atomik (TC-WKS-01).
     */
    public function startWorkOrder(int $workOrderId, User $currentUser): WorkOrder
    {
        return DB::transaction(function () use ($workOrderId, $currentUser) {
            $workOrder = WorkOrder::lockForUpdate()->findOrFail($workOrderId);

            if ($workOrder->status !== 'REQUESTED') {
                throw new BadRequestHttpException("Pengerjaan hanya dapat dimulai dari status REQUESTED (Status saat ini: {$workOrder->status}).");
            }

            $partsUsed = WorkOrderPart::where('work_order_id', $workOrder->id)->get();

            // 1. Verifikasi ketersediaan stok untuk semua suku cadang
            foreach ($partsUsed as $part) {
                $sparePart = SparePart::lockForUpdate()->find($part->spare_part_id);
                if (! $sparePart || $sparePart->stock_quantity < $part->quantity) {
                    $available = $sparePart ? $sparePart->stock_quantity : 0;
                    throw new ConflictHttpException(
                        "Stok suku cadang '{$sparePart->name}' ({$sparePart->part_number}) tidak mencukupi. Dibutuhkan: {$part->quantity}, Tersedia: {$available} (Invariant TC-WKS-01)."
                    );
                }
            }

            // 2. Eksekusi pengurangan kuantitas dan catat riwayat mutasi
            foreach ($partsUsed as $part) {
                $sparePart = SparePart::lockForUpdate()->find($part->spare_part_id);
                $newStock = $sparePart->stock_quantity - $part->quantity;
                $sparePart->update(['stock_quantity' => $newStock]);

                SparePartStockHistory::create([
                    'spare_part_id' => $sparePart->id,
                    'type' => 'CONSUMPTION_WORK_ORDER',
                    'quantity_delta' => -$part->quantity,
                    'balance_after' => $newStock,
                    'reference_note' => "Mulai pengerjaan Work Order #{$workOrder->order_number}",
                ]);
            }

            $workOrder->update(['status' => 'IN_PROGRESS']);

            AuditLog::create([
                'user_id' => $currentUser->id,
                'action' => 'START_WORK_ORDER',
                'module' => 'WORKSHOP',
                'record_id' => $workOrder->id,
                'payload' => json_encode(['orderNumber' => $workOrder->order_number]),
                'ip_address' => request()->ip(),
            ]);

            return $workOrder->load(['customer', 'vehicle.variant.model.brand', 'assignedMechanic', 'partsUsed.sparePart']);
        });
    }

    /**
     * Menyelesaikan pengerjaan Work Order (COMPLETED).
     */
    public function completeWorkOrder(int $workOrderId, array $data, User $currentUser): WorkOrder
    {
        return DB::transaction(function () use ($workOrderId, $data, $currentUser) {
            $workOrder = WorkOrder::lockForUpdate()->findOrFail($workOrderId);

            if ($workOrder->status !== 'IN_PROGRESS') {
                throw new BadRequestHttpException("Hanya Work Order dengan status IN_PROGRESS yang dapat diselesaikan.");
            }

            $laborCost = isset($data['labor_cost']) ? (float) $data['labor_cost'] : (float) $workOrder->labor_cost;
            $partsCost = (float) $workOrder->parts_cost;
            $totalCost = $laborCost + $partsCost;

            $workOrder->update([
                'status' => 'COMPLETED',
                'labor_cost' => $laborCost,
                'total_cost' => $totalCost,
                'diagnostic_result' => $data['diagnostic_result'] ?? $workOrder->diagnostic_result,
                'actions_taken' => $data['actions_taken'] ?? $workOrder->actions_taken,
                'completed_at' => now(),
            ]);

            return $workOrder->load(['customer', 'vehicle.variant.model.brand', 'assignedMechanic', 'partsUsed.sparePart']);
        });
    }

    /**
     * Membatalkan Work Order dan mengembalikan stok suku cadang jika sedang IN_PROGRESS (TC-WKS-02).
     */
    public function cancelWorkOrder(int $workOrderId, User $currentUser): WorkOrder
    {
        return DB::transaction(function () use ($workOrderId, $currentUser) {
            $workOrder = WorkOrder::lockForUpdate()->findOrFail($workOrderId);

            if ($workOrder->status === 'COMPLETED') {
                throw new BadRequestHttpException('Work Order yang telah selesai tidak dapat dibatalkan.');
            }

            // Jika status sebelumnya IN_PROGRESS, pulihkan kembali seluruh stok suku cadang
            if ($workOrder->status === 'IN_PROGRESS') {
                $partsUsed = WorkOrderPart::where('work_order_id', $workOrder->id)->get();
                foreach ($partsUsed as $part) {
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
                }
            }

            $workOrder->update(['status' => 'CANCELLED']);

            return $workOrder->load(['customer', 'vehicle.variant.model.brand', 'assignedMechanic', 'partsUsed.sparePart']);
        });
    }
}

