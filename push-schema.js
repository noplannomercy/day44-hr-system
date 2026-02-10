import { createClient } from '@libsql/client';
import * as dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const client = createClient({
  url: process.env.DATABASE_URL,
  authToken: process.env.DATABASE_AUTH_TOKEN,
});

async function pushSchema() {
  try {
    console.log('🚀 Pushing schema to Turso database...');

    // 직접 CREATE TABLE 문 실행
    const tables = [
      // Users table
      `CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'EMPLOYEE',
        employee_id TEXT,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      )`,

      // Departments table
      `CREATE TABLE IF NOT EXISTS departments (
        id TEXT PRIMARY KEY,
        department_code TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        parent_department_id TEXT,
        manager_id TEXT,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      )`,

      // Positions table
      `CREATE TABLE IF NOT EXISTS positions (
        id TEXT PRIMARY KEY,
        position_code TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        level INTEGER NOT NULL,
        default_annual_leave INTEGER NOT NULL DEFAULT 15,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      )`,

      // Employees table
      `CREATE TABLE IF NOT EXISTS employees (
        id TEXT PRIMARY KEY,
        employee_number TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        phone TEXT,
        department_id TEXT NOT NULL,
        position_id TEXT NOT NULL,
        hire_date TEXT NOT NULL,
        resignation_date TEXT,
        status TEXT NOT NULL DEFAULT 'ACTIVE',
        salary REAL,
        annual_leave REAL NOT NULL DEFAULT 15,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        FOREIGN KEY (department_id) REFERENCES departments(id),
        FOREIGN KEY (position_id) REFERENCES positions(id)
      )`,

      // Attendance table
      `CREATE TABLE IF NOT EXISTS attendance (
        id TEXT PRIMARY KEY,
        employee_id TEXT NOT NULL,
        date TEXT NOT NULL,
        check_in INTEGER,
        check_out INTEGER,
        work_hours REAL,
        status TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        FOREIGN KEY (employee_id) REFERENCES employees(id)
      )`,

      // Leaves table
      `CREATE TABLE IF NOT EXISTS leaves (
        id TEXT PRIMARY KEY,
        employee_id TEXT NOT NULL,
        leave_type TEXT NOT NULL,
        start_date TEXT NOT NULL,
        end_date TEXT NOT NULL,
        days REAL NOT NULL,
        reason TEXT,
        status TEXT NOT NULL DEFAULT 'PENDING',
        approver_id TEXT,
        approved_at INTEGER,
        rejection_reason TEXT,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        FOREIGN KEY (employee_id) REFERENCES employees(id),
        FOREIGN KEY (approver_id) REFERENCES employees(id)
      )`,

      // Salaries table
      `CREATE TABLE IF NOT EXISTS salaries (
        id TEXT PRIMARY KEY,
        employee_id TEXT NOT NULL,
        year_month TEXT NOT NULL,
        base_salary REAL NOT NULL,
        meal_allowance REAL NOT NULL DEFAULT 0,
        transport_allowance REAL NOT NULL DEFAULT 0,
        tax REAL NOT NULL DEFAULT 0,
        net_salary REAL NOT NULL,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        FOREIGN KEY (employee_id) REFERENCES employees(id)
      )`,

      // Evaluations table
      `CREATE TABLE IF NOT EXISTS evaluations (
        id TEXT PRIMARY KEY,
        employee_id TEXT NOT NULL,
        evaluator_id TEXT NOT NULL,
        period TEXT NOT NULL,
        performance_score INTEGER NOT NULL,
        attitude_score INTEGER NOT NULL,
        collaboration_score INTEGER NOT NULL,
        development_score INTEGER NOT NULL,
        total_score REAL NOT NULL,
        comments TEXT,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        FOREIGN KEY (employee_id) REFERENCES employees(id),
        FOREIGN KEY (evaluator_id) REFERENCES employees(id)
      )`,

      // Announcements table
      `CREATE TABLE IF NOT EXISTS announcements (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        author_id TEXT NOT NULL,
        is_pinned INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        FOREIGN KEY (author_id) REFERENCES users(id)
      )`,

      // Audit Logs table
      `CREATE TABLE IF NOT EXISTS audit_logs (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        action TEXT NOT NULL,
        target TEXT NOT NULL,
        details TEXT,
        ip_address TEXT,
        created_at INTEGER NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id)
      )`
    ];

    for (const sql of tables) {
      console.log('Creating table...');
      await client.execute(sql);
    }

    console.log('✅ All tables created successfully!');
    console.log('📊 Total tables: 10');

  } catch (error) {
    console.error('❌ Error pushing schema:');
    console.error(error);
  }
}

pushSchema();
