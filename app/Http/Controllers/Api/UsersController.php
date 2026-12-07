<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class UsersController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = User::query();

        if ($request->filled('role')) {
            $query->where('role', $request->query('role'));
        }

        if ($request->filled('search')) {
            $s = $request->query('search');
            $query->where(function ($q) use ($s) {
                $q->where('full_name', 'like', "%{$s}%")
                    ->orWhere('email', 'like', "%{$s}%")
                    ->orWhere('phone', 'like', "%{$s}%");
            });
        }

        $page = max(1, (int) $request->query('page', 1));
        $limit = min(100, max(1, (int) $request->query('limit', 10)));

        $total = $query->count();
        $items = $query->skip(($page - 1) * $limit)
            ->take($limit)
            ->orderBy('id', 'asc')
            ->get();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => [
                'items' => $items,
                'meta' => [
                    'total' => $total,
                    'page' => $page,
                    'limit' => $limit,
                    'totalPages' => (int) ceil($total / $limit),
                ],
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'fullName' => 'required|string|max:150',
            'email' => 'required|email|max:191|unique:users,email',
            'password' => 'required|string|min:6',
            'phone' => ['nullable', 'string', 'max:30', 'regex:/^[0-9]+$/'],
            'role' => 'required|in:CUSTOMER,SALES,SALES_MANAGER,INVENTORY_STAFF,SPARE_PART_STAFF,FINANCE_STAFF,WORKSHOP_STAFF,ADMIN,MANAGEMENT',
            'isActive' => 'nullable|boolean',
        ]);

        $user = User::create([
            'full_name' => $validated['fullName'],
            'email' => $validated['email'],
            'password' => Hash::make($validated['password']),
            'phone' => $validated['phone'] ?? null,
            'role' => $validated['role'],
            'is_active' => $validated['isActive'] ?? true,
        ]);

        AuditLog::create([
            'user_id' => $request->user()->id,
            'action' => 'CREATE_USER',
            'module' => 'USERS',
            'record_id' => $user->id,
            'payload' => json_encode(['email' => $user->email, 'role' => $user->role]),
            'ip_address' => $request->ip(),
        ]);

        return response()->json([
            'success' => true,
            'statusCode' => 201,
            'data' => $user,
        ], 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $user = User::findOrFail($id);

        $validated = $request->validate([
            'fullName' => 'nullable|string|max:150',
            'phone' => ['nullable', 'string', 'max:30', 'regex:/^[0-9]+$/'],
            'role' => 'nullable|in:CUSTOMER,SALES,SALES_MANAGER,INVENTORY_STAFF,SPARE_PART_STAFF,FINANCE_STAFF,WORKSHOP_STAFF,ADMIN,MANAGEMENT',
            'isActive' => 'nullable|boolean',
            'password' => 'nullable|string|min:6',
        ]);

        // Self-lockout guard: prevent active admin from deactivating or changing their own role
        if ($request->user() && $request->user()->id === $user->id) {
            if (array_key_exists('isActive', $validated) && $validated['isActive'] === false) {
                return response()->json([
                    'success' => false,
                    'statusCode' => 422,
                    'message' => 'Anda tidak dapat menonaktifkan akun sendiri.',
                ], 422);
            }
            if (isset($validated['role']) && $validated['role'] !== $user->role) {
                return response()->json([
                    'success' => false,
                    'statusCode' => 422,
                    'message' => 'Anda tidak dapat mengubah peran akun sendiri.',
                ], 422);
            }
        }

        if (isset($validated['fullName'])) {
            $user->full_name = $validated['fullName'];
        }
        if (isset($validated['phone'])) {
            $user->phone = $validated['phone'];
        }
        if (isset($validated['role'])) {
            $user->role = $validated['role'];
        }
        if (isset($validated['isActive'])) {
            $user->is_active = $validated['isActive'];
        }
        if (! empty($validated['password'])) {
            $user->password = Hash::make($validated['password']);
        }

        $user->save();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $user,
        ]);
    }
}

