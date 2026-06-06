<?php

namespace App\Console\Commands;

use App\Jobs\SendDeadlineNotificationJob;
use App\Models\Task;
use Illuminate\Console\Command;

class ScanDeadlinesCommand extends Command
{
    protected $signature = 'deadlines:scan';

    protected $description = 'Dispatch deadline reminder and overdue alert jobs.';

    public function handle(): int
    {
        Task::query()
            ->with(['assignment.employee', 'project.manager'])
            ->where('status', '!=', 'completed')
            ->whereNotNull('deadline')
            ->where('deadline', '<=', now()->addHours(48))
            ->chunkById(100, function ($tasks): void {
                foreach ($tasks as $task) {
                    SendDeadlineNotificationJob::dispatch($task->id);
                }
            });

        $this->info('Deadline scan dispatched.');

        return self::SUCCESS;
    }
}
