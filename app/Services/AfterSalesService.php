<?php

namespace App\Services;

use App\Models\SalesOrder;
use App\Models\ServiceReminder;
use App\Models\VehicleHandover;
use App\Models\Warranty;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpKernel\Exception\HttpException;

class AfterSalesService
{
    public const CHECKLIST_KEYS = [
        'cleanliness',
        'toolKit',
        'registrationDoc',
        'duplicateKeys',
        'manualBook',
        'firstAidKit',
        'fuelQuarter',
        'featureDemo',
        'physicalInspection',
        'signCustomer',
    ];

    public function getSummary(): array
    {
        $completedCount = VehicleHandover::where('status', 'COMPLETED')->count();
        $scheduledCount = VehicleHandover::whereIn('status', ['SCHEDULED', 'RESCHEDULED'])->count();
        $warrantiesCount = Warranty::where('status', 'ACTIVE')->count();
        $remindersCount = ServiceReminder::where('is_sent', false)->count();

        return [
            'totalCompleted' => $completedCount,
            'totalScheduled' => $scheduledCount,
            'scheduledHandovers' => $scheduledCount,
            'activeWarranties' => $warrantiesCount,
            'pendingReminders' => $remindersCount,
        ];
    }

    public function getEligibleOrders(): Collection
    {
        return SalesOrder::with(['customer', 'vehicle.variant.model.brand'])
            ->where('status', 'PAID')
            ->whereNotIn('id', VehicleHandover::select('sales_order_id'))
            ->orderBy('id', 'desc')
            ->get();
    }

    public function getHandovers(?string $status = null, ?int $customerUserId = null): Collection
    {
        $query = VehicleHandover::with(['salesOrder.customer', 'vehicle.variant.model.brand']);

        if ($status !== null && $status !== '') {
            $query->where('status', $status);
        }

        if ($customerUserId !== null) {
            $query->whereHas('salesOrder.customer', fn ($q) => $q->where('user_id', $customerUserId));
        }

        return $query->orderBy('scheduled_date', 'asc')->get();
    }

    public function getHandoverById(int $id): VehicleHandover
    {
        return VehicleHandover::with([
            'salesOrder.customer',
            'vehicle.variant.model.brand',
            'vehicle.warranties',
        ])->findOrFail($id);
    }

    public function scheduleHandover(array $data): VehicleHandover
    {
        return DB::transaction(function () use ($data) {
            $order = SalesOrder::where('id', $data['salesOrderId'])->lockForUpdate()->firstOrFail();

            if ($order->status !== 'PAID') {
                throw new HttpException(
                    422,
                    'Serah terima kendaraan (BASTK) hanya dapat didaftarkan untuk Surat Pesanan (SPK) yang telah lunas (status PAID).'
                );
            }

            if (VehicleHandover::where('sales_order_id', $order->id)->exists()) {
                throw new HttpException(422, 'Surat Pesanan (SPK) ini sudah memiliki jadwal BASTK.');
            }

            $handover = VehicleHandover::create([
                'sales_order_id' => $order->id,
                'vehicle_id' => $order->vehicle_id,
                'scheduled_date' => $data['scheduledDate'],
                'status' => 'SCHEDULED',
                'notes' => $data['notes'] ?? null,
            ]);

            return $handover->load(['salesOrder.customer', 'vehicle.variant.model.brand']);
        });
    }

    public function rescheduleHandover(int $id, array $data): VehicleHandover
    {
        return DB::transaction(function () use ($id, $data) {
            $handover = VehicleHandover::where('id', $id)->lockForUpdate()->firstOrFail();

            if ($handover->status === 'COMPLETED') {
                throw new HttpException(409, 'BASTK ini sudah selesai dan terkunci permanen.');
            }

            $handover->update([
                'scheduled_date' => $data['scheduledDate'],
                'status' => 'RESCHEDULED',
                'notes' => array_key_exists('notes', $data) ? $data['notes'] : $handover->notes,
            ]);

            return $handover->load(['salesOrder.customer', 'vehicle.variant.model.brand']);
        });
    }

    public function completeHandover(int $id, array $data): VehicleHandover
    {
        return DB::transaction(function () use ($id, $data) {
            $handover = VehicleHandover::with(['salesOrder', 'vehicle'])->where('id', $id)->lockForUpdate()->firstOrFail();
            if ($handover->status === 'COMPLETED') {
                throw new HttpException(409, 'BASTK ini sudah selesai dan terkunci permanen.');
            }
            $checklist = $this->validateAndNormalizeChecklist($data['checklist'] ?? []);
            $handover->update([
                'status' => 'COMPLETED',
                'actual_handover_date' => $data['actualHandoverDate'] ?? now(),
                'checklist_document' => json_encode($checklist),
                'customer_sign_url' => $data['customerSignUrl'] ?? $handover->customer_sign_url ?? 'SIGNED_DIGITALLY_ON_DELIVERY',
                'notes' => $data['notes'] ?? $handover->notes,
            ]);
            if (! Warranty::where('vehicle_id', $handover->vehicle_id)->exists()) {
                Warranty::create([
                    'vehicle_id' => $handover->vehicle_id,
                    'warranty_code' => $this->generateUniqueWarrantyCode(),
                    'duration_months' => 36,
                    'max_mileage' => 100000,
                    'start_date' => now(),
                    'end_date' => now()->addMonths(36),
                    'status' => 'ACTIVE',
                    'terms' => 'Garansi Resmi Pabrikan 3 Tahun / 100.000 KM AutoMobil IMS',
                ]);
            }
            $vin = $handover->vehicle?->vin ?? '-';
            $orderNumber = $handover->salesOrder?->order_number ?? '-';
            ServiceReminder::create([
                'customer_id' => $handover->salesOrder->customer_id,
                'reminder_date' => now()->addDays(30),
                'service_mileage' => 1000,
                'reminder_notes' => "Servis berkala perdana 1.000 KM / 1 bulan untuk unit {$vin} (SPK {$orderNumber}).",
                'is_sent' => false,
            ]);
            $handover->salesOrder->update(['status' => 'DELIVERED']);
            $handover->vehicle->update(['status' => 'SOLD']);
            return $handover->load(['salesOrder.customer', 'vehicle.variant.model.brand']);
        });
    }

    public function getWarranties(?int $vehicleId = null, ?int $customerUserId = null): Collection
    {
        $query = Warranty::with(['vehicle.variant.model.brand']);

        if ($vehicleId !== null) {
            $query->where('vehicle_id', $vehicleId);
        }

        if ($customerUserId !== null) {
            $query->whereHas('vehicle.salesOrders.customer', fn ($q) => $q->where('user_id', $customerUserId));
        }

        return $query->orderBy('id', 'desc')->get();
    }

    public function getWarrantyById(int $id): Warranty
    {
        return Warranty::with(['vehicle.variant.model.brand', 'vehicle.salesOrders.customer'])->findOrFail($id);
    }

    public function getReminders(?bool $isSent = null, ?int $customerId = null, ?int $customerUserId = null): Collection
    {
        $query = ServiceReminder::with('customer');

        if ($isSent !== null) {
            $query->where('is_sent', $isSent);
        }

        if ($customerId !== null) {
            $query->where('customer_id', $customerId);
        }

        if ($customerUserId !== null) {
            $query->whereHas('customer', fn ($q) => $q->where('user_id', $customerUserId));
        }

        return $query->orderBy('reminder_date', 'asc')->get();
    }

    public function getCustomerVehicles(int $customerUserId): \Illuminate\Support\Collection
    {
        return SalesOrder::with(['vehicle.variant.model.brand', 'handover'])
            ->whereHas('customer', fn ($q) => $q->where('user_id', $customerUserId))
            ->whereIn('status', ['PAID', 'DELIVERED'])
            ->orderBy('id', 'desc')
            ->get()
            ->filter(fn ($so) => $so->vehicle !== null)
            ->map(function ($so) {
                $v = $so->vehicle;
                return [
                    'id' => $v->id,
                    'brand' => $v->variant?->model?->brand?->name ?? '',
                    'model' => trim(($v->variant?->model?->name ?? '') . ' ' . ($v->variant?->name ?? '')),
                    'year' => (int) ($v->manufacture_year ?? $v->year ?? 0),
                    'licensePlate' => $v->plate_number,
                    'vin' => $v->vin,
                    'purchasedAt' => $so->handover?->actual_handover_date?->toDateString() ?? $so->created_at?->toDateString(),
                ];
            })
            ->values();
    }

    public function createReminder(array $data): ServiceReminder
    {
        $reminder = ServiceReminder::create([
            'customer_id' => $data['customerId'],
            'reminder_date' => $data['reminderDate'],
            'service_mileage' => $data['serviceMileage'],
            'reminder_notes' => $data['reminderNotes'],
            'is_sent' => false,
        ]);

        return $reminder->load('customer');
    }

    public function markReminderSent(int $id): ServiceReminder
    {
        $reminder = ServiceReminder::findOrFail($id);
        if (! $reminder->is_sent) {
            $reminder->update(['is_sent' => true]);
        }

        return $reminder->load('customer');
    }

    private function validateAndNormalizeChecklist(array $input): array
    {
        $normalized = [];

        foreach (self::CHECKLIST_KEYS as $key) {
            if (($input[$key] ?? null) !== true) {
                throw new HttpException(
                    422,
                    'Seluruh 10 titik inspeksi BASTK wajib dicentang sebelum serah terima dapat diselesaikan.'
                );
            }
            $normalized[$key] = true;
        }

        return $normalized;
    }

    private function generateUniqueWarrantyCode(): string
    {
        $datePart = now()->format('Ymd');

        for ($attempt = 0; $attempt < 5; $attempt++) {
            $code = 'WAR-' . $datePart . '-' . str_pad((string) random_int(1000, 9999), 4, '0', STR_PAD_LEFT);
            if (! Warranty::where('warranty_code', $code)->exists()) {
                return $code;
            }
        }

        throw new HttpException(500, 'Gagal menghasilkan kode garansi unik. Silakan coba lagi.');
    }
}
