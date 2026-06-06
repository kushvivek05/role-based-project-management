<?php

namespace App\Http\Requests;

use App\Enums\RoleName;
use App\Enums\TaskPriority;
use App\Enums\TaskStatus;
use App\Models\Role;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateTaskRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'name' => ['sometimes', 'string', 'max:160'],
            'description' => ['nullable', 'string', 'max:5000'],
            'priority' => ['sometimes', Rule::enum(TaskPriority::class)],
            'status' => ['sometimes', Rule::enum(TaskStatus::class)],
            'deadline' => ['sometimes', 'date'],
            'employee_id' => ['nullable', Rule::exists('users', 'id')->where(fn ($q) => $q->whereIn('role_id', Role::query()->select('id')->where('name', RoleName::Employee->value))->where('is_active', true))],
            'estimated_hours' => ['nullable', 'numeric', 'min:0', 'max:10000'],
        ];
    }
}
