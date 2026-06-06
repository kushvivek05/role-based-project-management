<?php

namespace Database\Factories;

use App\Models\Project;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

class TaskFactory extends Factory
{
    public function definition(): array
    {
        return [
            'project_id' => Project::factory(),
            'created_by' => User::factory(),
            'name' => fake()->sentence(3),
            'description' => fake()->paragraph(),
            'priority' => 'medium',
            'status' => 'to_do',
            'deadline' => now()->addDays(3),
            'estimated_hours' => 8,
        ];
    }
}
