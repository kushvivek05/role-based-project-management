<?php

namespace App\Services;

use App\Enums\RoleName;
use App\Enums\TaskStatus;
use App\Models\Project;
use App\Models\Task;
use App\Models\User;
use App\Models\WorkLog;

class DashboardService
{
    public function for(User $user): array
    {
        return match ($user->role->name) {
            RoleName::Admin->value => $this->admin(),
            RoleName::ProjectManager->value => $this->manager($user),
            default => $this->employee($user),
        };
    }

    private function admin(): array
    {
        return [
            'total_projects' => Project::query()->count(),
            'total_tasks' => Task::query()->count(),
            'active_employees' => User::query()->whereRelation('role', 'name', RoleName::Employee->value)->where('is_active', true)->count(),
            'overdue_tasks' => Task::query()->where('deadline', '<', now())->where('status', '!=', TaskStatus::Completed->value)->count(),
            'completed_tasks' => Task::query()->where('status', TaskStatus::Completed->value)->count(),
            'progress' => $this->progress(Task::query()),
        ];
    }

    private function manager(User $user): array
    {
        $tasks = Task::query()->whereRelation('project', 'manager_id', $user->id);

        return [
            'managed_projects' => Project::query()->where('manager_id', $user->id)->count(),
            'active_tasks' => (clone $tasks)->whereNotIn('status', [TaskStatus::Completed->value, TaskStatus::Blocked->value])->count(),
            'upcoming_deadlines' => (clone $tasks)->whereBetween('deadline', [now(), now()->addDays(7)])->count(),
            'employee_productivity' => WorkLog::query()
                ->selectRaw('employee_id, sum(hours_worked) as total_hours, count(*) as logs_count')
                ->whereRelation('task.project', 'manager_id', $user->id)
                ->groupBy('employee_id')
                ->with('employee:id,name,email')
                ->limit(10)
                ->get(),
        ];
    }

    private function employee(User $user): array
    {
        $tasks = Task::query()->whereRelation('assignment', 'employee_id', $user->id);

        return [
            'assigned_tasks' => (clone $tasks)->count(),
            'tasks_due_soon' => (clone $tasks)->whereBetween('deadline', [now(), now()->addDays(2)])->count(),
            'completed_tasks' => (clone $tasks)->where('status', TaskStatus::Completed->value)->count(),
            'recent_activity_logs' => WorkLog::query()->where('employee_id', $user->id)->latest()->limit(5)->get(),
        ];
    }

    private function progress($query): array
    {
        $total = (clone $query)->count();
        $completed = (clone $query)->where('status', TaskStatus::Completed->value)->count();

        return [
            'total' => $total,
            'completed' => $completed,
            'completion_percent' => $total === 0 ? 0 : round(($completed / $total) * 100, 2),
        ];
    }
}
