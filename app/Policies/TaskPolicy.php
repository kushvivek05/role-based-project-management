<?php

namespace App\Policies;

use App\Enums\RoleName;
use App\Models\Task;
use App\Models\User;

class TaskPolicy
{
    public function viewAny(User $user): bool
    {
        return true;
    }

    public function view(User $user, Task $task): bool
    {
        return $user->hasRole(RoleName::Admin)
            || ($user->hasRole(RoleName::ProjectManager) && $task->project->manager_id === $user->id)
            || ($user->hasRole(RoleName::Employee) && $task->assignment?->employee_id === $user->id);
    }

    public function create(User $user): bool
    {
        return $user->hasRole(RoleName::Admin, RoleName::ProjectManager);
    }

    public function update(User $user, Task $task): bool
    {
        return $user->hasRole(RoleName::Admin)
            || ($user->hasRole(RoleName::ProjectManager) && $task->project->manager_id === $user->id)
            || ($user->hasRole(RoleName::Employee) && $task->assignment?->employee_id === $user->id);
    }

    public function delete(User $user, Task $task): bool
    {
        return $user->hasRole(RoleName::Admin);
    }
}
