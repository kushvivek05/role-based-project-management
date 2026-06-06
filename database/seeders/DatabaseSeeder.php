<?php

namespace Database\Seeders;

use App\Enums\ProjectStatus;
use App\Enums\RoleName;
use App\Enums\TaskPriority;
use App\Enums\TaskStatus;
use App\Models\Project;
use App\Models\Role;
use App\Models\Task;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $adminRole = Role::query()->updateOrCreate(['name' => RoleName::Admin->value], ['label' => 'Admin']);
        $managerRole = Role::query()->updateOrCreate(['name' => RoleName::ProjectManager->value], ['label' => 'Project Manager']);
        $employeeRole = Role::query()->updateOrCreate(['name' => RoleName::Employee->value], ['label' => 'Employee']);

        $admin = User::query()->updateOrCreate(
            ['email' => 'admin@example.com'],
            ['name' => 'Admin User', 'password' => Hash::make('password'), 'role_id' => $adminRole->id, 'is_active' => true],
        );

        $manager = User::query()->updateOrCreate(
            ['email' => 'manager@example.com'],
            ['name' => 'Project Manager', 'password' => Hash::make('password'), 'role_id' => $managerRole->id, 'is_active' => true],
        );

        $employee = User::query()->updateOrCreate(
            ['email' => 'employee@example.com'],
            ['name' => 'Employee User', 'password' => Hash::make('password'), 'role_id' => $employeeRole->id, 'is_active' => true],
        );

        $project = Project::query()->updateOrCreate(
            ['name' => 'Client Portal'],
            [
                'description' => 'A seeded project used for local testing.',
                'start_date' => now()->toDateString(),
                'end_date' => now()->addMonth()->toDateString(),
                'status' => ProjectStatus::Active,
                'manager_id' => $manager->id,
            ],
        );

        $task = Task::query()->updateOrCreate(
            ['project_id' => $project->id, 'name' => 'Build authentication API'],
            [
                'description' => 'Implement login, logout, and RBAC.',
                'priority' => TaskPriority::High,
                'status' => TaskStatus::InProgress,
                'deadline' => now()->addDays(2),
                'estimated_hours' => 12,
                'created_by' => $admin->id,
            ],
        );

        $task->assignment()->updateOrCreate([], [
            'employee_id' => $employee->id,
            'assigned_by' => $manager->id,
        ]);
    }
}
