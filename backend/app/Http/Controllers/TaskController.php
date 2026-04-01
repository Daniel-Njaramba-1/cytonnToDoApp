<?php

namespace App\Http\Controllers;

use App\Models\Task;
use App\Models\TaskLog;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\JsonResponse;

class TaskController extends Controller
{
    // GET /api/tasks
    public function getTasks(Request $request): JsonResponse 
    {
        $request->validate([
            'status'   => 'sometimes|in:pending,in_progress,done',
            'priority' => 'sometimes|in:low,medium,high',
        ]);

        $query = Task::where('user_id', $request->user()->id);

        if ($request->has('status')) {
            $query->where('status', $request->status);
        }

        if ($request->has('priority')) {
            $query->where('priority', $request->priority);
        }

        $tasks = $query->orderByRaw("
                    CASE priority
                        WHEN 'high'   THEN 1
                        WHEN 'medium' THEN 2
                        WHEN 'low'    THEN 3
                        ELSE 4
                    END ASC
                ")
                ->orderBy('due_date', 'asc')
                ->get();

        if ($tasks->isEmpty()) {
            return response()->json([
                'message' => 'No tasks found matching your criteria.',
                'data'    => [],
            ], 200);
        }

        return response()->json([
            'message' => 'Tasks retrieved successfully.',
            'data'    => $tasks,
        ], 200);
    }

    // GET /api/tasks/{id}
    public function getTaskById(Request $request, int $id): JsonResponse 
    {
        $task = Task::where('id', $id)
            ->where('user_id', $request->user()->id)
            ->first();
        
        if (!$task) {
            return response()->json([
                'message' => 'Task not found',
            ], 404);
        }

        return response()->json([
            'data' => $task,
        ], 200);
    }

    // POST /api/tasks
    public function createTask(Request $request): JsonResponse 
    {
        $validated = $request->validate([
            'title' => [
                'required',
                'string',
                'max:255',
                Rule::unique('tasks')->where(fn ($query) => 
                    $query->whereDate('due_date', Carbon::parse($request->due_date)->toDateString())
                        ->where('user_id', $request->user()->id)
                ),
            ],
            'due_date' => 'required|date|after:now',
            'priority' => 'required|in:low,medium,high',
        ]);

        $task = Task::create([
            'user_id'  => $request->user()->id,
            'title'    => $validated['title'],
            'due_date' => $validated['due_date'],
            'priority' => $validated['priority'],
            'status'   => 'pending',
        ]);

        TaskLog::create([
            'task_id' => $task->id,
            'action'  => 'created',
            'data'    => json_encode([
                'title'    => $task->title,
                'priority' => $task->priority,
                'due_date' => $task->due_date,
            ]),
        ]);

        return response()->json([
            'message' => 'Task created successfully.',
            'data'    => $task,
        ], 201);
    }

    // PATCH /api/tasks/{id}/status
    public function updateTaskStatus(Request $request, int $id): JsonResponse 
    {
        $validated = $request->validate([
            'status' => 'required|in:pending,in_progress,done',
        ]);

        $task = Task::where('id', $id)
            ->where('user_id', $request->user()->id)
            ->first();

        if (!$task) {
            return response()->json([
                'message' => 'Task not found.',
            ], 404);
        }

        $currentStatus = $task->status;
        $newStatus = $validated['status'];

        // Rule: Cannot update to the same status
        if ($currentStatus === $newStatus) {
            return response()->json(['message' => 'Task is already in this status.'], 422);
        }

        // Rule: Strict Progression (No skipping, no reverting)
        $isValidTransition = (
            ($currentStatus === 'pending' && $newStatus === 'in_progress') ||
            ($currentStatus === 'in_progress' && $newStatus === 'done')
        );

        if (!$isValidTransition) {
            return response()->json([
                'message' => "Invalid status transition from {$currentStatus} to {$newStatus}."
            ], 422);
        }

        // Update and Log
        $task->status = $newStatus;
        $task->save();

        $actionMap = [
            'in_progress' => 'started',
            'done'        => 'completed',
        ];

        TaskLog::create([
            'task_id' => $task->id,
            'action'  => $actionMap[$validated['status']],
            'data'    => json_encode([
                'from' => $currentStatus,
                'to'   => $newStatus,
            ]),
        ]);

        return response()->json([
            'message' => 'Task status updated.',
            'data'    => $task,
        ], 200);
    }

    // DELETE /api/tasks/{id}
    public function deleteTask(Request $request, int $id): JsonResponse 
    {
        $task = Task::where('id', $id)
            ->where('user_id', $request->user()->id)
            ->first();

        if (!$task) {
            return response()->json([
                'message' => 'Task not found.',
            ], 404);
        }

        // Block deletion of incomplete tasks — log the attempt
        if ($task->status !== 'done') {
            TaskLog::create([
                'task_id' => $task->id,
                'action'  => 'delete_attempt',
                'data'    => json_encode([
                    'reason'  => 'Task is not completed.',
                    'status'  => $task->status,
                ]),
            ]);

            return response()->json([
                'message' => 'Forbidden: Task cannot be deleted until it is marked as done.',
            ], 403);
        }

        TaskLog::create([
            'task_id' => $task->id,
            'action'  => 'deleted',
            'data'    => json_encode([
                'title'    => $task->title,
                'priority' => $task->priority,
            ]),
        ]);

        $task->delete();

        return response()->json([
            'message' => 'Task deleted successfully.',
        ], 200);
    }
}
