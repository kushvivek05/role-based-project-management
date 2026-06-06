<?php

namespace App\Http\Controllers\Api;

use App\Enums\TaskStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\StoreTaskRequest;
use App\Http\Requests\UpdateTaskRequest;
use App\Models\Project;
use App\Models\Task;
use App\Models\User;
use App\Services\AuditLogger;
use App\Services\TaskAssignmentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class TaskController extends Controller
{
    public function index(Request $request)
    {
        return Task::query()
            ->with(['project:id,name,manager_id', 'assignment.employee:id,name,email'])
            ->when($request->user()->hasRole('project_manager'), fn ($q) => $q->whereRelation('project', 'manager_id', $request->user()->id))
            ->when($request->user()->hasRole('employee'), fn ($q) => $q->whereRelation('assignment', 'employee_id', $request->user()->id))
            ->when($request->filled('project_id'), fn ($q) => $q->where('project_id', $request->integer('project_id')))
            ->when($request->filled('status'), fn ($q) => $q->where('status', $request->string('status')))
            ->when($request->filled('priority'), fn ($q) => $q->where('priority', $request->string('priority')))
            ->when($request->filled('employee_id'), fn ($q) => $q->whereRelation('assignment', 'employee_id', $request->integer('employee_id')))
            ->when($request->filled('q'), fn ($q) => $q->where(function ($query) use ($request) {
                $search = '%' . $request->string('q') . '%';

                $query->where('name', 'like', $search)
                      ->orWhere('description', 'like', $search)
                      ->orWhereHas('project', fn ($projectQuery) => $projectQuery->where('name', 'like', $search));
            }))
            ->when($request->filled('deadline_from'), fn ($q) => $q->where('deadline', '>=', $request->date('deadline_from')))
            ->when($request->filled('deadline_to'), fn ($q) => $q->where('deadline', '<=', $request->date('deadline_to')))
            ->latest()
            ->paginate($request->integer('per_page', 15));
    }

    public function store(StoreTaskRequest $request, TaskAssignmentService $assignments, AuditLogger $audit): JsonResponse
    {
        $this->authorize('create', Task::class);
        $project = Project::query()->findOrFail($request->integer('project_id'));
        abort_if($request->user()->hasRole('project_manager') && $project->manager_id !== $request->user()->id, 403);

        $task = Task::query()->create($request->safe()->except('employee_id') + [
            'created_by' => $request->user()->id,
            'status' => $request->input('status', TaskStatus::Todo->value),
        ]);

        if ($request->filled('employee_id')) {
            $assignments->assign($task, User::query()->findOrFail($request->integer('employee_id')), $request->user());
        }

        $audit->log('task.created', $task, [], $task->load('assignment')->toArray());

        return response()->json($task->load(['project', 'assignment.employee']), 201);
    }

    public function show(Task $task): Task
    {
        $this->authorize('view', $task);

        return $task->load(['project.manager:id,name,email', 'assignment.employee:id,name,email', 'workLogs.replies.user:id,name,email']);
    }

    public function update(UpdateTaskRequest $request, Task $task, TaskAssignmentService $assignments, AuditLogger $audit): Task
    {
        $this->authorize('update', $task);
        abort_if($request->user()->hasRole('employee') && $request->hasAny(['name', 'description', 'priority', 'deadline', 'employee_id', 'estimated_hours']), 403);

        $previous = $task->load('assignment')->toArray();
        $payload = $request->safe()->except('employee_id');
        if (($payload['status'] ?? null) === TaskStatus::Completed->value) {
            $payload['completed_at'] = now();
        }
        $task->update($payload);

        if ($request->filled('employee_id')) {
            $assignments->assign($task, User::query()->findOrFail($request->integer('employee_id')), $request->user());
        }

        $audit->log('task.updated', $task, $previous, $task->fresh()->load('assignment')->toArray());

        return $task->load(['project', 'assignment.employee']);
    }

    public function status(Request $request, Task $task, AuditLogger $audit): Task
    {
        $this->authorize('update', $task);
        $data = $request->validate(['status' => ['required', Rule::enum(TaskStatus::class)]]);

        $previous = ['status' => $task->status->value];
        $task->update([
            'status' => $data['status'],
            'completed_at' => $data['status'] === TaskStatus::Completed->value ? now() : null,
        ]);
        $audit->log('task.status_changed', $task, $previous, ['status' => $data['status']]);

        return $task->load(['project', 'assignment.employee']);
    }

    public function timeline(Task $task)
    {
        $this->authorize('view', $task);

        return response()->json([
            'task' => $task->only(['id', 'name', 'status', 'deadline', 'created_at', 'completed_at']),
            'work_logs' => $task->workLogs()->with(['employee:id,name,email', 'replies.user:id,name,email'])->latest()->get(),
        ]);
    }

    public function destroy(Task $task, AuditLogger $audit): JsonResponse
    {
        $this->authorize('delete', $task);
        $audit->log('task.deleted', $task, $task->toArray());
        $task->delete();

        return response()->json(null, 204);
    }
}
