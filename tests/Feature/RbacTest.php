<?php

namespace Tests\Feature;

use App\Enums\RoleName;
use App\Models\Project;
use App\Models\Role;
use App\Models\Task;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class RbacTest extends TestCase
{
    use RefreshDatabase;

    public function test_employee_only_sees_assigned_tasks(): void
    {
        $manager = $this->user(RoleName::ProjectManager);
        $employee = $this->user(RoleName::Employee);
        $otherEmployee = $this->user(RoleName::Employee);

        $project = Project::factory()->create(['manager_id' => $manager->id]);
        $assigned = Task::factory()->create(['project_id' => $project->id, 'created_by' => $manager->id]);
        $assigned->assignment()->create(['employee_id' => $employee->id, 'assigned_by' => $manager->id]);

        $hidden = Task::factory()->create(['project_id' => $project->id, 'created_by' => $manager->id]);
        $hidden->assignment()->create(['employee_id' => $otherEmployee->id, 'assigned_by' => $manager->id]);

        Sanctum::actingAs($employee->load('role'));

        $taskIds = collect($this->getJson('/api/tasks')->assertOk()->json('data'))->pluck('id');

        $this->assertTrue($taskIds->contains($assigned->id));
        $this->assertFalse($taskIds->contains($hidden->id));
    }

    public function test_manager_cannot_access_other_manager_project(): void
    {
        $manager = $this->user(RoleName::ProjectManager);
        $otherManager = $this->user(RoleName::ProjectManager);
        $project = Project::factory()->create(['manager_id' => $otherManager->id]);

        Sanctum::actingAs($manager->load('role'));

        $this->getJson("/api/projects/{$project->id}")->assertForbidden();
    }

    public function test_employee_can_submit_work_log_for_assigned_task(): void
    {
        $manager = $this->user(RoleName::ProjectManager);
        $employee = $this->user(RoleName::Employee);
        $project = Project::factory()->create(['manager_id' => $manager->id]);
        $task = Task::factory()->create(['project_id' => $project->id, 'created_by' => $manager->id]);
        $task->assignment()->create(['employee_id' => $employee->id, 'assigned_by' => $manager->id]);

        Sanctum::actingAs($employee->load('role'));

        $this->postJson("/api/tasks/{$task->id}/work-logs", [
            'description' => 'Completed validation rules.',
            'hours_worked' => 2.5,
        ])->assertCreated();

        $this->assertDatabaseHas('work_logs', [
            'task_id' => $task->id,
            'employee_id' => $employee->id,
            'hours_worked' => 2.5,
        ]);
    }

    private function user(RoleName $role): User
    {
        $roleModel = Role::query()->firstOrCreate(['name' => $role->value], ['label' => (string) str($role->value)->headline()]);

        return User::factory()->create(['role_id' => $roleModel->id]);
    }
}
