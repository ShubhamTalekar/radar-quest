import express from "express";
import supabase from "../db/connect.js";
import { getLevel, addXp, getUserId } from "../db/level.js";

const router = express.Router();

const shouldResetTask = (task) => {
  console.log('Checking task:', {
    id: task.id,
    title: task.title,
    daily_repeat: task.daily_repeat,
    completed: task.completed,
    completed_at: task.completed_at
  });
  
  if (!task.daily_repeat || !task.completed) {
    return false;
  }
  
  // If task is completed but has no completed_at date, treat it as needing reset
  if (!task.completed_at) {
    console.log(`Task ${task.id} is completed but has no completed_at timestamp - will reset`);
    return true;
  }
  
  const completedDate = new Date(task.completed_at);
  const today = new Date();
  
  const shouldReset = completedDate.getDate() !== today.getDate() ||
         completedDate.getMonth() !== today.getMonth() ||
         completedDate.getFullYear() !== today.getFullYear();
  
  console.log('Reset decision:', {
    taskId: task.id,
    completedDate: completedDate.toISOString(),
    today: today.toISOString(),
    shouldReset
  });
  
  return shouldReset;
};

// Get all tasks
router.get("/", async (req, res) => {
  // First, fetch all tasks ordered by position
  const { data: tasks, error: fetchError } = await supabase
    .from("tasks")
    .select("*")
    .order('position', { ascending: true });

  if (fetchError) {
    console.error("Error fetching tasks:", fetchError);
    return res.status(500).json({ error: "Failed to fetch tasks" });
  }

  // Fix any tasks that are completed but have no completed_at timestamp
  const tasksToFix = tasks.filter(task => task.completed && !task.completed_at);
  if (tasksToFix.length > 0) {
    console.log(`Found ${tasksToFix.length} tasks that need completed_at timestamp fix`);
    const { error: fixError } = await supabase
      .from("tasks")
      .update({ completed_at: new Date().toISOString() })
      .in("id", tasksToFix.map(task => task.id));

    if (fixError) {
      console.error("Error fixing task timestamps:", fixError);
    }
  }

  // Check and reset daily tasks that were completed on a previous day
  const tasksToReset = tasks.filter(shouldResetTask);
  
  if (tasksToReset.length > 0) {
    console.log(`Resetting ${tasksToReset.length} daily tasks`);
    
    const { error: resetError } = await supabase
      .from("tasks")
      .update({ completed: false, completed_at: null })
      .in("id", tasksToReset.map(task => task.id));

    if (resetError) {
      console.error("Error resetting daily tasks:", resetError);
      return res.status(500).json({ error: "Failed to reset daily tasks" });
    }

    // Fetch the updated tasks
    const { data: updatedTasks, error: refetchError } = await supabase
      .from("tasks")
      .select("*")
      .order('position', { ascending: true });

    if (refetchError) {
      console.error("Error refetching tasks:", refetchError);
      return res.status(500).json({ error: "Failed to refetch tasks" });
    }

    return res.json(updatedTasks);
  }

  // If no tasks needed resetting, return the original tasks
  res.json(tasks);
});

// Add a task
router.post("/", async (req, res) => {
  const { dailyRepeat, ...rest } = req.body;
  const { data, error } = await supabase
    .from("tasks")
    .insert([{ ...rest, daily_repeat: dailyRepeat }])
    .select();

  if (error) {
    console.error("Error adding task:", error);
    return res.status(500).json({ error: "Failed to add task" });
  }

  res.status(201).json(data[0]);
});

// Get user level
router.get("/level", async (req, res) => {
  const userId = await getUserId();
  
  if (!userId) {
    return res.status(500).json({ error: "Unable to determine user" });
  }

  const level = await getLevel(userId);
  if (!level) {
    return res.status(404).json({ error: "User level not found" });
  }

  res.json(level);
});

// Update a task
router.put("/:id", async (req, res) => {
  const { id } = req.params;
  const { dailyRepeat, completed, ...rest } = req.body;

  const updatePayload = {
    ...rest,
  };

  if (dailyRepeat !== undefined) {
    updatePayload.daily_repeat = dailyRepeat;
  }

  // If 'completed' status is provided, handle points and timestamp
  if (completed !== undefined) {
    // First, get the current task to check its state
    const { data: currentTask, error: fetchError } = await supabase
      .from("tasks")
      .select("completed, points")
      .eq("id", id)
      .single();

    if (fetchError || !currentTask) {
      console.error("Error fetching current task:", fetchError);
      return res.status(404).json({ error: "Task not found" });
    }

    updatePayload.completed = completed;
    updatePayload.completed_at = completed ? new Date().toISOString() : null;

    // Only update points if the completion status is actually changing
    if (currentTask.completed !== completed) {
      if (completed) {
        // Task is being completed - increment points
        updatePayload.points = currentTask.points + 1;
        
        // Award XP for completion
        await addXp(null, 10);
      } else {
        // Task is being unchecked - decrement points (minimum 0)
        updatePayload.points = Math.max(0, currentTask.points - 1);
      }
    }
  }

  const { data, error } = await supabase
    .from("tasks")
    .update(updatePayload)
    .eq("id", id)
    .select();

  if (error) {
    console.error("Error updating task:", error);
    return res.status(500).json({ error: "Failed to update task" });
  }

  if (!data || data.length === 0) {
    return res.status(404).json({ error: "Task not found" });
  }

  res.json(data[0]);
});

// Delete a task
router.delete("/:id", async (req, res) => {
  const { id } = req.params;
  const { error } = await supabase
    .from("tasks")
    .delete()
    .eq("id", id);

  if (error) {
    console.error("Error deleting task:", error);
    return res.status(500).json({ error: "Failed to delete task" });
  }

  res.status(204).send();
});

// Test endpoint to simulate task completion from yesterday
router.post("/test-reset/:id", async (req, res) => {
  const { id } = req.params;
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);

  const { data, error } = await supabase
    .from("tasks")
    .update({ 
      completed: true, 
      completed_at: yesterday.toISOString() 
    })
    .eq("id", id)
    .select();

  if (error) {
    console.error("Error updating task for test:", error);
    return res.status(500).json({ error: "Failed to update task" });
  }

  res.json(data[0]);
});

// Reset all points
router.post("/reset-points", async (req, res) => {
  const { error } = await supabase
    .from("tasks")
    .update({ points: 0 })
    .gte("points", 0); // Match all tasks since points are always >= 0

  if (error) {
    console.error("Error resetting points:", error);
    return res.status(500).json({ error: "Failed to reset points" });
  }

  res.status(200).json({ message: "All points have been reset." });
});

// Reorder tasks
router.post("/reorder", async (req, res) => {
  const { tasks } = req.body;

  if (!tasks || !Array.isArray(tasks)) {
    return res.status(400).json({ error: "tasks array is required" });
  }

  try {
    // Update all tasks with their new positions
    const updatePromises = tasks.map((task) => 
      supabase
        .from("tasks")
        .update({ position: task.position })
        .eq("id", task.id)
    );

    await Promise.all(updatePromises);

    res.status(200).json({ message: "Tasks reordered successfully" });
  } catch (error) {
    console.error("Error reordering tasks:", error);
    res.status(500).json({ error: "Failed to reorder tasks" });
  }
});

export default router;
