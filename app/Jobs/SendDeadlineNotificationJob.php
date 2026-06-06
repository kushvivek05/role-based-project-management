<?php

namespace App\Jobs;

use App\Mail\DeadlineNotificationMail;
use App\Models\Notification;
use App\Models\Task;
use App\Models\User;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Mail;

class SendDeadlineNotificationJob implements ShouldQueue
{
    use Queueable;

    public function __construct(private readonly int $taskId) {}

    public function handle(): void
    {
        $task = Task::query()->with(['assignment.employee', 'project.manager'])->find($this->taskId);

        if (! $task || $task->status->value === 'completed' || ! $task->assignment?->employee) {
            return;
        }

        $minutesUntilDeadline = now()->diffInMinutes($task->deadline, false);

        foreach ([2880, 1440, 720, 60] as $window) {
            if ($minutesUntilDeadline <= $window && $minutesUntilDeadline > $window - 15) {
                $this->send($task->assignment->employee, $task, "deadline_reminder_{$window}", "Task due in {$this->label($window)}");
                $this->send($task->project->manager, $task, "manager_upcoming_{$window}", 'Upcoming task deadline');
            }
        }

        if ($minutesUntilDeadline < 0) {
            $this->send($task->assignment->employee, $task, 'employee_overdue', 'Task is overdue');
            $this->send($task->project->manager, $task, 'manager_overdue', 'Assigned task is overdue');
        }
    }

    private function send(User $user, Task $task, string $type, string $subject): void
    {
        $notification = Notification::query()->firstOrCreate(
            ['user_id' => $user->id, 'task_id' => $task->id, 'type' => $type],
            [
                'channel' => 'email',
                'subject' => $subject,
                'body' => "{$task->name} deadline: {$task->deadline->toDateTimeString()}",
            ],
        );

        if ($notification->sent_at) {
            return;
        }

        Mail::to($user->email)->send(new DeadlineNotificationMail($user, $task, $notification));
        $notification->update(['sent_at' => now()]);
    }

    private function label(int $minutes): string
    {
        return match ($minutes) {
            2880 => '48 hours',
            1440 => '24 hours',
            720 => '12 hours',
            default => '1 hour',
        };
    }
}
