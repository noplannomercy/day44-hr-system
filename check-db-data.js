import { createClient } from '@libsql/client';
import * as dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const client = createClient({
  url: process.env.DATABASE_URL,
  authToken: process.env.DATABASE_AUTH_TOKEN,
});

async function checkData() {
  try {
    console.log('\n=== Checking Database Data ===\n');

    // Check users
    const users = await client.execute('SELECT id, email, name, role, employee_id FROM users LIMIT 10');
    console.log('=== Users ===');
    console.log('Count:', users.rows.length);
    users.rows.forEach(row => {
      console.log(`- ${row.email} (${row.role}) - employeeId: ${row.employee_id || 'NULL'}`);
    });

    // Check employees
    const employees = await client.execute('SELECT id, name, email, status FROM employees LIMIT 10');
    console.log('\n=== Employees ===');
    console.log('Count:', employees.rows.length);
    employees.rows.forEach(row => {
      console.log(`- ${row.name} (${row.email}) - status: ${row.status}`);
    });

    // Check departments
    const depts = await client.execute('SELECT id, name FROM departments LIMIT 10');
    console.log('\n=== Departments ===');
    console.log('Count:', depts.rows.length);
    depts.rows.forEach(row => {
      console.log(`- ${row.name} (ID: ${row.id})`);
    });

    // Check positions
    const positions = await client.execute('SELECT id, title FROM positions LIMIT 10');
    console.log('\n=== Positions ===');
    console.log('Count:', positions.rows.length);
    positions.rows.forEach(row => {
      console.log(`- ${row.title} (ID: ${row.id})`);
    });

  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    client.close();
  }
}

checkData();
