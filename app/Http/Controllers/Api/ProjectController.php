<?php

namespace App\Http\Controllers\Api;

use App\Enums\ProjectStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\StoreProjectRequest;
use App\Http\Requests\UpdateProjectRequest;
use App\Models\Project;
use App\Services\AuditLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProjectController extends Controller
{
    public function index(Request $request)
    {
        $this->authorize('viewAny', Project::class);

        return Project::query()
            ->with('manager:id,name,email')
            ->withCount(['tasks', 'tasks as completed_tasks_count' => fn ($q) => $q->where('status', 'completed')])
            ->when($request->user()->hasRole('project_manager'), fn ($q) => $q->where('manager_id', $request->user()->id))
            ->when($request->filled('status'), fn ($q) => $q->where('status', $request->string('status')))
            ->when($request->filled('manager_id'), fn ($q) => $q->where('manager_id', $request->integer('manager_id')))
            ->when($request->filled('q'), fn ($q) => $q->where(function ($query) use ($request) {
                $search = '%' . $request->string('q') . '%';

                $query->where('name', 'like', $search)
                      ->orWhere('description', 'like', $search);
            }))
            ->when($request->filled('from'), fn ($q) => $q->whereDate('start_date', '>=', $request->date('from')))
            ->when($request->filled('to'), fn ($q) => $q->whereDate('end_date', '<=', $request->date('to')))
            ->latest()
            ->paginate($request->integer('per_page', 15));
    }

    public function store(StoreProjectRequest $request, AuditLogger $audit): JsonResponse
    {
        $this->authorize('create', Project::class);

        $project = Project::query()->create($request->validated());
        $audit->log('project.created', $project, [], $project->toArray());

        return response()->json($project->load('manager:id,name,email'), 201);
    }

    public function show(Project $project): Project
    {
        $this->authorize('view', $project);

        return $project->load(['manager:id,name,email', 'tasks.assignment.employee:id,name,email']);
    }

    public function update(UpdateProjectRequest $request, Project $project, AuditLogger $audit): Project
    {
        $this->authorize('update', $project);

        $previous = $project->only(['name', 'description', 'start_date', 'end_date', 'status', 'manager_id']);
        $project->update($request->validated());
        $audit->log('project.updated', $project, $previous, $project->fresh()->toArray());

        return $project->load('manager:id,name,email');
    }

    public function archive(Project $project, AuditLogger $audit): JsonResponse
    {
        $this->authorize('update', $project);

        $previous = ['status' => $project->status->value];
        $project->update(['status' => ProjectStatus::Archived]);
        $audit->log('project.archived', $project, $previous, ['status' => ProjectStatus::Archived->value]);

        return response()->json($project);
    }

    public function destroy(Project $project, AuditLogger $audit): JsonResponse
    {
        $this->authorize('delete', $project);

        $audit->log('project.deleted', $project, $project->toArray());
        $project->delete();

        return response()->json(null, 204);
    }
}
