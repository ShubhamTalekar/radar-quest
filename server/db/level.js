import supabase from "./connect.js";

// Helper function to get a user ID (either from auth or default)
const getUserId = async () => {
  const { data: user, error: userError } = await supabase.auth.getUser();
  
  if (!userError && user?.user?.id) {
    return user.user.id;
  }
  
  // Fallback: get the first user from the users table
  const { data: users, error: usersError } = await supabase
    .from("users")
    .select("id")
    .limit(1)
    .single();
  
  if (!usersError && users?.id) {
    return users.id;
  }
  
  console.error("No user found:", usersError);
  return null;
};

const getLevel = async (userId = null) => {
  // If no userId provided, try to get one
  if (!userId) {
    userId = await getUserId();
  }
  
  if (!userId) {
    console.error("Cannot get level without a user ID");
    return null;
  }

  const { data, error } = await supabase
    .from("user_levels")
    .select("level, xp")
    .eq("user_id", userId)
    .single();

  if (error) {
    console.error("Error getting user level:", error);
    
    // Try to create initial level entry if it doesn't exist
    const { data: newLevel, error: createError } = await supabase
      .from("user_levels")
      .insert({ user_id: userId, level: 1, xp: 0 })
      .select("level, xp")
      .single();
    
    if (createError) {
      console.error("Error creating user level:", createError);
      return { level: 1, xp: 0 }; // Return default instead of null
    }
    
    return newLevel;
  }

  // Ensure level is at least 1
  if (data && data.level < 1) {
    return { level: 1, xp: data.xp || 0 };
  }

  return data || { level: 1, xp: 0 };
};

const addXp = async (userId = null, xp) => {
  // If no userId provided, try to get one
  if (!userId) {
    userId = await getUserId();
  }
  
  if (!userId) {
    console.error("Cannot add XP without a user ID");
    return;
  }

  const { data: levelData, error: levelError } = await supabase
    .from("user_levels")
    .select("level, xp")
    .eq("user_id", userId)
    .single();

  if (levelError) {
    console.error("Error getting user level for XP update:", levelError);
    return;
  }

  const { level, xp: currentXp } = levelData;
  const newXp = currentXp + xp;
  const xpToNextLevel = level * 100;

  if (newXp >= xpToNextLevel) {
    const { error: updateError } = await supabase
      .from("user_levels")
      .update({ level: level + 1, xp: newXp - xpToNextLevel })
      .eq("user_id", userId);

    if (updateError) {
      console.error("Error leveling up user:", updateError);
    }
  } else {
    const { error: updateError } = await supabase
      .from("user_levels")
      .update({ xp: newXp })
      .eq("user_id", userId);

    if (updateError) {
      console.error("Error updating user XP:", updateError);
    }
  }
};

export { getLevel, addXp, getUserId };
