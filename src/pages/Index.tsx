import { useState, useMemo, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Task, TaskCategory } from "@/types/task";
import { getTasks, addTask, updateTask, updateTaskCompletion, deleteTask, reorderTasks, resetAllPoints, getLevel } from "@/lib/taskStorage";
import { ProgressRadarChart } from "@/components/ProgressRadarChart";
import { TaskList } from "@/components/TaskList";
import { AddTaskDialog } from "@/components/AddTaskDialog";
import { TaskFilters } from "@/components/TaskFilters";
import { useToast } from "@/hooks/use-toast";
import { Trophy, TrendingUp, Plus, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

const Index = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [selectedCategory, setSelectedCategory] = useState<TaskCategory | "All">("All");
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [highestPoints, setHighestPoints] = useState<Record<TaskCategory, number>>({
    Physical: 0,
    Intellect: 0,
    Discipline: 0,
    Mental: 0,
    Ambition: 0,
    Social: 0,
  });

  // --- Queries ---
  const { data: tasks = [], isLoading, error } = useQuery<Task[]>({ 
    queryKey: ["tasks"], 
    queryFn: getTasks 
  });

  const { data: levelData } = useQuery<{ level: number; xp: number }>({
    queryKey: ["level"],
    queryFn: getLevel,
    retry: 1,
    initialData: { level: 1, xp: 0 },
  });

  // --- Mutations ---
  const addTaskMutation = useMutation({
    mutationFn: addTask,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
      toast({ title: "Task created!", description: "Your new task has been added." });
    },
  });

  const updateTaskMutation = useMutation({
    mutationFn: updateTask,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
      toast({ title: "Task updated!", description: "Your changes have been saved." });
    },
  });

  const toggleTaskMutation = useMutation({
    mutationFn: updateTaskCompletion,
    onSuccess: (data) => {
      // Avoid showing toast for automatic daily resets
      if (data.completed) {
        queryClient.invalidateQueries({ queryKey: ["tasks"] });
        queryClient.invalidateQueries({ queryKey: ["level"] });
        toast({ title: "🎉 Task completed!", description: `+1 point to ${data.category}` });
      } else {
        // For resets, just invalidate without a toast
        queryClient.invalidateQueries({ queryKey: ["tasks"] });
        queryClient.invalidateQueries({ queryKey: ["level"] });
      }
    },
  });

  const deleteTaskMutation = useMutation({
    mutationFn: deleteTask,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
      toast({ title: "Task deleted", description: "Task removed from your list." });
    },
  });

  const reorderTasksMutation = useMutation({
    mutationFn: (tasks: { id: string; position: number }[]) => reorderTasks(tasks),
    onMutate: async (reorderedTasks) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: ["tasks"] });

      // Snapshot the previous value
      const previousTasks = queryClient.getQueryData<Task[]>(["tasks"]);

      // Optimistically update to the new value
      if (previousTasks) {
        const taskMap = new Map(reorderedTasks.map(t => [t.id, t.position]));
        const updatedTasks = previousTasks.map(task => {
          const newPosition = taskMap.get(task.id);
          return newPosition !== undefined ? { ...task, position: newPosition } : task;
        }).sort((a, b) => a.position - b.position);
        
        queryClient.setQueryData(["tasks"], updatedTasks);
      }

      return { previousTasks };
    },
    onError: (err, variables, context) => {
      // If the mutation fails, use the context returned from onMutate to roll back
      if (context?.previousTasks) {
        queryClient.setQueryData(["tasks"], context.previousTasks);
      }
      toast({ title: "Error", description: "Failed to reorder tasks", variant: "destructive" });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
    },
  });

  const resetPointsMutation = useMutation({
    mutationFn: resetAllPoints,
    onSuccess: () => {
      setHighestPoints({
        Physical: 0,
        Intellect: 0,
        Discipline: 0,
        Mental: 0,
        Ambition: 0,
        Social: 0,
      });
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
      toast({ title: "Points reset!", description: "All points have been reset to zero." });
    },
  });

  // --- Daily Task Reset Logic ---
  // Note: Daily task reset is handled server-side in the GET /api/tasks endpoint
  // No client-side reset logic needed to avoid duplicate processing

  useEffect(() => {
    if (tasks && tasks.length > 0) {
      const newHighestPoints = { ...highestPoints };
      tasks.forEach((task) => {
        if (task.points > (newHighestPoints[task.category] || 0)) {
          newHighestPoints[task.category] = task.points;
        }
      });
      setHighestPoints(newHighestPoints);
    }
  }, [tasks]);

  // --- Event Handlers ---
  const handleAddTask = (newTask: Omit<Task, "id" | "createdAt" | "updatedAt" | "completedAt" | "points" | "position">) => {
    addTaskMutation.mutate({ ...newTask, points: 0, completed: false, position: tasks.length });
  };

  const handleUpdateTask = (updatedTask: Task) => {
    updateTaskMutation.mutate(updatedTask);
  };

  const handleToggleTask = (taskId: string) => {
    const task = tasks.find(t => t.id === taskId);
    if (task) {
      toggleTaskMutation.mutate({ taskId, completed: !task.completed });
    }
  };

  const handleDeleteTask = (taskId: string) => {
    deleteTaskMutation.mutate(taskId);
  };

  const handleEditTask = (taskId: string) => {
    const taskToEdit = tasks.find(t => t.id === taskId);
    if (taskToEdit) {
      setEditingTask(taskToEdit);
    }
  };

  const handleReorderTasks = (reorderedTasks: Task[]) => {
    // Create array of tasks with their new positions
    const tasksToUpdate = reorderedTasks.map((task, index) => ({
      id: task.id,
      position: index,
    }));
    
    reorderTasksMutation.mutate(tasksToUpdate);
  };

  const handleCloseDialog = () => {
    setEditingTask(null);
    setIsAddDialogOpen(false);
  };

  // --- Derived State ---
  const filteredTasks = useMemo(() =>
    selectedCategory === "All"
      ? tasks
      : tasks.filter(t => t.category === selectedCategory),
    [tasks, selectedCategory]
  );

  const activeTasks = useMemo(() => filteredTasks.filter(t => !t.completed), [filteredTasks]);
  const completedTasks = useMemo(() => filteredTasks.filter(t => t.completed), [filteredTasks]);

  const progress = useMemo(() => {
    const pointsMap = tasks.reduce((acc, task) => {
      acc[task.category] = (acc[task.category] || 0) + task.points;
      return acc;
    }, {} as Record<TaskCategory, number>);

    const categories: TaskCategory[] = ["Physical", "Intellect", "Discipline", "Mental", "Ambition", "Social"];

    return categories.map((category) => ({
      category,
      points: pointsMap[category] || 0,
      highestPoints: highestPoints[category] || 0,
    }));
  }, [tasks, highestPoints]);

  const totalPoints = useMemo(() => progress.reduce((sum, p) => sum + p.points, 0), [progress]);

  if (isLoading) return <div>Loading...</div>;
  if (error) return <div>Error loading tasks.</div>;

  return (
    <div className="min-h-screen bg-background p-4 sm:p-6 lg:p-8">
      <div className="space-y-8">
        <header className="text-center space-y-2">
          <h1 className="text-4xl sm:text-5xl font-bold bg-gradient-primary bg-clip-text text-transparent">
            Life Stats Tracker
          </h1>
          <p className="text-muted-foreground text-lg">
            Level up your life, one task at a time
          </p>
        </header>

        <div className="space-y-4">
          <h2 className="text-2xl font-bold text-foreground">Your Tasks</h2>
          
          <div className="flex flex-col gap-3">
            <div className="flex flex-col sm:flex-row gap-2 w-full">
              <Button onClick={() => setIsAddDialogOpen(true)} className="bg-gradient-primary shadow-glow flex-1">
                <Plus className="mr-2 h-4 w-4" />
                Add Task
              </Button>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive" className="flex-1">
                    Reset All Points
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This action will reset all of your points to zero. This cannot be undone.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={() => resetPointsMutation.mutate()}>
                      Continue
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
            <TaskFilters
              selectedCategory={selectedCategory}
              onCategoryChange={setSelectedCategory}
            />
          </div>

          {activeTasks.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-lg font-semibold text-foreground">
                Active ({activeTasks.length})
              </h3>
              <TaskList
                tasks={activeTasks}
                onToggle={handleToggleTask}
                onDelete={handleDeleteTask}
                onEdit={handleEditTask}
                onReorder={handleReorderTasks}
              />
            </div>
          )}

          {completedTasks.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-lg font-semibold text-foreground">
                Completed ({completedTasks.length})
              </h3>
              <TaskList
                tasks={completedTasks}
                onToggle={handleToggleTask}
                onDelete={handleDeleteTask}
                onEdit={handleEditTask}
                onReorder={handleReorderTasks}
              />
            </div>
          )}

          {filteredTasks.length === 0 && (
            <div className="text-center py-12">
              <p className="text-muted-foreground text-lg">
                No tasks yet. Start by adding your first task!
              </p>
            </div>
          )}
        </div>

        <ProgressRadarChart progress={progress} />
      </div>

      <AddTaskDialog
        isOpen={isAddDialogOpen || !!editingTask}
        onClose={handleCloseDialog}
        onAddTask={handleAddTask}
        onUpdateTask={handleUpdateTask}
        taskToEdit={editingTask}
      />
    </div>
  );
};

export default Index;
