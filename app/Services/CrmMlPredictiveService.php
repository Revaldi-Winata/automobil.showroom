<?php

namespace App\Services;

use Carbon\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * Service Analitik CRM & Sales Pipeline Showroom.
 *
 * Menghitung metrik KPI showroom, funnel konversi, distribusi saluran,
 * tren follow-up 7 hari, serta daftar prospek prioritas & risiko tidak aktif
 * menggunakan aturan bisnis deterministik.
 */
class CrmMlPredictiveService
{
    private const ACTIVE_STAGES = [
        'LEAD',
        'INQUIRY',
        'CONTACTED',
        'INTERESTED',
        'NEGOTIATION',
        'BOOKING',
    ];

    private const STAGE_LABELS = [
        'LEAD' => 'Prospek Baru',
        'INQUIRY' => 'Peminat Awal',
        'CONTACTED' => 'Terkontak',
        'INTERESTED' => 'Minat Kuat',
        'NEGOTIATION' => 'Negosiasi',
        'BOOKING' => 'Booking Unit',
        'SOLD' => 'Terjual (Won)',
        'LOST' => 'Gagal (Lost)',
    ];

    private const CHANNEL_LABELS = [
        'WALK_IN' => 'Tamu Showroom',
        'WEBSITE_CATALOG' => 'Katalog Web',
        'AI_ASSISTANT' => 'Konsultasi AI',
        'PHONE_INQUIRY' => 'Telepon Masuk',
        'WHATSAPP_INQUIRY' => 'WhatsApp Gateway',
        'EXHIBITION_EVENT' => 'Pameran / Event',
        'CORPORATE_OUTBOUND' => 'Korporasi / Outbound',
        'SOCIAL_MEDIA' => 'Media Sosial',
        'REFERRAL' => 'Rekomendasi',
    ];

    /**
     * Menghasilkan metrik analitik CRM, visualisasi data, dan insight bisnis berdasarkan periode.
     *
     * @param string   $period  'today' | 'week' | 'month' | 'all'
     * @param int|null $salesId Filter opsional berdasarkan sales rep
     */
    public function getAnalyticsAndPredictions(string $period = 'all', ?int $salesId = null): array
    {
        $startDate = $this->resolveStartDate($period);

        // Query 1: Prospek dalam periode beserta relasi ringkas (tanpa N+1)
        $leads = DB::table('leads')
            ->leftJoin('customers', 'leads.customer_id', '=', 'customers.id')
            ->leftJoin('users as sales', 'leads.assigned_sales_id', '=', 'sales.id')
            ->leftJoin('vehicles', 'leads.interested_vehicle_id', '=', 'vehicles.id')
            ->leftJoin('vehicle_variants', 'vehicles.variant_id', '=', 'vehicle_variants.id')
            ->leftJoin('vehicle_models', 'vehicle_variants.model_id', '=', 'vehicle_models.id')
            ->leftJoin('brands', 'vehicle_models.brand_id', '=', 'brands.id')
            ->when($salesId !== null, fn ($q) => $q->where('leads.assigned_sales_id', $salesId))
            ->when($startDate !== null, fn ($q) => $q->where('leads.created_at', '>=', $startDate))
            ->select([
                'leads.id',
                'leads.lead_code',
                'leads.status',
                'leads.source',
                'leads.priority_score',
                'leads.budget_range',
                'leads.updated_at',
                'customers.full_name as customer_name',
                'sales.full_name as assigned_sales_name',
                'vehicles.id as vehicle_id',
                'vehicles.price as vehicle_price',
                'brands.name as brand_name',
                'vehicle_models.name as model_name',
            ])
            ->get();

        // Query 2: Jumlah follow-up selesai per lead (untuk daftar prospek prioritas & risiko)
        $completedFuByLead = $leads->isNotEmpty()
            ? DB::table('follow_ups')
                ->where(function ($q) {
                    $q->where('is_completed', true)
                        ->orWhereNotNull('actual_date');
                })
                ->whereIn('lead_id', $leads->pluck('id')->all())
                ->select('lead_id', DB::raw('COUNT(*) as total'))
                ->groupBy('lead_id')
                ->pluck('total', 'lead_id')
            : collect();

        // Query 3: Agregasi Follow-up dalam periode terpilih
        $followUpsStats = DB::table('follow_ups')
            ->when($salesId !== null, function ($q) use ($salesId) {
                $q->join('leads', 'follow_ups.lead_id', '=', 'leads.id')
                    ->where('leads.assigned_sales_id', $salesId);
            })
            ->when($startDate !== null, fn ($q) => $q->where('follow_ups.scheduled_date', '>=', $startDate))
            ->selectRaw('COUNT(*) as total_count, COALESCE(SUM(CASE WHEN follow_ups.is_completed = 1 OR follow_ups.actual_date IS NOT NULL THEN 1 ELSE 0 END), 0) as completed_count')
            ->first();

        // Query 4: Follow-up 7 hari kalender terakhir (selalu 7 hari penuh, hanya difilter salesId)
        $trendStart = Carbon::today()->subDays(6)->startOfDay();
        $trendEnd = Carbon::today()->endOfDay();
        $trendFollowUps = DB::table('follow_ups')
            ->when($salesId !== null, function ($q) use ($salesId) {
                $q->join('leads', 'follow_ups.lead_id', '=', 'leads.id')
                    ->where('leads.assigned_sales_id', $salesId);
            })
            ->whereBetween('follow_ups.scheduled_date', [$trendStart, $trendEnd])
            ->select([
                'follow_ups.scheduled_date',
                'follow_ups.is_completed',
                'follow_ups.actual_date',
            ])
            ->get();

        // Hitung Metrik Utama
        $totalLeads = $leads->count();
        $activeLeads = $leads->whereIn('status', self::ACTIVE_STAGES);
        $soldCount = $leads->where('status', 'SOLD')->count();
        $lostCount = $leads->where('status', 'LOST')->count();
        $closedCount = $soldCount + $lostCount;
        $conversionRate = $closedCount > 0 ? round(($soldCount / $closedCount) * 100, 1) : 0.0;

        $totalFollowUps = (int) ($followUpsStats->total_count ?? 0);
        $completedFollowUps = (int) ($followUpsStats->completed_count ?? 0);
        $completionRate = $totalFollowUps > 0 ? round(($completedFollowUps / $totalFollowUps) * 100, 1) : 0.0;

        $pipelineValue = (float) $activeLeads->sum(fn (object $lead) => $this->resolveLeadPipelineValue($lead));

        return [
            'period' => $period,
            'metrics' => [
                'totalLeads' => $totalLeads,
                'activeLeads' => $activeLeads->count(),
                'soldCount' => $soldCount,
                'lostCount' => $lostCount,
                'conversionRate' => $conversionRate,
                'pipelineValue' => $pipelineValue,
                'totalFollowUps' => $totalFollowUps,
                'completedFollowUps' => $completedFollowUps,
                'completionRate' => $completionRate,
            ],
            'funnelData' => $this->buildFunnelData($leads, $totalLeads),
            'channelData' => $this->buildChannelData($leads, $totalLeads),
            'activityTrends' => $this->generateActivityTrends($trendFollowUps),
            'insights' => $this->buildBusinessInsights(
                $activeLeads,
                $completedFuByLead,
                $completionRate,
                $totalFollowUps
            ),
        ];
    }

    /**
     * Menentukan estimasi nilai pipeline (OTR) per prospek aktif tanpa fallback hardcoded.
     */
    protected function resolveLeadPipelineValue(object $lead): float
    {
        if ($lead->vehicle_id !== null && is_numeric($lead->vehicle_price) && (float) $lead->vehicle_price > 0) {
            return (float) $lead->vehicle_price;
        }

        if (is_numeric($lead->budget_range) && (float) $lead->budget_range > 0) {
            return (float) $lead->budget_range;
        }

        return 0.0;
    }

    /**
     * Membangun data funnel untuk seluruh 8 tahap pipeline wajib.
     */
    protected function buildFunnelData(Collection $leads, int $totalLeads): array
    {
        $funnelData = [];
        foreach (self::STAGE_LABELS as $stage => $label) {
            $count = $leads->where('status', $stage)->count();
            $funnelData[] = [
                'stage' => $stage,
                'label' => $label,
                'count' => $count,
                'percentage' => $totalLeads > 0 ? round(($count / $totalLeads) * 100, 1) : 0.0,
            ];
        }

        return $funnelData;
    }

    /**
     * Membangun distribusi saluran pemasaran berdasarkan seluruh enum LeadSource.
     */
    protected function buildChannelData(Collection $leads, int $totalLeads): array
    {
        $channelData = [];
        foreach ($leads->groupBy('source') as $srcKey => $srcLeads) {
            $count = $srcLeads->count();
            $wonCount = $srcLeads->where('status', 'SOLD')->count();
            $channelData[] = [
                'channelKey' => $srcKey,
                'name' => self::CHANNEL_LABELS[$srcKey] ?? str_replace('_', ' ', (string) $srcKey),
                'count' => $count,
                'percentage' => $totalLeads > 0 ? round(($count / $totalLeads) * 100, 1) : 0.0,
                'conversionRate' => $count > 0 ? round(($wonCount / $count) * 100, 1) : 0.0,
            ];
        }

        usort($channelData, fn (array $a, array $b) => $b['count'] <=> $a['count']);

        return $channelData;
    }

    /**
     * Membangun daftar Peluang Prioritas, Risiko Tidak Aktif, dan Summary Cards deterministik.
     */
    protected function buildBusinessInsights(
        Collection $activeLeads,
        Collection $completedFuByLead,
        float $completionRate,
        int $totalFollowUps
    ): array {
        $now = now();

        $formattedLeads = $activeLeads->map(function (object $lead) use ($completedFuByLead, $now) {
            $daysInactive = (int) Carbon::parse($lead->updated_at)->diffInDays($now);
            $vehicleName = trim(($lead->brand_name ?? '') . ' ' . ($lead->model_name ?? ''));

            return [
                'id' => (int) $lead->id,
                'leadCode' => $lead->lead_code,
                'customerName' => $lead->customer_name ?? 'Tamu Showroom',
                'stage' => $lead->status,
                'stageLabel' => self::STAGE_LABELS[$lead->status] ?? $lead->status,
                'source' => $lead->source,
                'vehicleName' => $vehicleName !== '' ? $vehicleName : 'Tanya Umum',
                'daysInactive' => $daysInactive,
                'completedInteractions' => (int) ($completedFuByLead[$lead->id] ?? 0),
                'assignedSalesName' => $lead->assigned_sales_name ?? 'Belum Ditugaskan',
                '_priorityScore' => (int) ($lead->priority_score ?? 1),
                '_updatedAt' => (string) $lead->updated_at,
            ];
        });

        // Peluang Prioritas: tahap NEGOTIATION atau BOOKING, urut priority_score desc lalu updated_at desc
        $allPriority = $formattedLeads
            ->filter(fn (array $item) => in_array($item['stage'], ['NEGOTIATION', 'BOOKING'], true))
            ->sort(function (array $a, array $b) {
                $scoreCmp = $b['_priorityScore'] <=> $a['_priorityScore'];
                if ($scoreCmp !== 0) {
                    return $scoreCmp;
                }

                return strcmp($b['_updatedAt'], $a['_updatedAt']);
            })
            ->values();

        $priorityOpportunitiesCount = $allPriority->count();
        $priorityOpportunities = $allPriority
            ->take(5)
            ->map(fn (array $item) => $this->stripInternalKeys($item))
            ->values()
            ->all();

        // Risiko Tidak Aktif: daysInactive >= 4 hari, urut daysInactive desc
        $allAtRisk = $formattedLeads
            ->filter(fn (array $item) => $item['daysInactive'] >= 4)
            ->sortByDesc('daysInactive')
            ->values();

        $atRiskCount = $allAtRisk->count();
        $atRiskLeads = $allAtRisk
            ->take(5)
            ->map(fn (array $item) => $this->stripInternalKeys($item))
            ->values()
            ->all();

        // Summary Cards deterministik (maksimal 3 kartu)
        $summaryCards = [];
        if ($priorityOpportunitiesCount > 0) {
            $summaryCards[] = [
                'type' => 'POSITIVE',
                'title' => "{$priorityOpportunitiesCount} Prospek Siap Closing",
                'description' => "Terdapat {$priorityOpportunitiesCount} prospek aktif pada tahap Negosiasi atau Booking.",
                'actionText' => 'Prioritaskan Tindak Lanjut',
            ];
        }

        if ($atRiskCount > 0) {
            $summaryCards[] = [
                'type' => 'WARNING',
                'title' => "{$atRiskCount} Prospek Berisiko Tidak Aktif",
                'description' => "Terdapat {$atRiskCount} prospek aktif tanpa aktivitas >= 4 hari.",
                'actionText' => 'Jadwalkan Follow-Up',
            ];
        }

        if ($completionRate < 70 && $totalFollowUps > 0) {
            $summaryCards[] = [
                'type' => 'INFO',
                'title' => "Kepatuhan Follow-Up {$completionRate}%",
                'description' => 'Penyelesaian kontak di bawah target 70% pada periode ini.',
                'actionText' => 'Evaluasi Jadwal Tim',
            ];
        }

        return [
            'priorityOpportunitiesCount' => $priorityOpportunitiesCount,
            'atRiskCount' => $atRiskCount,
            'priorityOpportunities' => $priorityOpportunities,
            'atRiskLeads' => $atRiskLeads,
            'summaryCards' => $summaryCards,
        ];
    }

    /**
     * Menghapus field internal pengurutan sebelum dikembalikan ke response JSON.
     */
    protected function stripInternalKeys(array $item): array
    {
        unset($item['_priorityScore'], $item['_updatedAt']);

        return $item;
    }

    /**
     * Tren aktivitas follow-up 7 hari kalender terakhir.
     */
    protected function generateActivityTrends(Collection $followUps): array
    {
        $groupedByDate = $followUps->groupBy(
            fn (object $fu) => Carbon::parse($fu->scheduled_date)->format('Y-m-d')
        );

        $trends = [];
        for ($i = 6; $i >= 0; $i--) {
            $date = Carbon::today()->subDays($i);
            $dateStr = $date->format('Y-m-d');
            $dayFUs = $groupedByDate->get($dateStr, collect());

            $planned = $dayFUs->count();
            $completed = $dayFUs->filter(
                fn (object $fu) => (bool) $fu->is_completed || !empty($fu->actual_date)
            )->count();

            $trends[] = [
                'date' => $dateStr,
                'label' => $date->translatedFormat('D, d M'),
                'planned' => $planned,
                'completed' => $completed,
            ];
        }

        return $trends;
    }

    /**
     * Resolusi tanggal awal filter periode.
     */
    protected function resolveStartDate(string $period): ?Carbon
    {
        return match (strtolower($period)) {
            'today' => Carbon::today(),
            'week' => Carbon::now()->subDays(7)->startOfDay(),
            'month' => Carbon::now()->subDays(30)->startOfDay(),
            default => null,
        };
    }
}
