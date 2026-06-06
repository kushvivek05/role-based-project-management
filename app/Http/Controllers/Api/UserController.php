<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreUserRequest;
use App\Http\Requests\UpdateUserRequest;
use App\Models\User;
use App\Services\AuditLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UserController extends Controller
{
    public function index(Request $request)
    {
        return User::query()
            ->with('role')
            ->when($request->filled('role'), fn ($q) => $q->whereRelation('role', 'name', $request->string('role')))
            ->when($request->filled('active'), fn ($q) => $q->where('is_active', $request->boolean('active')))
            ->latest()
            ->paginate($request->integer('per_page', 15));
    }

    public function store(StoreUserRequest $request, AuditLogger $audit): JsonResponse
    {
        $user = User::query()->create($request->validated());
        $audit->log('user.created', $user, [], $user->only(['name', 'email', 'role_id', 'is_active']));

        return response()->json($user->load('role'), 201);
    }

    public function show(User $user): User
    {
        return $user->load('role');
    }

    public function employees(Request $request)
    {
        return User::query()
            ->with('role')
            ->whereRelation('role', 'name', 'employee')
            ->where('is_active', true)
            ->when($request->user()->hasRole('project_manager'), fn ($q) => $q->where('is_active', true))
            ->latest()
            ->get();
    }

    public function update(UpdateUserRequest $request, User $user, AuditLogger $audit): User
    {
        $previous = $user->only(['name', 'email', 'role_id', 'is_active']);
        $user->update($request->validated());
        $audit->log('user.updated', $user, $previous, $user->only(['name', 'email', 'role_id', 'is_active']));

        return $user->load('role');
    }

    public function destroy(User $user, AuditLogger $audit): JsonResponse
    {
        $previous = $user->only(['is_active']);
        $user->update(['is_active' => false]);
        $audit->log('user.deactivated', $user, $previous, ['is_active' => false]);

        return response()->json(['message' => 'User deactivated.']);
    }
}
