<?php

namespace App\Services;

use App\Enums\RoleName;
use App\Models\Task;
use App\Models\TaskAssignment;
use App\Models\User;
use Illuminate\Validation\ValidationException;

class TaskAssignmentService
{
    public function assign(Task $task, User $employee, User $assignedBy): TaskAssignment
    {
        if (! $employee->hasRole(RoleName::Employee)) {
            throw ValidationException::withMessages([
                'employee_id' => 'Tasks can only be assigned to employees.',
            ]);
        }

        return TaskAssignment::query()->updateOrCreate(
            ['task_id' => $task->id],
            [
                'employee_id' => $employee->id,
                'assigned_by' => $assignedBy->id,
            ],
        );
    }
}
