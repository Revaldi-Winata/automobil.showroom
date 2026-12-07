<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\Customer;
use App\Models\CustomerWishlist;
use App\Models\Lead;
use App\Models\User;
use App\Models\Vehicle;
use Illuminate\Support\Facades\DB;

/**
 * Service pengelola prospek (Leads), pipeline penjualan, penugasan staf, dan pencocokan mobil idaman (CRM).
 */
class CrmLeadService
{
    /**
     * Membuat prospek (Lead) baru lengkap dengan lead code otomatis.
     */
    public function createLead(array $data, User $currentUser): Lead
    {
        $dateStr = now()->format('Ymd');
        $randSuffix = str_pad((string) mt_rand(1000, 9999), 4, '0', STR_PAD_LEFT);
        $leadCode = "LD-{$dateStr}-{$randSuffix}";

        return Lead::create(array_merge($data, [
            'lead_code' => $leadCode,
            'assigned_sales_id' => $data['assigned_sales_id'] ?? ($currentUser->role === 'SALES' ? $currentUser->id : null),
        ]))->load(['customer', 'assignedSales', 'interestedVehicle.variant.model.brand']);
    }

    /**
     * Pendaftaran kilat tamu showroom langsung (Quick Walk-in).
     */
    public function createQuickWalkIn(array $data, User $currentUser): Lead
    {
        return DB::transaction(function () use ($data, $currentUser) {
            $customer = Customer::firstOrCreate(
                ['phone' => $data['phone']],
                [
                    'full_name' => $data['full_name'],
                    'email' => $data['email'] ?? null,
                    'occupation' => $data['occupation'] ?? null,
                    'classification' => 'INDIVIDUAL_REGULAR',
                ]
            );

            if (!empty($data['occupation']) && empty($customer->occupation)) {
                $customer->update(['occupation' => $data['occupation']]);
            }

            if (!empty($data['interested_vehicle_id'])) {
                $vehicle = Vehicle::find($data['interested_vehicle_id']);
                if ($vehicle && in_array($vehicle->status, ['SOLD', 'RESERVED'])) {
                    abort(400, 'Unit kendaraan ini baru saja terjual atau telah dipesan oleh prospek lain.');
                }
            }

            $dateStr = now()->format('Ymd');
            $randSuffix = str_pad((string) mt_rand(1000, 9999), 4, '0', STR_PAD_LEFT);
            $leadCode = "LD-{$dateStr}-{$randSuffix}";

            return Lead::create([
                'lead_code' => $leadCode,
                'customer_id' => $customer->id,
                'assigned_sales_id' => $currentUser->role === 'SALES' ? $currentUser->id : null,
                'interested_vehicle_id' => $data['interested_vehicle_id'] ?? null,
                'source' => 'WALK_IN',
                'status' => 'CONTACTED',
                'priority_score' => $data['priority_score'] ?? 2, // Warm lead default
                'budget_range' => $data['budget_range'] ?? null,
                'notes' => $data['notes'] ?? 'Registrasi kilat via resepsionis showroom',
            ])->load(['customer', 'assignedSales', 'interestedVehicle']);
        });
    }

    /**
     * Penugasan otomatis prospek bergilir ke staf Sales aktif (Round-Robin).
     * Menghitung beban kerja aktif dengan mengabaikan leads dengan status SOLD atau LOST.
     */
    public function roundRobinAssign(int $leadId): Lead
    {
        return DB::transaction(function () use ($leadId) {
            $lead = Lead::findOrFail($leadId);

            $salesUsers = User::where('role', 'SALES')
                ->where('is_active', true)
                ->withCount(['assignedLeads as active_leads_count' => function ($q) {
                    $q->whereNotIn('status', ['SOLD', 'LOST']);
                }])
                ->orderBy('active_leads_count', 'asc')
                ->orderBy('id', 'asc')
                ->get();

            if ($salesUsers->isNotEmpty()) {
                $chosenSales = $salesUsers->first();
                $lead->update(['assigned_sales_id' => $chosenSales->id]);
            }

            return $lead->load(['customer', 'assignedSales']);
        });
    }

    /**
     * Engine pencocokan otomatis mobil idaman konsumen (Wishlist Matching).
     * Melakukan filter multi-kriteria: brand, model, rentang tahun, transmisi, warna, dan anggaran.
     */
    public function matchWishlistVehicles(?int $wishlistId = null): array
    {
        $query = CustomerWishlist::with(['customer', 'desiredBrand', 'desiredModel']);
        if ($wishlistId) {
            $query->where('id', $wishlistId);
        } else {
            $query->where('is_matched', false);
        }

        $wishlists = $query->get();
        $results = [];

        foreach ($wishlists as $wishlist) {
            $vehicleQuery = Vehicle::with(['variant.model.brand'])->where('status', 'AVAILABLE');

            if ($wishlist->desired_brand_id) {
                $vehicleQuery->whereHas('variant.model', function ($q) use ($wishlist) {
                    $q->where('brand_id', $wishlist->desired_brand_id);
                });
            }

            if ($wishlist->desired_model_id) {
                $vehicleQuery->whereHas('variant', function ($q) use ($wishlist) {
                    $q->where('model_id', $wishlist->desired_model_id);
                });
            }

            if ($wishlist->desired_year_min) {
                $vehicleQuery->where('manufacture_year', '>=', $wishlist->desired_year_min);
            }

            if ($wishlist->desired_year_max) {
                $vehicleQuery->where('manufacture_year', '<=', $wishlist->desired_year_max);
            }

            if ($wishlist->desired_transmission) {
                $vehicleQuery->whereHas('variant', function ($q) use ($wishlist) {
                    $q->where('transmission', $wishlist->desired_transmission);
                });
            }

            if ($wishlist->desired_color) {
                $vehicleQuery->where('color', 'like', "%{$wishlist->desired_color}%");
            }

            if ($wishlist->max_budget) {
                $vehicleQuery->where('price', '<=', $wishlist->max_budget);
            }

            $matchedCars = $vehicleQuery->get();
            if ($matchedCars->isNotEmpty()) {
                $first = $matchedCars->first();
                $wishlist->update([
                    'is_matched' => true,
                    'matched_vehicle_id' => $first->id,
                ]);
            }

            $results[] = [
                'wishlist' => $wishlist,
                'matchedVehicles' => $matchedCars,
            ];
        }

        return $results;
    }

    /**
     * Ringkasan pipeline CRM.
     */
    public function getPipelineSummary(): array
    {
        $stages = ['LEAD', 'INQUIRY', 'CONTACTED', 'INTERESTED', 'NEGOTIATION', 'BOOKING', 'SOLD', 'LOST'];
        $counts = [];

        foreach ($stages as $stage) {
            $counts[$stage] = Lead::where('status', $stage)->count();
        }

        $totalLeads = Lead::count();
        $hotDeals = Lead::where('priority_score', '>=', 3)->count();

        return [
            'stages' => $counts,
            'totalLeads' => $totalLeads,
            'hotDealsCount' => $hotDeals,
        ];
    }

    /**
     * Mengungkap nomor telepon asli dan mencatat audit log sesuai amanat UU PDP.
     */
    public function revealLeadContact(int $id, User $currentUser, ?string $ipAddress = null): array
    {
        $lead = Lead::with('customer')->findOrFail($id);

        AuditLog::create([
            'user_id' => $currentUser->id,
            'action' => 'VIEW_CUSTOMER_PHONE',
            'module' => 'CRM_PDP',
            'record_id' => $id,
            'payload' => json_encode([
                'customerId' => $lead->customer_id,
                'customerName' => $lead->customer?->full_name,
            ]),
            'ip_address' => $ipAddress ?? request()->ip(),
        ]);

        return [
            'leadId' => $lead->id,
            'customerId' => $lead->customer_id,
            'unmaskedPhone' => $lead->customer?->phone,
            'revealedAt' => now()->toIso8601String(),
            'phone' => $lead->customer?->phone,
            'fullName' => $lead->customer?->full_name,
        ];
    }
}

