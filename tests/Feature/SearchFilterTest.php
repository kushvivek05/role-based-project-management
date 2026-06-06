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

class SearchFilterTest extends TestCase
{
    use RefreshDatabase;

    public function test_projects_can_be_searched_by_name_and_description(): void
    {
        $admin = $this->user(RoleName::Admin);
        $matching = Project::factory()->create(['name' => 'Website Redesign', 'description' => 'UI refresh for the client portal']);
        Project::factory()->create(['name' => 'Database Migration', 'description' => 'Move legacy data to new schema']);

        Sanctum::actingAs($admin->load('role'));

        $response = $this->getJson('/api/projects?q=client');

        $response->assertOk();
        $this->assertCount(1, $response->json('data'));
        $this->assertSame($matching->id, $response->json('data.0.id'));
    }

    public function test_tasks_can_be_filtered_by_project_and_searched_by_name(): void
    {
        $managerRole = Role::query()->firstOrCreate(['name' => RoleName::ProjectManager->value], ['label' => 'Project Manager']);
        $employeeRole = Role::query()->firstOrCreate(['name' => RoleName::Employee->value], ['label' => 'Employee']);

        $manager = User::factory()->create(['role_id' => $managerRole->id]);
        $employee = User::factory()->create(['role_id' => $employeeRole->id]);

        $project = Project::factory()->create(['manager_id' => $manager->id, 'name' => 'Alpha Launch']);
        $otherProject = Project::factory()->create(['manager_id' => $manager->id, 'name' => 'Beta Rollout']);

        $task = Task::factory()->create(['project_id' => $project->id, 'created_by' => $manager->id, 'name' => 'Client onboarding flow']);
        $task->assignment()->create(['employee_id' => $employee->id, 'assigned_by' => $manager->id]);

        Task::factory()->create(['project_id' => $otherProject->id, 'created_by' => $manager->id, 'name' => 'API integration']);

        Sanctum::actingAs($manager->load('role'));

        $response = $this->getJson("/api/tasks?project_id={$project->id}&q=client");

        $response->assertOk();
        $this->assertCount(1, $response->json('data'));
        $this->assertSame($task->id, $response->json('data.0.id'));
    }

    private function user(RoleName $role): User
    {
        $roleModel = Role::query()->firstOrCreate(['name' => $role->value], ['label' => (string) str($role->value)->headline()]);

        return User::factory()->create(['role_id' => $roleModel->id]);
    }
}
