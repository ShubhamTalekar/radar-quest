import supabase from "./connect.js";

const addPositionColumn = async () => {
  try {
    console.log("Checking if position column needs to be added...");

    // First, get all tasks to check if position exists
    const { data: tasks, error: fetchError } = await supabase
      .from("tasks")
      .select("id, created_at, position")
      .order("created_at", { ascending: true });

    if (fetchError) {
      console.error("Error fetching tasks:", fetchError);
      
      // If error mentions position doesn't exist, we need to add it via SQL
      if (fetchError.message.includes("position")) {
        console.log("Position column doesn't exist. Adding via RPC...");
        
        // Use Supabase RPC to run raw SQL
        const { error: rpcError } = await supabase.rpc('exec_sql', {
          sql: 'ALTER TABLE tasks ADD COLUMN IF NOT EXISTS position INT NOT NULL DEFAULT 0;'
        });
        
        if (rpcError) {
          console.error("RPC Error:", rpcError);
          console.log("\nPlease run this SQL directly in your Supabase SQL Editor:");
          console.log("ALTER TABLE tasks ADD COLUMN position INT NOT NULL DEFAULT 0;");
          console.log("\nThen update existing tasks with:");
          console.log(`
WITH ranked_tasks AS (
  SELECT id, ROW_NUMBER() OVER (ORDER BY created_at) - 1 AS new_position
  FROM tasks
)
UPDATE tasks
SET position = ranked_tasks.new_position
FROM ranked_tasks
WHERE tasks.id = ranked_tasks.id;
          `);
        }
        return;
      }
      return;
    }

    // Check if any task has null position
    const tasksWithoutPosition = tasks.filter(t => t.position === null || t.position === undefined);
    
    if (tasksWithoutPosition.length > 0) {
      console.log(`Found ${tasksWithoutPosition.length} tasks without positions. Updating...`);
      
      // Update tasks with sequential positions
      for (let i = 0; i < tasks.length; i++) {
        const { error: updateError } = await supabase
          .from("tasks")
          .update({ position: i })
          .eq("id", tasks[i].id);
        
        if (updateError) {
          console.error(`Error updating task ${tasks[i].id}:`, updateError);
        }
      }
      
      console.log("✅ All tasks updated with positions!");
    } else {
      console.log("✅ All tasks already have positions!");
    }

  } catch (error) {
    console.error("Error:", error);
  }
};

addPositionColumn();
