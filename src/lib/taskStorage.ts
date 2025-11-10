import { Task } from "@/types/task";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000/api";

// Fetch all tasks
export const getTasks = async (): Promise<Task[]> => {
  const response = await fetch(`${API_URL}/tasks`);
  if (!response.ok) {
    throw new Error("Failed to fetch tasks");
  }
  const tasksFromApi = await response.json();
  // Manually map snake_case to camelCase and handle nulls
  const tasks: Task[] = tasksFromApi.map((task: any) => ({
    ...task,
    dailyRepeat: task.daily_repeat ?? false, // Default null/undefined to false
    completedAt: task.completed_at,
    createdAt: task.created_at,
    updatedAt: task.updated_at,
  }));
  
  // Sort by position to ensure correct order
  return tasks.sort((a: Task, b: Task) => (a.position ?? 0) - (b.position ?? 0));
};

// Add a new task
export const addTask = async (newTask: Omit<Task, "id" | "createdAt" | "updatedAt" | "completedAt">): Promise<Task> => {
  const response = await fetch(`${API_URL}/tasks`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(newTask),
  });
  if (!response.ok) {
    throw new Error("Failed to add task");
  }
  return response.json();
};

// Update a task's completion status
export const updateTaskCompletion = async ({ taskId, completed }: { taskId: string; completed: boolean }): Promise<Task> => {
  const response = await fetch(`${API_URL}/tasks/${taskId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ completed }),
  });
  if (!response.ok) {
    throw new Error("Failed to update task");
  }
  return response.json();
};

// Update a task
export const updateTask = async (task: Task): Promise<Task> => {
  const response = await fetch(`${API_URL}/tasks/${task.id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(task),
  });
  if (!response.ok) {
    throw new Error("Failed to update task");
  }
  return response.json();
};

// Delete a task
export const deleteTask = async (taskId: string): Promise<void> => {
  const response = await fetch(`${API_URL}/tasks/${taskId}`, {
    method: "DELETE",
  });
  if (!response.ok) {
    throw new Error("Failed to delete task");
  }
};

// Reorder tasks
export const reorderTasks = async (tasks: { id: string; position: number }[]): Promise<void> => {
  const response = await fetch(`${API_URL}/tasks/reorder`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ tasks }),
  });
  if (!response.ok) {
    throw new Error("Failed to reorder tasks");
  }
};

// Reset all points
export const resetAllPoints = async (): Promise<void> => {
  const response = await fetch(`${API_URL}/tasks/reset-points`, {
    method: "POST",
  });
  if (!response.ok) {
    throw new Error("Failed to reset points");
  }
};

// Get user level
export const getLevel = async (): Promise<{ level: number; xp: number }> => {
  const response = await fetch(`${API_URL}/tasks/level`);
  if (!response.ok) {
    throw new Error("Failed to fetch user level");
  }
  return response.json();
};
