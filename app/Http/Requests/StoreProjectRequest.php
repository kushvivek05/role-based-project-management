<?php

namespace App\Http\Requests;

use App\Enums\ProjectStatus;
use App\Enums\RoleName;
use App\Models\Role;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreProjectRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:160'],
            'description' => ['nullable', 'string', 'max:5000'],
            'start_date' => ['required', 'date'],
            'end_date' => ['required', 'date', 'after_or_equal:start_date'],
            'status' => ['required', Rule::enum(ProjectStatus::class)],
            'manager_id' => ['required', Rule::exists('users', 'id')->where(fn ($q) => $q->whereIn('role_id', Role::query()->select('id')->where('name', RoleName::ProjectManager->value)))],
        ];
    }
}
