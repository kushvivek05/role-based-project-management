<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreLogReplyRequest;
use App\Http\Requests\StoreWorkLogRequest;
use App\Models\Task;
use App\Models\WorkLog;
use App\Services\AuditLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class WorkLogController extends Controller
{
    public function index(Request $request, Task $task)
    {
        $this->authorize('viewAny', [WorkLog::class, $task]);

        return $task->workLogs()
            ->with(['employee:id,name,email', 'replies.user:id,name,email'])
            ->when($request->filled('employee_id'), fn ($q) => $q->where('employee_id', $request->integer('employee_id')))
            ->when($request->filled('from'), fn ($q) => $q->whereDate('created_at', '>=', $request->date('from')))
            ->when($request->filled('to'), fn ($q) => $q->whereDate('created_at', '<=', $request->date('to')))
            ->latest()
            ->paginate($request->integer('per_page', 15));
    }

    public function store(StoreWorkLogRequest $request, Task $task, AuditLogger $audit): JsonResponse
    {
        $this->authorize('create', [WorkLog::class, $task]);

        $path = $request->file('attachment')?->store('work-log-attachments');
        $workLog = $task->workLogs()->create([
            'employee_id' => $request->user()->id,
            'description' => $request->string('description'),
            'hours_worked' => $request->input('hours_worked'),
            'attachment_path' => $path,
        ]);
        $audit->log('work_log.submitted', $workLog, [], $workLog->toArray());

        return response()->json($workLog->load('employee:id,name,email'), 201);
    }

    public function reply(StoreLogReplyRequest $request, WorkLog $workLog, AuditLogger $audit): JsonResponse
    {
        $this->authorize('reply', $workLog);

        $reply = $workLog->replies()->create([
            'user_id' => $request->user()->id,
            'message' => $request->string('message'),
        ]);
        $audit->log('work_log.reply_created', $reply, [], $reply->toArray());

        return response()->json($reply->load('user:id,name,email'), 201);
    }
}
