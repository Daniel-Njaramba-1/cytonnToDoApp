<script lang="ts">
    import { onMount } from "svelte";
    import * as Card from "$lib/components/ui/card/index";
    import * as Select from "$lib/components/ui/select/index";
    import * as Dialog from "$lib/components/ui/dialog/index";
    import { Badge } from "$lib/components/ui/badge/index";
    import { Button } from "$lib/components/ui/button/index";
    import { Input } from "$lib/components/ui/input/index";
    import { Label } from "$lib/components/ui/label/index";
    import { Calendar } from "$lib/components/ui/calendar/index";
    import { getLocalTimeZone, today, parseDate, type DateValue } from "@internationalized/date";
    import {
        taskHelpers,
        filteredTasks,
        taskStats,
        reportSummary,
        type Task,
    } from "$lib/stores/task";

    let title = $state("");
    let priority = $state<"low" | "medium" | "high">("medium");
    let dueDate = $state(today(getLocalTimeZone()));

    let showAddDialog = $state(false);
    let showStatusDialog = $state(false);
    let showReportDialog = $state(false);

    let selectedTaskToUpdate = $state<Task | null>(null);
    let newStatus = $state<Task["status"]>("pending");

    let selectedCalendarDate = $state<DateValue>(today(getLocalTimeZone()));
    let reportDate = $state("");

    const priorities = [
        { value: "low", label: "Low" },
        { value: "medium", label: "Medium" },
        { value: "high", label: "High" },
    ];

    const priorityOrder = ["low", "high", "medium"] as const;

    const statusStyles: Record<Task["status"], string> = {
        pending: "bg-yellow-100 text-yellow-700",
        in_progress: "bg-blue-100 text-blue-700",
        done: "bg-green-100 text-green-700",
    };

    const groupedTasks = $derived(
        priorityOrder.map((priorityKey) => ({
            priority: priorityKey,
            tasks: $filteredTasks.filter((t) => t.priority === priorityKey),
        }))
    );

    const currentReport = $derived(reportDate !== "" ? $reportSummary : null);

    const resetAddForm = () => {
        title = "";
        priority = "medium";
        dueDate = today(getLocalTimeZone());
    };

    const handleCreateTask = async () => {
        if (!title.trim()) return;
        const createdTask = await taskHelpers.createTask(title.trim(), dueDate.toString(), priority);
        if (createdTask) {
            showAddDialog = false;
            resetAddForm();
        }
    };

    const handleUpdateStatus = async () => {
        if (!selectedTaskToUpdate) return;
        await taskHelpers.updateTaskStatus(selectedTaskToUpdate.id, newStatus);
        showStatusDialog = false;
        selectedTaskToUpdate = null;
    };

    const handleCalendarSelect = async (date: DateValue | undefined) => {
        if (!date) return;
        selectedCalendarDate = date;
        reportDate = date.toString();
        await taskHelpers.fetchReport(reportDate);
        showReportDialog = true;
    };

    const openStatusDialog = (task: Task) => {
        selectedTaskToUpdate = task;
        const allowed = taskHelpers.getValidNextStatuses(task.status);
        newStatus = allowed.length > 0 ? allowed[0] : task.status;
        showStatusDialog = true;
    };

    onMount(() => taskHelpers.fetchTasks());
</script>

<main class="space-y-6 p-6">
    <section class="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
            <h1 class="text-2xl font-bold">ToDo Dashboard</h1>
            <p class="text-sm text-muted-foreground">Organized tasks by priority and status</p>
        </div>

        <Button variant="secondary" onclick={() => (showAddDialog = true)}>
            Add Task
        </Button>
    </section>

    <section class="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <div class="space-y-4">
            {#each groupedTasks as group}
                <Card.Root class="border p-0">
                    <Card.Header class="bg-muted px-4 py-2">
                        <Card.Title class="text-base font-semibold capitalize">{group.priority} priority</Card.Title>
                    </Card.Header>
                    <Card.Content class="space-y-3">
                        {#if group.tasks.length === 0}
                            <p class="p-3 text-sm text-muted-foreground">No tasks</p>
                        {:else}
                            {#each group.tasks as task}
                                <div class="flex flex-col gap-2 rounded-lg border p-3 hover:shadow-sm">
                                    <div class="flex items-center justify-between gap-2">
                                        <h3 class="font-semibold">{task.title}</h3>
                                        <Badge class={`${statusStyles[task.status]} px-2 py-1`}>
                                            {task.status.replace("_", " ")}
                                        </Badge>
                                    </div>
                                    <p class="text-sm text-muted-foreground">Due: {taskHelpers.formatDate(task.due_date)}</p>
                                    <div class="flex gap-2">
                                        <Button size="sm" variant="outline" onclick={() => openStatusDialog(task)}>
                                            Change status
                                        </Button>
                                    </div>
                                </div>
                            {/each}
                        {/if}
                    </Card.Content>
                </Card.Root>
            {/each}
        </div>

        <div class="space-y-4">
            <Card.Root>
                <Card.Header>
                    <Card.Title class="text-lg font-semibold">Calendar</Card.Title>
                </Card.Header>
                <Card.Content>
                    <Calendar
                        type="single"
                        bind:value={selectedCalendarDate}
                        onValueChange={handleCalendarSelect}
                        class="w-full"
                    />
                    <p class="mt-3 text-sm text-muted-foreground">
                        Click a day to load the task summary dialog.
                    </p>
                </Card.Content>
            </Card.Root>

            <Card.Root>
                <Card.Header>
                    <Card.Title class="text-lg font-semibold">Stats</Card.Title>
                </Card.Header>
                <Card.Content>
                    <div class="grid grid-cols-2 gap-2 text-sm">
                        <div class="rounded-md bg-muted p-2">
                            <p>Total</p>
                            <p class="text-lg font-bold">{$taskStats.total}</p>
                        </div>
                        <div class="rounded-md bg-muted p-2">
                            <p>Done</p>
                            <p class="text-lg font-bold">{$taskStats.done}</p>
                        </div>
                        <div class="rounded-md bg-muted p-2">
                            <p>In Progress</p>
                            <p class="text-lg font-bold">{$taskStats.inProgress}</p>
                        </div>
                        <div class="rounded-md bg-muted p-2">
                            <p>Pending</p>
                            <p class="text-lg font-bold">{$taskStats.pending}</p>
                        </div>
                    </div>
                </Card.Content>
            </Card.Root>
        </div>
    </section>

    <Dialog.Root bind:open={showAddDialog}>
        <Dialog.Content>
            <Dialog.Header>
                <Dialog.Title>Add New Task</Dialog.Title>
                <Dialog.Description>Create a new task and set priority/due date.</Dialog.Description>
            </Dialog.Header>
            <div class="space-y-3">
                <div>
                    <Label for="taskTitle">Title</Label>
                    <Input
                        id="taskTitle"
                        type="text"
                        class="mt-1 w-full"
                        bind:value={title}
                    />
                </div>
                <div>
                    <Label for="taskPriority">Priority</Label>
                    <Select.Root type="single"bind:value={priority}>
                        <Select.Trigger class="mt-1 w-full flex justify-between items-center border border-slate-600 bg-slate-700 px-3 py-2 rounded-md">
                            {priorities.find(p => p.value === priority)?.label ?? "Select Priority"}
                        </Select.Trigger>
                        <Select.Content class="bg-slate-800 border-slate-700 text-white">
                            {#each priorities as item}
                                <Select.Item value={item.value} class="hover:bg-slate-700 cursor-pointer p-2">{item.label}</Select.Item>
                            {/each}
                        </Select.Content>
                    </Select.Root>
                </div>
                <div>
                    <Label for="taskDueDate">Due Date</Label>
                    <Input
                        id="taskDueDate"
                        type="date"
                        class="mt-1 w-full"
                        value={dueDate.toString()}
                        onchange={(e) => {
                            const val = (e.target as HTMLInputElement).value;
                            if (val) {
                                dueDate = parseDate(val);
                            }
                        }}
                    />
                </div>
            </div>
            <Dialog.Footer>
                <Dialog.Close>
                    <Button variant="outline">Cancel</Button>
                </Dialog.Close>
                <Button onclick={handleCreateTask}>Create</Button>
            </Dialog.Footer>
        </Dialog.Content>
    </Dialog.Root>

    <Dialog.Root bind:open={showStatusDialog}>
        <Dialog.Content>
            <Dialog.Header>
                <Dialog.Title>Change Task Status</Dialog.Title>
            </Dialog.Header>

            {#if selectedTaskToUpdate}
                <p class="text-sm text-muted-foreground">{selectedTaskToUpdate.title}</p>

                {#if taskHelpers.getValidNextStatuses(selectedTaskToUpdate.status).length === 0}
                    <p class="mt-2">This task is already done.</p>
                {:else}
                    <div class="space-y-2 pt-2">
                        {#each taskHelpers.getValidNextStatuses(selectedTaskToUpdate.status) as statusOption}
                            <label class="flex items-center gap-2">
                                <input
                                    type="radio"
                                    name="status"
                                    value={statusOption}
                                    bind:group={newStatus}
                                />
                                <span>{statusOption.replace("_", " ")}</span>
                            </label>
                        {/each}
                    </div>
                {/if}
            {/if}

            <Dialog.Footer>
                <Dialog.Close>
                    <Button variant="outline">Cancel</Button>
                </Dialog.Close>
                <Button onclick={handleUpdateStatus} disabled={!selectedTaskToUpdate}>
                    Update
                </Button>
            </Dialog.Footer>
        </Dialog.Content>
    </Dialog.Root>

    <Dialog.Root bind:open={showReportDialog}>
        <Dialog.Content>
            <Dialog.Header>
                <Dialog.Title>Daily Task Summary</Dialog.Title>
                <Dialog.Description>{reportDate}</Dialog.Description>
            </Dialog.Header>

            {#if $reportSummary}
                <div class="space-y-2">
                    <p>Completed: {$reportSummary.completed}</p>
                    <p>Rate: {$reportSummary.rate}%</p>
                    <div class="mt-2 space-y-1">
                        {#each Object.entries($reportSummary.summary) as [priority, bucket]}
                            <div>
                                <p class="font-semibold">{priority}</p>
                                <p class="text-sm text-muted-foreground">Pending: {bucket.pending} • In progress: {bucket.in_progress} • Done: {bucket.done}</p>
                            </div>
                        {/each}
                    </div>
                </div>
            {:else}
                <p>No report available for this day yet.</p>
            {/if}

            <Dialog.Footer>
                <Dialog.Close>
                    <Button>Close</Button>
                </Dialog.Close>
            </Dialog.Footer>
        </Dialog.Content>
    </Dialog.Root>
</main>

