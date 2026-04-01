<?php

namespace App\Http\Controllers;

use App\Models\Task;
use App\Models\TaskReport;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\JsonResponse;

class ReportController extends Controller
{
    // GET /api/reports?date=yyyy-mm-dd
    public function getReportByDate(Request $request): JsonResponse 
    {
         $request->validate([
            'date' => 'required|date_format:Y-m-d',
        ]);

        $userId = $request->user()->id;
        $date   = $request->query('date');

        $existing = TaskReport::where('user_id', $userId)
            ->where('report_date', $date)
            ->first();

        if ($existing) {
            return response()->json([
                'data' => $existing,
            ], 200);
        }

        $tasks = Task::where('user_id', $userId)
            ->whereDate('created_at', $date)
            ->get();

        $total     = $tasks->count();
        $completed = $tasks->where('status', 'done')->count();
        $rate = $total > 0 ? round($completed / $total, 2) : 0;

        $summary = [];
        foreach (['high', 'medium', 'low'] as $priority) {
            foreach (['pending', 'in_progress', 'done'] as $status) {
                $summary[$priority][$status] = $tasks
                    ->where('priority', $priority)
                    ->where('status', $status)
                    ->count();
            }
        }

        $report = TaskReport::create([
            'user_id'          => $userId,
            'report_date'      => $date,
            'tasks_completed'  => $completed,
            'completion_rate'  => $rate,
            'summary'          => $summary,
        ]);

        return response()->json([
            'data' => $report,
        ], 201);
    }
}
