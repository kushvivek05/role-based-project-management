Hello {{ $user->name }},

{{ $notification->subject }}

Task: {{ $task->name }}
Project: {{ $task->project->name }}
Deadline: {{ $task->deadline->toDateTimeString() }}

{{ $notification->body }}
