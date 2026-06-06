<?php

use App\Http\Controllers\Api\AuditLogController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\ProjectController;
use App\Http\Controllers\Api\ReportController;
use App\Http\Controllers\Api\TaskController;
use App\Http\Controllers\Api\UserController;
use App\Http\Controllers\Api\WorkLogController;
use Illuminate\Support\Facades\Route;

Route::post('login', [AuthController::class, 'login'])->middleware('throttle:5,1');
Route::post('password/forgot', [AuthController::class, 'forgotPassword'])->middleware('throttle:6,1');
Route::post('password/reset', [AuthController::class, 'resetPassword'])->middleware('throttle:6,1');

Route::middleware(['auth:sanctum', 'active'])->group(function (): void {
    Route::post('logout', [AuthController::class, 'logout']);
    Route::get('dashboard', DashboardController::class);

    Route::apiResource('users', UserController::class)->middleware('role:admin');
    Route::get('employees', [UserController::class, 'employees'])->middleware('role:admin,project_manager');
    Route::get('roles', [\App\Http\Controllers\Api\RoleController::class, 'index'])->middleware('role:admin');
    Route::apiResource('projects', ProjectController::class);
    Route::post('projects/{project}/archive', [ProjectController::class, 'archive']);

    Route::apiResource('tasks', TaskController::class);
    Route::patch('tasks/{task}/status', [TaskController::class, 'status']);
    Route::get('tasks/{task}/timeline', [TaskController::class, 'timeline']);

    Route::get('tasks/{task}/work-logs', [WorkLogController::class, 'index']);
    Route::post('tasks/{task}/work-logs', [WorkLogController::class, 'store']);
    Route::post('work-logs/{workLog}/replies', [WorkLogController::class, 'reply']);

    Route::get('reports/projects', [ReportController::class, 'projects'])->middleware('role:admin,project_manager');
    Route::get('reports/employees', [ReportController::class, 'employees'])->middleware('role:admin,project_manager');
    Route::get('audit-logs', AuditLogController::class)->middleware('role:admin');
});
