<?php

namespace App\Services;

use App\Models\FinancingApplication;
use App\Models\FollowUp;
use App\Models\Lead;
use App\Models\Payment;
use App\Models\Quotation;
use App\Models\SalesOrder;
use App\Models\ServiceReservation;
use App\Models\SparePart;
use App\Models\SparePartSale;
use App\Models\SparePartStockHistory;
use App\Models\TestDrive;
use App\Models\TradeInRecord;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\VehicleInboundProcurement;
use App\Models\WebChatRoom;
use App\Models\WorkOrder;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

class DashboardOverviewService
{
    public const STAFF_ROLES = [
        'ADMIN',
        'MANAGEMENT',
        'SALES_MANAGER',
        'SALES',
        'INVENTORY_STAFF',
        'FINANCE_STAFF',
        'WORKSHOP_STAFF',
        'SPARE_PART_STAFF',
    ];

    public function getForUser(User $user): array
    {
        $payload = match ($user->role) {
            'MANAGEMENT' => $this->buildManagementOverview(),
            'ADMIN' => $this->buildAdminOverview(),
            'SALES_MANAGER' => $this->buildSalesManagerOverview(),
            'SALES' => $this->buildSalesOverview($user),
            'INVENTORY_STAFF' => $this->buildInventoryOverview(),
            'FINANCE_STAFF' => $this->buildFinanceOverview(),
            'WORKSHOP_STAFF' => $this->buildWorkshopOverview(),
            'SPARE_PART_STAFF' => $this->buildSparePartOverview(),
            default => throw new InvalidArgumentException('Akses ringkasan staf tidak diizinkan.'),
        };

        return [
            'role' => $user->role,
            'generatedAt' => now()->toIso8601String(),
            'kpis' => $payload['kpis'],
            'lists' => $payload['lists'],
        ];
    }

    private function buildManagementOverview(): array
    {
        $verifiedRevenue = (float) Payment::where('status', 'VERIFIED')->sum('amount');
        $availableVehicles = Vehicle::where('status', 'AVAILABLE')->count();
        $pendingProcurements = VehicleInboundProcurement::where('approval_status', 'PENDING')->count();
        $pendingTradeIns = TradeInRecord::whereIn('status', ['PENDING', 'PENDING_INSPECTION', 'APPRAISED'])->count();
        $activeWorkOrders = WorkOrder::whereIn('status', [
            'TICKET_REGISTERED',
            'INSPECTION_DIAGNOSING',
            'ESTIMATION_APPROVED',
            'REQUESTED',
            'IN_PROGRESS',
            'REGISTERED',
        ])->count();

        $recentSales = SalesOrder::with(['customer', 'vehicle.variant.model.brand'])
            ->orderByDesc('created_at')
            ->take(5)
            ->get()
            ->map(function (SalesOrder $order): array {
                $vehicleLabel = trim(sprintf(
                    '%s %s',
                    $order->vehicle?->variant?->model?->brand?->name ?? '',
                    $order->vehicle?->variant?->model?->name ?? 'Unit Kendaraan'
                ));

                return [
                    'id' => $order->id,
                    'title' => $order->customer?->full_name ?? $order->order_number,
                    'subtitle' => $vehicleLabel,
                    'badge' => $this->formatStatusBadge($order->status),
                    'badgeVariant' => $this->salesOrderBadgeVariant($order->status),
                    'meta' => $order->order_number,
                    'href' => '/dashboard/sales/orders',
                ];
            })
            ->values()
            ->all();

        $pendingApprovals = VehicleInboundProcurement::with(['variant.model.brand'])
            ->where('approval_status', 'PENDING')
            ->orderByDesc('created_at')
            ->take(5)
            ->get()
            ->map(function (VehicleInboundProcurement $proc): array {
                $unitName = trim(sprintf(
                    '%s %s %s',
                    $proc->variant?->model?->brand?->name ?? '',
                    $proc->variant?->model?->name ?? 'Unit Pengadaan',
                    $proc->variant?->name ?? ''
                ));

                return [
                    'id' => $proc->id,
                    'title' => $unitName,
                    'subtitle' => $proc->vendor_name ?: 'Pengadaan Internal',
                    'badge' => 'Menunggu',
                    'badgeVariant' => 'warning',
                    'meta' => $proc->ticket_number,
                    'href' => '/dashboard/inventory/approvals',
                ];
            })
            ->values()
            ->all();

        return [
            'kpis' => [
                [
                    'key' => 'verified_revenue',
                    'label' => 'Omset Terverifikasi',
                    'value' => $verifiedRevenue,
                    'format' => 'currency',
                    'subtext' => 'Akumulasi pembayaran terverifikasi',
                ],
                [
                    'key' => 'available_vehicles',
                    'label' => 'Unit Siap Jual',
                    'value' => $availableVehicles,
                    'format' => 'unit',
                    'subtext' => 'Stok showroom berstatus tersedia',
                ],
                [
                    'key' => 'pending_approvals',
                    'label' => 'Persetujuan Menunggu',
                    'value' => $pendingProcurements + $pendingTradeIns,
                    'format' => 'unit',
                    'subtext' => 'Pengadaan & trade-in butuh keputusan',
                ],
                [
                    'key' => 'active_work_orders',
                    'label' => 'SPK Servis Aktif',
                    'value' => $activeWorkOrders,
                    'format' => 'number',
                    'subtext' => 'Unit dalam antrean & pengerjaan bengkel',
                ],
            ],
            'lists' => [
                'primary' => $recentSales,
                'secondary' => $pendingApprovals,
            ],
        ];
    }

    private function buildAdminOverview(): array
    {
        $activeUsers = User::where('is_active', true)->count();
        $availableVehicles = Vehicle::where('status', 'AVAILABLE')->count();
        $pendingProcurements = VehicleInboundProcurement::where('approval_status', 'PENDING')->count();
        $pendingTradeIns = TradeInRecord::whereIn('status', ['PENDING', 'PENDING_INSPECTION', 'APPRAISED'])->count();
        $activeWebChats = WebChatRoom::where('status', 'OPEN')->count();

        $roleCounts = User::query()
            ->select('role', DB::raw('COUNT(*) as total'))
            ->where('is_active', true)
            ->groupBy('role')
            ->orderByDesc('total')
            ->take(5)
            ->get()
            ->map(fn ($row): array => [
                'id' => $row->role,
                'title' => $this->formatRoleLabel($row->role),
                'subtitle' => 'Akun pengguna aktif terdaftar',
                'badge' => 'Aktif',
                'badgeVariant' => 'success',
                'meta' => $row->total . ' Pengguna',
                'href' => '/dashboard/users',
            ])
            ->values()
            ->all();

        $recentLeads = Lead::with(['customer', 'assignedSales'])
            ->orderByDesc('created_at')
            ->take(5)
            ->get()
            ->map(fn (Lead $lead): array => [
                'id' => $lead->id,
                'title' => $lead->customer?->full_name ?? $lead->lead_code,
                'subtitle' => $lead->assignedSales?->full_name
                    ? 'Ditangani: ' . $lead->assignedSales->full_name
                    : 'Belum ditugaskan ke sales',
                'badge' => $this->formatStatusBadge($lead->status),
                'badgeVariant' => $this->leadBadgeVariant($lead->status),
                'meta' => $lead->lead_code,
                'href' => '/dashboard/crm/pipeline',
            ])
            ->values()
            ->all();

        return [
            'kpis' => [
                [
                    'key' => 'active_users',
                    'label' => 'Total Pengguna Aktif',
                    'value' => $activeUsers,
                    'format' => 'number',
                    'subtext' => 'Akun staf & pelanggan aktif',
                ],
                [
                    'key' => 'available_vehicles',
                    'label' => 'Unit Siap Jual',
                    'value' => $availableVehicles,
                    'format' => 'unit',
                    'subtext' => 'Stok kendaraan siap dipasarkan',
                ],
                [
                    'key' => 'pending_approvals',
                    'label' => 'Persetujuan Menunggu',
                    'value' => $pendingProcurements + $pendingTradeIns,
                    'format' => 'number',
                    'subtext' => 'Antrean persetujuan masuk sistem',
                ],
                [
                    'key' => 'active_web_chats',
                    'label' => 'Pesan Masuk Web',
                    'value' => $activeWebChats,
                    'format' => 'number',
                    'subtext' => 'Ruang obrolan web berstatus terbuka',
                ],
            ],
            'lists' => [
                'primary' => $roleCounts,
                'secondary' => $recentLeads,
            ],
        ];
    }

    private function buildSalesManagerOverview(): array
    {
        $activeLeads = Lead::whereNotIn('status', ['SOLD', 'LOST'])->count();
        $pendingQuotations = Quotation::whereIn('status', ['PENDING', 'DRAFT', 'ISSUED'])->count();
        $scheduledTestDrives = TestDrive::whereIn('status', ['SCHEDULED', 'REQUESTED', 'CONFIRMED', 'RESCHEDULED'])->count();
        $monthlySpk = SalesOrder::whereYear('order_date', now()->year)
            ->whereMonth('order_date', now()->month)
            ->count();

        $unassignedLeads = Lead::with(['customer', 'interestedVehicle.variant.model'])
            ->whereNull('assigned_sales_id')
            ->whereNotIn('status', ['SOLD', 'LOST'])
            ->orderByDesc('created_at')
            ->take(5)
            ->get()
            ->map(fn (Lead $lead): array => [
                'id' => $lead->id,
                'title' => $lead->customer?->full_name ?? $lead->lead_code,
                'subtitle' => $lead->interestedVehicle?->variant?->model?->name ?? 'Minat Unit Showroom',
                'badge' => 'Belum Ditugaskan',
                'badgeVariant' => 'warning',
                'meta' => $lead->lead_code,
                'href' => '/dashboard/crm/pipeline',
            ])
            ->values()
            ->all();

        return [
            'kpis' => [
                [
                    'key' => 'active_leads',
                    'label' => 'Prospek Aktif',
                    'value' => $activeLeads,
                    'format' => 'number',
                    'subtext' => 'Prospek berjalan di seluruh tim',
                ],
                [
                    'key' => 'pending_quotations',
                    'label' => 'Penawaran Menunggu',
                    'value' => $pendingQuotations,
                    'format' => 'number',
                    'subtext' => 'Penawaran aktif butuh tindak lanjut',
                ],
                [
                    'key' => 'scheduled_test_drives',
                    'label' => 'Test Drive Terjadwal',
                    'value' => $scheduledTestDrives,
                    'format' => 'number',
                    'subtext' => 'Permintaan & jadwal uji kendara',
                ],
                [
                    'key' => 'monthly_spk',
                    'label' => 'SPK Bulan Ini',
                    'value' => $monthlySpk,
                    'format' => 'number',
                    'subtext' => 'Surat pesanan kendaraan bulan berjalan',
                ],
            ],
            'lists' => [
                'primary' => $unassignedLeads,
                'secondary' => [],
            ],
        ];
    }

    private function buildSalesOverview(User $user): array
    {
        $myLeadsCount = Lead::where('assigned_sales_id', $user->id)
            ->whereNotIn('status', ['SOLD', 'LOST'])
            ->count();
        $todayFollowupsCount = FollowUp::where('sales_staff_id', $user->id)
            ->whereDate('scheduled_date', today())
            ->where('is_completed', false)
            ->count();
        $todayTestDrivesCount = TestDrive::where('assigned_sales_id', $user->id)
            ->whereDate('scheduled_date', today())
            ->count();
        $myMonthlySpk = SalesOrder::where('sales_id', $user->id)
            ->whereYear('order_date', now()->year)
            ->whereMonth('order_date', now()->month)
            ->count();

        $todayFollowups = FollowUp::with(['lead.customer', 'lead.interestedVehicle.variant.model'])
            ->where('sales_staff_id', $user->id)
            ->whereDate('scheduled_date', today())
            ->where('is_completed', false)
            ->orderBy('scheduled_date')
            ->take(5)
            ->get()
            ->map(fn (FollowUp $fu): array => [
                'id' => $fu->id,
                'title' => $fu->lead?->customer?->full_name ?? 'Prospek Follow-Up',
                'subtitle' => $fu->lead?->interestedVehicle?->variant?->model?->name ?? 'Jadwal Kontak',
                'badge' => $this->formatStatusBadge($fu->method ?: 'Follow Up'),
                'badgeVariant' => 'warning',
                'meta' => $fu->scheduled_date ? $fu->scheduled_date->format('H:i') : 'Hari ini',
                'href' => '/dashboard/crm/activities',
            ])
            ->values()
            ->all();

        $myRecentLeads = Lead::with(['customer', 'interestedVehicle.variant.model'])
            ->where('assigned_sales_id', $user->id)
            ->whereNotIn('status', ['SOLD', 'LOST'])
            ->orderByDesc('created_at')
            ->take(5)
            ->get()
            ->map(fn (Lead $lead): array => [
                'id' => $lead->id,
                'title' => $lead->customer?->full_name ?? $lead->lead_code,
                'subtitle' => $lead->interestedVehicle?->variant?->model?->name ?? 'Prospek Aktif',
                'badge' => $this->formatStatusBadge($lead->status),
                'badgeVariant' => $this->leadBadgeVariant($lead->status),
                'meta' => $lead->lead_code,
                'href' => '/dashboard/crm/pipeline/' . $lead->id,
            ])
            ->values()
            ->all();

        return [
            'kpis' => [
                [
                    'key' => 'my_leads',
                    'label' => 'Prospek Saya',
                    'value' => $myLeadsCount,
                    'format' => 'number',
                    'subtext' => 'Prospek aktif ditugaskan ke Anda',
                ],
                [
                    'key' => 'today_followups',
                    'label' => 'Follow-Up Hari Ini',
                    'value' => $todayFollowupsCount,
                    'format' => 'number',
                    'subtext' => 'Jadwal kontak belum selesai hari ini',
                ],
                [
                    'key' => 'today_test_drives',
                    'label' => 'Test Drive Hari Ini',
                    'value' => $todayTestDrivesCount,
                    'format' => 'number',
                    'subtext' => 'Sesi uji kendara terjadwal hari ini',
                ],
                [
                    'key' => 'my_monthly_spk',
                    'label' => 'SPK Saya Bulan Ini',
                    'value' => $myMonthlySpk,
                    'format' => 'number',
                    'subtext' => 'Transaksi SPK Anda bulan berjalan',
                ],
            ],
            'lists' => [
                'primary' => $todayFollowups,
                'secondary' => $myRecentLeads,
            ],
        ];
    }

    private function buildInventoryOverview(): array
    {
        $available = Vehicle::where('status', 'AVAILABLE')->count();
        $reserved = Vehicle::where('status', 'RESERVED')->count();
        $ongoingProcurements = VehicleInboundProcurement::where('approval_status', 'PENDING')->count();
        $pendingInspections = VehicleInboundProcurement::whereIn('inspection_status', ['PENDING', 'IN_PROGRESS'])->count();

        $inspectionQueue = VehicleInboundProcurement::with(['variant.model.brand'])
            ->where(function ($query): void {
                $query->whereIn('inspection_status', ['PENDING', 'IN_PROGRESS'])
                    ->orWhere('approval_status', 'PENDING');
            })
            ->orderByDesc('created_at')
            ->take(5)
            ->get()
            ->map(function (VehicleInboundProcurement $proc): array {
                $unitName = trim(sprintf(
                    '%s %s',
                    $proc->variant?->model?->brand?->name ?? '',
                    $proc->variant?->model?->name ?? 'Unit Masuk'
                ));

                return [
                    'id' => $proc->id,
                    'title' => $unitName,
                    'subtitle' => $proc->vin ?: ($proc->plate_number ?: 'Menunggu pemeriksaan fisik'),
                    'badge' => $this->formatStatusBadge($proc->inspection_status),
                    'badgeVariant' => $proc->inspection_status === 'COMPLETED' ? 'success' : 'warning',
                    'meta' => $proc->ticket_number,
                    'href' => '/dashboard/inventory/inspections',
                ];
            })
            ->values()
            ->all();

        return [
            'kpis' => [
                [
                    'key' => 'available_vehicles',
                    'label' => 'Unit Tersedia',
                    'value' => $available,
                    'format' => 'unit',
                    'subtext' => 'Unit showroom siap dijual',
                ],
                [
                    'key' => 'reserved_vehicles',
                    'label' => 'Unit Dipesan (Reserved)',
                    'value' => $reserved,
                    'format' => 'unit',
                    'subtext' => 'Unit terkunci booking atau SPK',
                ],
                [
                    'key' => 'ongoing_procurements',
                    'label' => 'Pengadaan Berjalan',
                    'value' => $ongoingProcurements,
                    'format' => 'unit',
                    'subtext' => 'Pengadaan menunggu persetujuan akhir',
                ],
                [
                    'key' => 'pending_inspections',
                    'label' => 'Menunggu Inspeksi Fisik',
                    'value' => $pendingInspections,
                    'format' => 'unit',
                    'subtext' => 'Unit belum selesai inspeksi QC',
                ],
            ],
            'lists' => [
                'primary' => $inspectionQueue,
                'secondary' => [],
            ],
        ];
    }

    private function buildFinanceOverview(): array
    {
        $pendingPaymentsCount = Payment::whereIn('status', ['PENDING', 'PENDING_VERIFICATION'])->count();
        $todayVerifiedCash = (float) Payment::where('status', 'VERIFIED')
            ->whereDate('updated_at', today())
            ->sum('amount');
        $activeLeasing = FinancingApplication::whereIn('status', ['SUBMITTED', 'UNDER_REVIEW', 'SURVEY_IN_PROGRESS'])->count();
        $unpaidSpk = SalesOrder::whereNotIn('status', ['PAID', 'DELIVERED', 'CANCELLED'])->count();

        $pendingPayments = Payment::with(['salesOrder.customer', 'workOrder.customer'])
            ->whereIn('status', ['PENDING', 'PENDING_VERIFICATION'])
            ->orderByDesc('created_at')
            ->take(5)
            ->get()
            ->map(function (Payment $payment): array {
                $customerName = $payment->salesOrder?->customer?->full_name
                    ?? $payment->workOrder?->customer?->full_name
                    ?? 'Transaksi Kasir';

                return [
                    'id' => $payment->id,
                    'title' => $customerName,
                    'subtitle' => $this->formatStatusBadge($payment->payment_type) . ' - Rp ' . number_format((float) $payment->amount, 0, ',', '.'),
                    'badge' => 'Menunggu Verifikasi',
                    'badgeVariant' => 'warning',
                    'meta' => $payment->payment_number,
                    'href' => '/dashboard/finance/payments',
                ];
            })
            ->values()
            ->all();

        return [
            'kpis' => [
                [
                    'key' => 'pending_payments',
                    'label' => 'Menunggu Verifikasi',
                    'value' => $pendingPaymentsCount,
                    'format' => 'number',
                    'subtext' => 'Bukti pembayaran butuh validasi kasir',
                ],
                [
                    'key' => 'today_verified_cash',
                    'label' => 'Kas Masuk Hari Ini',
                    'value' => $todayVerifiedCash,
                    'format' => 'currency',
                    'subtext' => 'Pembayaran terverifikasi tanggal hari ini',
                ],
                [
                    'key' => 'active_leasing',
                    'label' => 'Aplikasi Leasing Aktif',
                    'value' => $activeLeasing,
                    'format' => 'number',
                    'subtext' => 'Pengajuan kredit dalam proses survei',
                ],
                [
                    'key' => 'unpaid_spk',
                    'label' => 'SPK Belum Lunas',
                    'value' => $unpaidSpk,
                    'format' => 'number',
                    'subtext' => 'SPK aktif dengan sisa tagihan',
                ],
            ],
            'lists' => [
                'primary' => $pendingPayments,
                'secondary' => [],
            ],
        ];
    }

    private function buildWorkshopOverview(): array
    {
        $activeStatuses = [
            'TICKET_REGISTERED',
            'INSPECTION_DIAGNOSING',
            'ESTIMATION_APPROVED',
            'REQUESTED',
            'IN_PROGRESS',
            'REGISTERED',
        ];

        $activeWorkOrders = WorkOrder::whereIn('status', $activeStatuses)->count();
        $pendingReservations = ServiceReservation::whereIn('status', ['PENDING', 'CONFIRMED'])->count();
        $pendingEstimations = WorkOrder::where('status', 'INSPECTION_DIAGNOSING')->count();
        $completedToday = WorkOrder::whereIn('status', ['COMPLETED', 'CLOSED'])
            ->whereDate('updated_at', today())
            ->count();

        $activeOrdersList = WorkOrder::with(['customer', 'vehicle.variant.model', 'mechanic'])
            ->whereIn('status', $activeStatuses)
            ->orderByDesc('created_at')
            ->take(5)
            ->get()
            ->map(function (WorkOrder $wo): array {
                $vehicleLabel = $wo->external_vehicle_name
                    ?: ($wo->vehicle?->variant?->model?->name ?? 'Kendaraan Servis');

                return [
                    'id' => $wo->id,
                    'title' => $wo->customer?->full_name ?? $vehicleLabel,
                    'subtitle' => $vehicleLabel . ($wo->mechanic?->name ? ' • ' . $wo->mechanic->name : ''),
                    'badge' => $this->formatStatusBadge($wo->status),
                    'badgeVariant' => $wo->status === 'IN_PROGRESS' ? 'default' : 'warning',
                    'meta' => $wo->order_number,
                    'href' => '/dashboard/workshop/orders',
                ];
            })
            ->values()
            ->all();

        return [
            'kpis' => [
                [
                    'key' => 'active_work_orders',
                    'label' => 'Work Order Aktif',
                    'value' => $activeWorkOrders,
                    'format' => 'number',
                    'subtext' => 'Antrean & unit sedang dikerjakan',
                ],
                [
                    'key' => 'pending_reservations',
                    'label' => 'Reservasi Menunggu Check-In',
                    'value' => $pendingReservations,
                    'format' => 'number',
                    'subtext' => 'Booking servis pelanggan belum tiba',
                ],
                [
                    'key' => 'pending_estimations',
                    'label' => 'Menunggu Estimasi Biaya',
                    'value' => $pendingEstimations,
                    'format' => 'number',
                    'subtext' => 'Unit dalam tahap inspeksi diagnosa',
                ],
                [
                    'key' => 'completed_today',
                    'label' => 'Selesai Hari Ini',
                    'value' => $completedToday,
                    'format' => 'number',
                    'subtext' => 'Work order rampung tanggal hari ini',
                ],
            ],
            'lists' => [
                'primary' => $activeOrdersList,
                'secondary' => [],
            ],
        ];
    }

    private function buildSparePartOverview(): array
    {
        $activeSku = SparePart::count();
        $lowStockAlerts = SparePart::whereColumn('stock_quantity', '<=', 'min_stock_threshold')->count();
        $todayInboundMovements = SparePartStockHistory::whereDate('created_at', today())
            ->where('quantity_delta', '>', 0)
            ->count();
        $todayOtcSales = (float) SparePartSale::whereDate('created_at', today())->sum('total_amount');

        $lowStockParts = SparePart::with('category')
            ->whereColumn('stock_quantity', '<=', 'min_stock_threshold')
            ->orderBy('stock_quantity')
            ->take(5)
            ->get()
            ->map(fn (SparePart $part): array => [
                'id' => $part->id,
                'title' => $part->name,
                'subtitle' => $part->category?->name ?? 'Suku Cadang',
                'badge' => $part->stock_quantity <= 0 ? 'Habis' : 'Stok Menipis',
                'badgeVariant' => $part->stock_quantity <= 0 ? 'destructive' : 'warning',
                'meta' => $part->stock_quantity . ' / Min ' . $part->min_stock_threshold . ' ' . $part->unit_of_measure,
                'href' => '/dashboard/spare-parts/inventory',
            ])
            ->values()
            ->all();

        return [
            'kpis' => [
                [
                    'key' => 'active_sku',
                    'label' => 'Total SKU Aktif',
                    'value' => $activeSku,
                    'format' => 'number',
                    'subtext' => 'Item suku cadang terdaftar di gudang',
                ],
                [
                    'key' => 'low_stock_alerts',
                    'label' => 'Peringatan Stok Menipis',
                    'value' => $lowStockAlerts,
                    'format' => 'number',
                    'subtext' => 'SKU di bawah ambang batas minimum',
                ],
                [
                    'key' => 'today_inbound_movements',
                    'label' => 'Mutasi Masuk Hari Ini',
                    'value' => $todayInboundMovements,
                    'format' => 'number',
                    'subtext' => 'Pencatatan restock barang hari ini',
                ],
                [
                    'key' => 'today_otc_sales',
                    'label' => 'Penjualan Langsung Hari Ini',
                    'value' => $todayOtcSales,
                    'format' => 'currency',
                    'subtext' => 'Total transaksi kasir OTC hari ini',
                ],
            ],
            'lists' => [
                'primary' => $lowStockParts,
                'secondary' => [],
            ],
        ];
    }

    private function formatStatusBadge(?string $status): string
    {
        if (!$status) {
            return 'Aktif';
        }

        return ucwords(strtolower(str_replace('_', ' ', $status)));
    }

    private function formatRoleLabel(string $role): string
    {
        return match ($role) {
            'ADMIN' => 'Administrator',
            'MANAGEMENT' => 'Management',
            'SALES_MANAGER' => 'Sales Manager',
            'SALES' => 'Sales Executive',
            'INVENTORY_STAFF' => 'Inventory Staff',
            'FINANCE_STAFF' => 'Finance Staff',
            'WORKSHOP_STAFF' => 'Workshop Staff',
            'SPARE_PART_STAFF' => 'Spare Part Staff',
            'CUSTOMER' => 'Customer',
            default => $this->formatStatusBadge($role),
        };
    }

    private function salesOrderBadgeVariant(?string $status): string
    {
        return match ($status) {
            'PAID', 'DELIVERED' => 'success',
            'CANCELLED' => 'destructive',
            'CONFIRMED' => 'default',
            default => 'warning',
        };
    }

    private function leadBadgeVariant(?string $status): string
    {
        return match ($status) {
            'SOLD' => 'success',
            'LOST' => 'destructive',
            'INTERESTED', 'NEGOTIATION', 'BOOKING' => 'warning',
            default => 'secondary',
        };
    }
}
