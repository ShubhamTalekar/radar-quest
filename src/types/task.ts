import { z } from "zod";

// Task categories representing different life dimensions
export const TaskCategorySchema = z.enum([
  "Physical",
  "Intellect",
  "Discipline",
  "Mental",
  "Ambition",
  "Social"
]);

export type TaskCategory = z.infer<typeof TaskCategorySchema>;

// Priority levels for tasks
export type TaskPriority = "Low" | "Medium" | "High";

// Main task interface
export const TaskSchema = z.object({
  id: z.string(),
  title: z.string().min(1),
  description: z.string().optional(),
  category: TaskCategorySchema,
  priority: z.enum(["Low", "Medium", "High"]),
  points: z.number().min(0),
  completed: z.boolean(),
  completedAt: z.string().datetime().optional(),
  dailyRepeat: z.boolean(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  position: z.number()
});

export type Task = z.infer<typeof TaskSchema>;

// Progress tracking for the radar chart
export const CategoryProgressSchema = z.object({
  category: TaskCategorySchema,
  points: z.number().min(0),
  highestPoints: z.number().min(0)
});

export type CategoryProgress = z.infer<typeof CategoryProgressSchema>;

export const TasksSchema = z.array(TaskSchema);
export const CategoryProgressArraySchema = z.array(CategoryProgressSchema);
