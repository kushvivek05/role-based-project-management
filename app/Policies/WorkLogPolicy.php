<?php

namespace App\Policies;

use App\Enums\RoleName;
use App\Models\Task;
use App\Models\User;
use App\Models\WorkLog;

class WorkLogPolicy
{
    public function viewAny(User $user, Task $task): bool
    {
        return $user->hasRole(RoleName::Admin)
            || ($user->hasRole(RoleName::ProjectManager) && $task->project->manager_id === $user->id)
            || ($user->hasRole(RoleName::Employee) && $task->assignment?->employee_id === $user->id);
    }

    public function create(User $user, Task $task): bool
    {
        return $user->hasRole(RoleName::Employee) && $task->assignment?->employee_id === $user->id;
    }

    public function reply(User $user, WorkLog $workLog): bool
    {
        return $user->hasRole(RoleName::Admin)
            || ($user->hasRole(RoleName::ProjectManager) && $workLog->task->project->manager_id === $user->id);
    }
}
