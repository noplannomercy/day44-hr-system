import { createClient } from '@libsql/client';
import * as dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const client = createClient({
  url: process.env.DATABASE_URL,
  authToken: process.env.DATABASE_AUTH_TOKEN,
});

async function linkUserToEmployee() {
  try {
    console.log('\n=== Linking User to Employee ===\n');

    // Create a new employee record for the admin user
    const employeeId = 'emp-admin-' + Date.now();

    console.log('Creating employee record for admin...');
    await client.execute({
      sql: `INSERT INTO employees (
        id, employee_number, name, email, phone,
        department_id, position_id, hire_date,
        status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, unixepoch(), unixepoch())`,
      args: [
        employeeId,
        'EMP999', // Employee number
        '김정률', // Name from user
        'vavagirls@gmail.com',
        null, // phone
        'dept-dev', // Development department
        'pos-deputy', // Deputy position (high level)
        '2020-01-01', // Hire date
        'ACTIVE',
      ],
    });
    console.log('✓ Created employee record:', employeeId);

    // Link user to employee
    console.log('\nLinking user to employee...');
    await client.execute({
      sql: 'UPDATE users SET employee_id = ? WHERE email = ?',
      args: [employeeId, 'vavagirls@gmail.com'],
    });
    console.log('✓ Linked user to employee');

    // Verify
    console.log('\n=== Verification ===');
    const user = await client.execute({
      sql: 'SELECT email, name, role, employee_id FROM users WHERE email = ?',
      args: ['vavagirls@gmail.com'],
    });

    user.rows.forEach(row => {
      console.log(`Email: ${row.email}`);
      console.log(`Name: ${row.name}`);
      console.log(`Role: ${row.role}`);
      console.log(`Employee ID: ${row.employee_id}`);
    });

    const employee = await client.execute({
      sql: 'SELECT name, email, employee_number FROM employees WHERE id = ?',
      args: [employeeId],
    });

    console.log('\nEmployee Record:');
    employee.rows.forEach(row => {
      console.log(`Name: ${row.name}`);
      console.log(`Email: ${row.email}`);
      console.log(`Employee Number: ${row.employee_number}`);
    });

    console.log('\n✅ Successfully linked user to employee!');
    console.log('\n로그아웃 후 다시 로그인하세요!');

  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    client.close();
  }
}

linkUserToEmployee();
