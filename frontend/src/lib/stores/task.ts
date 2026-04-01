import { writable, derived } from "svelte/store";
import { authHelpers } from "./auth";

export interface Task {
    id: number;
    user_id: number;
    title: string;
    status: "pending" | "in_progress" | "done";
    priority: "low" | "medium" | "high";
    due_date: string;
    created_at: string;
    updated_at: string;
}

export interface TaskFilter {
    status?: "pending" | "in_progress" | "done";
    priority?: "low" | "medium" | "high";
}

export interface TaskReport {
    id: number;
    user_id: number;
    report_date: string;
    tasks_completed: number;
    completion_rate: number;
    summary: Record<
        "high" | "medium" | "low",
        Record<"pending" | "in_progress" | "done", number>
    >;
    created_at: string;
    updated_at: string;
}

export interface TaskStoreState {
    tasks: Task[];
    isLoading: boolean;
    error: string | null;
    selectedTask: Task | null;
    filters: TaskFilter;
    report: TaskReport | null; 
}

const initialState: TaskStoreState = {
    tasks: [],
    isLoading: false,
    error: null,
    selectedTask: null,
    filters: {},
    report: null, 
};

export const taskStore = writable<TaskStoreState>(initialState);

export const reportSummary = derived(taskStore, ($taskStore) => {
    const report = $taskStore.report;

    if (!report) return null;

    return {
        completed: report.tasks_completed,
        rate: report.completion_rate,
        summary: report.summary,
    };
});

// Derived store for filtered and sorted tasks
export const filteredTasks = derived(taskStore, ($taskStore) => {
    let filtered = $taskStore.tasks;

    if ($taskStore.filters.status) {
        filtered = filtered.filter((t) => t.status === $taskStore.filters.status);
    }

    if ($taskStore.filters.priority) {
        filtered = filtered.filter((t) => t.priority === $taskStore.filters.priority);
    }

    // Sort by priority (high → medium → low), then by due_date
    const priorityOrder = { high: 1, medium: 2, low: 3 };
    return filtered.sort((a, b) => {
        const priorityDiff =
            priorityOrder[a.priority] - priorityOrder[b.priority];
        if (priorityDiff !== 0) return priorityDiff;
        return new Date(a.due_date).getTime() - new Date(b.due_date).getTime();
    });
});

// Derived store for task statistics
export const taskStats = derived(taskStore, ($taskStore) => {
    const tasks = $taskStore.tasks;
    return {
        total: tasks.length,
        pending: tasks.filter((t) => t.status === "pending").length,
        inProgress: tasks.filter((t) => t.status === "in_progress").length,
        done: tasks.filter((t) => t.status === "done").length,
        highPriority: tasks.filter((t) => t.priority === "high").length,
        completionRate:
            tasks.length > 0
                ? Math.round(
                      (tasks.filter((t) => t.status === "done").length /
                          tasks.length) *
                          100
                  )
                : 0,
    };
});

export const taskHelpers = {
    // Fetch all tasks with optional filters
    fetchTasks: async (filters?: TaskFilter): Promise<void> => {
        taskStore.update((state) => ({ ...state, isLoading: true, error: null }));

        try {
            const params = new URLSearchParams();
            if (filters?.status) params.append("status", filters.status);
            if (filters?.priority) params.append("priority", filters.priority);

            const response = await authHelpers.fetchWithAuth(
                `/api/tasks${params.toString() ? "?" + params.toString() : ""}`
            );

            if (!response.ok) {
                throw new Error(`Failed to fetch tasks: ${response.statusText}`);
            }

            const result = await response.json();
            const tasks = Array.isArray(result.data) ? result.data : [];

            taskStore.update((state) => ({
                ...state,
                tasks,
                isLoading: false,
            }));
        } catch (error) {
            const errorMessage =
                error instanceof Error ? error.message : "Unknown error occurred";
            taskStore.update((state) => ({
                ...state,
                isLoading: false,
                error: errorMessage,
            }));
        }
    },

    // Fetch single task by ID
    fetchTaskById: async (id: number): Promise<Task | null> => {
        try {
            const response = await authHelpers.fetchWithAuth(`/api/tasks/${id}`);

            if (!response.ok) {
                if (response.status === 404) {
                    return null;
                }
                throw new Error(`Failed to fetch task: ${response.statusText}`);
            }

            const result = await response.json();
            return result.data || null;
        } catch (error) {
            console.error("Error fetching task:", error);
            return null;
        }
    },

    // Create new task
    createTask: async (
        title: string,
        dueDate: string,
        priority: "low" | "medium" | "high"
    ): Promise<Task | null> => {
        taskStore.update((state) => ({ ...state, isLoading: true, error: null }));

        try {
            const response = await authHelpers.fetchWithAuth("/api/tasks", {
                method: "POST",
                body: JSON.stringify({
                    title,
                    due_date: dueDate,
                    priority,
                }),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(
                    errorData.message || "Failed to create task"
                );
            }

            const result = await response.json();
            const newTask = result.data;

            taskStore.update((state) => ({
                ...state,
                tasks: [...state.tasks, newTask],
                isLoading: false,
            }));

            return newTask;
        } catch (error) {
            const errorMessage =
                error instanceof Error ? error.message : "Unknown error occurred";
            taskStore.update((state) => ({
                ...state,
                isLoading: false,
                error: errorMessage,
            }));
            return null;
        }
    },

    // Update task status (with validation)
    updateTaskStatus: async (
        id: number,
        newStatus: "pending" | "in_progress" | "done"
    ): Promise<Task | null> => {
        taskStore.update((state) => ({ ...state, isLoading: true, error: null }));

        try {
            const response = await authHelpers.fetchWithAuth(
                `/api/tasks/${id}/status`,
                {
                    method: "PATCH",
                    body: JSON.stringify({ status: newStatus }),
                }
            );

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(
                    errorData.message || "Failed to update task status"
                );
            }

            const result = await response.json();
            const updatedTask = result.data;

            taskStore.update((state) => ({
                ...state,
                tasks: state.tasks.map((t) =>
                    t.id === id ? updatedTask : t
                ),
                selectedTask:
                    state.selectedTask?.id === id ? updatedTask : state.selectedTask,
                isLoading: false,
            }));

            return updatedTask;
        } catch (error) {
            const errorMessage =
                error instanceof Error ? error.message : "Unknown error occurred";
            taskStore.update((state) => ({
                ...state,
                isLoading: false,
                error: errorMessage,
            }));
            return null;
        }
    },

    // Delete task (only if status is 'done')
    deleteTask: async (id: number): Promise<boolean> => {
        taskStore.update((state) => ({ ...state, isLoading: true, error: null }));

        try {
            const response = await authHelpers.fetchWithAuth(`/api/tasks/${id}`, {
                method: "DELETE",
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(
                    errorData.message || "Failed to delete task"
                );
            }

            taskStore.update((state) => ({
                ...state,
                tasks: state.tasks.filter((t) => t.id !== id),
                selectedTask:
                    state.selectedTask?.id === id ? null : state.selectedTask,
                isLoading: false,
            }));

            return true;
        } catch (error) {
            const errorMessage =
                error instanceof Error ? error.message : "Unknown error occurred";
            taskStore.update((state) => ({
                ...state,
                isLoading: false,
                error: errorMessage,
            }));
            return false;
        }
    },

    // Fetch daily report
    fetchReport: async (date: string): Promise<TaskReport | null> => {
        taskStore.update((state) => ({
            ...state,
            isLoading: true,
            error: null,
        }));

        try {
            const response = await authHelpers.fetchWithAuth(
                `/api/reports?date=${date}`
            );

            if (!response.ok) {
                throw new Error("Failed to fetch report");
            }

            const result = await response.json();
            const report = result.data;

            taskStore.update((state) => ({
                ...state,
                report,
                isLoading: false,
            }));

            return report;
        } catch (error) {
            const errorMessage =
                error instanceof Error
                    ? error.message
                    : "Failed to fetch report";

            taskStore.update((state) => ({
                ...state,
                isLoading: false,
                error: errorMessage,
            }));

            return null;
        }
    },

    // Set active filters
    setFilters: (filters: TaskFilter): void => {
        taskStore.update((state) => ({
            ...state,
            filters,
        }));
    },

    // Clear all filters
    clearFilters: (): void => {
        taskStore.update((state) => ({
            ...state,
            filters: {},
        }));
    },

    // Select task for detail view
    selectTask: (task: Task | null): void => {
        taskStore.update((state) => ({
            ...state,
            selectedTask: task,
        }));
    },

    // Get task status progression (helper for UI validation)
    getValidNextStatuses: (
        currentStatus: "pending" | "in_progress" | "done"
    ): ("pending" | "in_progress" | "done")[] => {
        const progressionMap: Record<
            "pending" | "in_progress" | "done",
            ("pending" | "in_progress" | "done")[]
        > = {
            pending: ["in_progress"],
            in_progress: ["done"],
            done: [],
        };

        return progressionMap[currentStatus];
    },

    // Format date for display
    formatDate: (dateString: string): string => {
        const date = new Date(dateString);
        return date.toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric",
        });
    },

    // Check if task is overdue
    isOverdue: (dueDate: string, status: string): boolean => {
        if (status === "done") return false;
        return new Date(dueDate) < new Date();
    },
};