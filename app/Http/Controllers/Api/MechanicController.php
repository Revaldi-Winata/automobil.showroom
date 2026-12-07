<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Mechanic;
use App\Models\MechanicEvaluation;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;

class MechanicController extends Controller
{
    protected function checkWorkshopAccess(Request $request): void
    {
        $user = $request->user();
        if (!$user || !$user->hasRole('WORKSHOP_STAFF', 'ADMIN', 'MANAGEMENT')) {
            throw new AccessDeniedHttpException('Hanya staf bengkel atau manajemen yang berwenang mengelola data mekanik.');
        }
    }

    public function index(Request $request): JsonResponse
    {
        $this->checkWorkshopAccess($request);

        $query = Mechanic::query()->withCount('activeWorkOrders');

        if ($request->filled('status') && $request->query('status') !== 'ALL') {
            $query->where('status', $request->query('status'));
        }

        if ($request->filled('search')) {
            $s = $request->query('search');
            $query->where(function ($q) use ($s) {
                $q->where('name', 'like', "%{$s}%")
                    ->orWhere('code', 'like', "%{$s}%")
                    ->orWhere('specialization', 'like', "%{$s}%");
            });
        }

        $mechanics = $query->orderBy('kpi_points', 'desc')->orderBy('name', 'asc')->get();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $mechanics,
        ]);
    }

    public function show(Request $request, int $id): JsonResponse
    {
        $this->checkWorkshopAccess($request);

        $mechanic = Mechanic::with([
            'workOrders' => function ($q) {
                $q->with(['customer', 'vehicle.variant.model.brand'])->orderBy('id', 'desc')->take(30);
            },
            'assignedWorkOrders' => function ($q) {
                $q->with(['customer', 'vehicle.variant.model.brand'])->orderBy('id', 'desc')->take(30);
            },
            'evaluations.recordedBy',
        ])->findOrFail($id);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $mechanic,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $this->checkWorkshopAccess($request);

        $validated = $request->validate([
            'name' => 'required|string|max:150',
            'code' => 'nullable|string|max:30|unique:mechanics,code',
            'phone' => ['nullable', 'string', 'max:30', 'regex:/^[0-9]+$/'],
            'specialization' => 'required|string|max:100',
            'status' => 'nullable|in:AVAILABLE,ON_DUTY,OFF,INACTIVE',
            'notes' => 'nullable|string|max:1000',
        ], [
            'phone.regex' => 'No. HP / WhatsApp harus diisi dengan angka.',
        ]);

        if (empty($validated['code'])) {
            $count = Mechanic::count() + 1;
            $validated['code'] = 'MCH-' . str_pad((string) $count, 3, '0', STR_PAD_LEFT);
        }

        $mechanic = Mechanic::create($validated);

        AuditLog::create([
            'user_id' => $request->user()->id,
            'action' => 'CREATE_MECHANIC',
            'module' => 'WORKSHOP',
            'record_id' => $mechanic->id,
            'payload' => json_encode(['name' => $mechanic->name, 'code' => $mechanic->code]),
            'ip_address' => $request->ip(),
        ]);

        return response()->json([
            'success' => true,
            'statusCode' => 201,
            'data' => $mechanic,
        ], 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $this->checkWorkshopAccess($request);

        $mechanic = Mechanic::findOrFail($id);

        $validated = $request->validate([
            'name' => 'sometimes|required|string|max:150',
            'code' => "sometimes|nullable|string|max:30|unique:mechanics,code,{$id}",
            'phone' => ['sometimes', 'nullable', 'string', 'max:30', 'regex:/^[0-9]+$/'],
            'specialization' => 'sometimes|required|string|max:100',
            'status' => 'sometimes|required|in:AVAILABLE,ON_DUTY,OFF,INACTIVE',
            'notes' => 'sometimes|nullable|string|max:1000',
        ], [
            'phone.regex' => 'No. HP / WhatsApp harus diisi dengan angka.',
        ]);

        $mechanic->update($validated);

        AuditLog::create([
            'user_id' => $request->user()->id,
            'action' => 'UPDATE_MECHANIC',
            'module' => 'WORKSHOP',
            'record_id' => $mechanic->id,
            'payload' => json_encode($validated),
            'ip_address' => $request->ip(),
        ]);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $mechanic,
        ]);
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $this->checkWorkshopAccess($request);

        $mechanic = Mechanic::findOrFail($id);

        if ($mechanic->workOrders()->exists()) {
            $mechanic->update(['status' => 'INACTIVE']);
        } else {
            $mechanic->delete();
        }

        AuditLog::create([
            'user_id' => $request->user()->id,
            'action' => 'DEACTIVATE_MECHANIC',
            'module' => 'WORKSHOP',
            'record_id' => $id,
            'payload' => json_encode(['id' => $id]),
            'ip_address' => $request->ip(),
        ]);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'message' => 'Data mekanik berhasil diperbarui/dinonaktifkan.',
        ]);
    }

    /**
     * Mengambil riwayat log evaluasi, kedisiplinan, dan poin KPI teknisi.
     */
    public function getEvaluations(Request $request, int $id): JsonResponse
    {
        $this->checkWorkshopAccess($request);

        $evaluations = MechanicEvaluation::with(['recordedBy', 'workOrder'])
            ->where('mechanic_id', $id)
            ->orderBy('created_at', 'desc')
            ->get();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $evaluations,
        ]);
    }

    /**
     * Admin Bengkel mencatat evaluasi insiden, pelanggaran, kecurangan, atau reward performa teknisi.
     */
    public function addEvaluation(Request $request, int $id): JsonResponse
    {
        $this->checkWorkshopAccess($request);

        $mechanic = Mechanic::findOrFail($id);

        $validated = $request->validate([
            'type' => 'required|in:KPI_JOB_COMPLETION,ATTENDANCE_PRESENT,ATTENDANCE_ABSENT,ATTENDANCE_LATE,DISCIPLINARY_INFRACTION,CHEATING_FRAUD,COMMENDATION',
            'pointsDelta' => 'required|integer',
            'title' => 'required|string|max:150',
            'description' => 'nullable|string',
            'incidentDate' => 'nullable|date',
            'workOrderId' => 'nullable|exists:work_orders,id',
        ]);

        $evaluation = MechanicEvaluation::create([
            'mechanic_id' => $mechanic->id,
            'recorded_by_id' => $request->user()->id,
            'work_order_id' => $validated['workOrderId'] ?? null,
            'type' => $validated['type'],
            'points_delta' => $validated['pointsDelta'],
            'title' => $validated['title'],
            'description' => $validated['description'] ?? null,
            'incident_date' => $validated['incidentDate'] ?? now()->toDateString(),
        ]);

        // Perbarui total kpi_points pada mekanik
        $newPoints = max(0, $mechanic->kpi_points + $validated['pointsDelta']);
        $mechanic->update(['kpi_points' => $newPoints]);

        AuditLog::create([
            'user_id' => $request->user()->id,
            'action' => 'RECORD_MECHANIC_EVALUATION',
            'module' => 'WORKSHOP',
            'record_id' => $evaluation->id,
            'payload' => json_encode($validated),
            'ip_address' => $request->ip(),
        ]);

        return response()->json([
            'success' => true,
            'statusCode' => 201,
            'message' => 'Catatan evaluasi teknisi berhasil disimpan dan skor KPI diperbarui.',
            'data' => $evaluation->load('recordedBy'),
        ], 201);
    }

    /**
     * Pencatatan absensi shift harian mekanik oleh Admin Bengkel.
     */
    public function recordAttendance(Request $request, int $id): JsonResponse
    {
        $this->checkWorkshopAccess($request);

        $mechanic = Mechanic::findOrFail($id);

        $validated = $request->validate([
            'status' => 'required|in:AVAILABLE,ON_DUTY,OFF,INACTIVE',
            'attendanceType' => 'required|in:PRESENT,ABSENT,LATE,OFF',
            'notes' => 'nullable|string|max:255',
        ]);

        $pointsDelta = 0;
        if ($validated['attendanceType'] === 'LATE') {
            $pointsDelta = -5;
        } elseif ($validated['attendanceType'] === 'ABSENT') {
            $pointsDelta = -15;
        }

        $mechanic->update(['status' => $validated['status']]);

        if ($pointsDelta !== 0) {
            $newPoints = max(0, $mechanic->kpi_points + $pointsDelta);
            $mechanic->update(['kpi_points' => $newPoints]);

            MechanicEvaluation::create([
                'mechanic_id' => $mechanic->id,
                'recorded_by_id' => $request->user()->id,
                'type' => $validated['attendanceType'] === 'LATE' ? 'ATTENDANCE_LATE' : 'ATTENDANCE_ABSENT',
                'points_delta' => $pointsDelta,
                'title' => "Absensi Shift: {$validated['attendanceType']}",
                'description' => $validated['notes'] ?? 'Pencatatan absensi harian shift mekanik oleh Admin Bengkel.',
                'incident_date' => now()->toDateString(),
            ]);
        }

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'message' => 'Status shift dan absensi teknisi berhasil diperbarui.',
            'data' => $mechanic,
        ]);
    }
}
