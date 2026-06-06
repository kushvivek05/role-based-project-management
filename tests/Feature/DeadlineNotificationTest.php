<?php

namespace Tests\Feature;

use App\Jobs\SendDeadlineNotificationJob;
use App\Models\Project;
use App\Models\Role;
use App\Models\Task;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class DeadlineNotificationTest extends TestCase
{
    use RefreshDatabase;

    public function test_deadline_job_creates_employee_and_manager_reminders(): void
    {
        Mail::fake();

        $managerRole = Role::query()->create(['name' => 'project_manager', 'label' => 'Project Manager']);
        $employeeRole = Role::query()->create(['name' => 'employee', 'label' => 'Employee']);
        $manager = User::factory()->create(['role_id' => $managerRole->id]);
        $employee = User::factory()->create(['role_id' => $employeeRole->id]);

        $project = Project::factory()->create(['manager_id' => $manager->id]);
        $task = Task::factory()->create([
            'project_id' => $project->id,
            'created_by' => $manager->id,
            'deadline' => now()->addHours(24),
        ]);
        $task->assignment()->create(['employee_id' => $employee->id, 'assigned_by' => $manager->id]);

        (new SendDeadlineNotificationJob($task->id))->handle();

        $this->assertDatabaseHas('notifications', ['user_id' => $employee->id, 'task_id' => $task->id, 'type' => 'deadline_reminder_1440']);
        $this->assertDatabaseHas('notifications', ['user_id' => $manager->id, 'task_id' => $task->id, 'type' => 'manager_upcoming_1440']);
    }
}
