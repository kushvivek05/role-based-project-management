<?php

namespace App\Http\Controllers\Api;

use App\Enums\RoleName;
use App\Enums\TaskStatus;
use App\Http\Controllers\Controller;
use App\Models\Project;
use App\Models\Task;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ReportController extends Controller
{
    public function projects(Request $request)
    {
        return Project::query()
            ->when($request->user()->hasRole(RoleName::ProjectManager), fn ($q) => $q->where('manager_id', $request->user()->id))
            ->withCount([
                'tasks as total_tasks',
                'tasks as completed_tasks' => fn ($q) => $q->where('status', TaskStatus::Completed->value),
                'tasks as pending_tasks' => fn ($q) => $q->where('status', '!=', TaskStatus::Completed->value),
            ])
            ->paginate($request->integer('per_page', 15))
            ->through(function (Project $project) {
                $total = (int) $project->total_tasks;
                $project->completion_percent = $total === 0 ? 0 : round(($project->completed_tasks / $total) * 100, 2);

                return $project;
            });
    }

    public function employees(Request $request)
    {
        $query = User::query()
            ->whereRelation('role', 'name', RoleName::Employee->value)
            ->withCount([
                'taskAssignments as assigned_tasks',
                'taskAssignments as completed_tasks' => fn ($q) => $q->whereRelation('task', 'status', TaskStatus::Completed->value),
            ]);

        if ($request->user()->hasRole(RoleName::ProjectManager)) {
            $query->whereHas('taskAssignments.task.project', fn ($q) => $q->where('manager_id', $request->user()->id));
        }

        return $query->paginate($request->integer('per_page', 15))
            ->through(function (User $employee) {
                $taskIds = DB::table('task_assignments')
                    ->where('employee_id', $employee->id)
                    ->pluck('task_id');

                $employee->total_hours_logged = (float) DB::table('work_logs')
                    ->whereIn('task_id', $taskIds)
                    ->sum('hours_worked');

                $completionHours = Task::query()
                    ->whereIn('id', $taskIds)
                    ->whereNotNull('completed_at')
                    ->get(['created_at', 'completed_at'])
                    ->map(fn (Task $task) => $task->created_at->diffInHours($task->completed_at));

                $employee->avg_completion_hours = $completionHours->isEmpty() ? null : round($completionHours->avg(), 2);

                return $employee;
            });
    }
}
