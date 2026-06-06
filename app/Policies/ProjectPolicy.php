<?php

namespace App\Policies;

use App\Enums\RoleName;
use App\Models\Project;
use App\Models\User;

class ProjectPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasRole(RoleName::Admin, RoleName::ProjectManager);
    }

    public function view(User $user, Project $project): bool
    {
        return $user->hasRole(RoleName::Admin) || ($user->hasRole(RoleName::ProjectManager) && $project->manager_id === $user->id);
    }

    public function create(User $user): bool
    {
        return $user->hasRole(RoleName::Admin);
    }

    public function update(User $user, Project $project): bool
    {
        return $user->hasRole(RoleName::Admin) || ($user->hasRole(RoleName::ProjectManager) && $project->manager_id === $user->id);
    }

    public function delete(User $user, Project $project): bool
    {
        return $user->hasRole(RoleName::Admin);
    }
}
