import pg from 'pg';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: join(__dirname, '../.env') });

const { Pool } = pg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const createUsersTable = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
    console.log("users table created or already exists.");
  } catch (error) {
    console.error("Error creating users table:", error);
  }
};

const createLevelsTable = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS user_levels (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        level INT NOT NULL DEFAULT 1,
        xp INT NOT NULL DEFAULT 0,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
    console.log("user_levels table created or already exists.");
  } catch (error) {
    console.error("Error creating user_levels table:", error);
  }
};

const createTasksTable = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS tasks (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        title TEXT NOT NULL,
        category TEXT NOT NULL,
        priority TEXT NOT NULL,
        points INT NOT NULL DEFAULT 0,
        completed BOOLEAN NOT NULL DEFAULT false,
        completed_at TIMESTAMPTZ,
        daily_repeat BOOLEAN NOT NULL DEFAULT false,
        position INT NOT NULL DEFAULT 0,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
    console.log("tasks table created or already exists.");
  } catch (error) {
    console.error("Error creating tasks table:", error);
  }
};

const seedTables = async () => {
  try {
    const { rows: existingUsers } = await pool.query("SELECT id FROM users LIMIT 1");

    let userId;

    if (existingUsers.length === 0) {
      const { rows: newUser } = await pool.query("INSERT INTO users DEFAULT VALUES RETURNING id");
      userId = newUser[0].id;
      console.log(`Created a new user with ID: ${userId}`);
    } else {
      userId = existingUsers[0].id;
      console.log(`Using existing user with ID: ${userId}`);
    }

    const { rows: existingLevel } = await pool.query("SELECT user_id FROM user_levels WHERE user_id = $1", [userId]);

    if (existingLevel.length === 0) {
      await pool.query("INSERT INTO user_levels (user_id, level, xp) VALUES ($1, 1, 0)", [userId]);
      console.log(`Seeded level for user ${userId}`);
    } else {
      console.log(`Level entry for user ${userId} already exists.`);
    }
  } catch (error) {
    console.error("Error seeding tables:", error);
  }
};

const addPositionColumn = async () => {
  try {
    // Check if position column exists
    const { rows } = await pool.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'tasks' AND column_name = 'position';
    `);

    if (rows.length === 0) {
      // Add position column
      await pool.query(`
        ALTER TABLE tasks 
        ADD COLUMN position INT NOT NULL DEFAULT 0;
      `);
      console.log("Added 'position' column to tasks table.");

      // Update existing tasks with sequential positions
      await pool.query(`
        WITH ranked_tasks AS (
          SELECT id, ROW_NUMBER() OVER (ORDER BY created_at) - 1 AS new_position
          FROM tasks
        )
        UPDATE tasks
        SET position = ranked_tasks.new_position
        FROM ranked_tasks
        WHERE tasks.id = ranked_tasks.id;
      `);
      console.log("Updated existing tasks with sequential positions.");
    } else {
      console.log("'position' column already exists in tasks table.");
    }
  } catch (error) {
    console.error("Error adding position column:", error);
  }
};

const runMigrations = async () => {
  await createUsersTable();
  await createLevelsTable();
  await createTasksTable();
  await addPositionColumn();
  await seedTables();
  await pool.end();
};

runMigrations();
