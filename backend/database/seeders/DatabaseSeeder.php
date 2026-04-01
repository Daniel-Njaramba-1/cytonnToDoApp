<?php

namespace Database\Seeders;

use App\Models\User;
use Carbon\Carbon;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // User::factory(10)->create();

        // password: $2y$12$DRB6vewCBifvLMRhsGEMDO2Ftdpq.FAOIjpX6uJda6vGhwDLASyOK
        // password bcrypt: $2y$12$yfFp5JVE8ltFgZ3nOu0ZvuMPi1VykiZOQ4Ur9X3KIRvCmp1v/MiGi
        // John Doe | johndoe@gmail.com | NULL              | $2y$12$DRB6vewCBifvLMRhsGEMDO2Ftdpq.FAOIjpX6uJda6vGhwDLASyOK
        $user = User::factory()->create([
            'name' => 'John Doe',
            'email' => 'johndoe@gmail.com',
            'password' => bcrypt('password'),
        ]);

        $priorities = ['low', 'medium', 'high'];
        $statuses = ['pending', 'in_progress', 'done'];
        $actions = ['created', 'started', 'completed'];

        for ($i = 0; $i <= 10; $i++) {
            $currentDate = Carbon::today()->subDays($i);
            
            $summaryData = [
                'high'   => ['pending' => 0, 'in_progress' => 0, 'done' => 0],
                'medium' => ['pending' => 0, 'in_progress' => 0, 'done' => 0],
                'low'    => ['pending' => 0, 'in_progress' => 0, 'done' => 0],
            ];

            $tasksCreatedCount = rand(5, 10); 
            $completedCount = 0;

            for ($j = 1; $j <= $tasksCreatedCount; $j++) {
                $priority = array_rand($summaryData); 
                $status = ['pending', 'in_progress', 'done'][rand(0, 2)];

                $summaryData[$priority][$status]++;

                if ($status === 'done') {
                    $completedCount++;
                }

                // Insert Task
                $taskId = DB::table('tasks')->insertGetId([
                    'user_id'    => $user->id,
                    'title'      => "Task $j - " . $currentDate->format('M d'),
                    'due_date'   => $currentDate->format('Y-m-d'),
                    'priority'   => $priority,
                    'status'     => $status,
                    'created_at' => $currentDate,
                    'updated_at' => $currentDate,
                ]);

                DB::table('task_logs')->insert([
                    'task_id'    => $taskId,
                    'action'     => $status === 'done' ? 'completed' : 'created',
                    'created_at' => $currentDate,
                ]);
            }

            DB::table('task_reports')->insert([
                'user_id'         => $user->id,
                'report_date'     => $currentDate->format('Y-m-d'),
                'tasks_completed' => $completedCount,
                'completion_rate' => ($tasksCreatedCount > 0) ? ($completedCount / $tasksCreatedCount) : 0,
                'summary'         => json_encode($summaryData),
                'created_at'      => now(),
                'updated_at'      => now(),
            ]);
        }
    }
}
