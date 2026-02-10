import { createClient } from '@libsql/client';
import * as dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const client = createClient({
  url: process.env.DATABASE_URL,
  authToken: process.env.DATABASE_AUTH_TOKEN,
});

async function fixUserRole() {
  try {
    console.log('\n=== Updating User Role to ADMIN ===\n');

    // Update vavagirls@gmail.com to ADMIN role
    const result = await client.execute({
      sql: 'UPDATE users SET role = ? WHERE email = ?',
      args: ['ADMIN', 'vavagirls@gmail.com']
    });

    console.log('✅ Updated user role to ADMIN');
    console.log('Rows affected:', result.rowsAffected);

    // Verify the update
    const verify = await client.execute({
      sql: 'SELECT email, name, role, employee_id FROM users WHERE email = ?',
      args: ['vavagirls@gmail.com']
    });

    console.log('\n=== Verification ===');
    verify.rows.forEach(row => {
      console.log(`Email: ${row.email}`);
      console.log(`Name: ${row.name}`);
      console.log(`Role: ${row.role}`);
      console.log(`Employee ID: ${row.employee_id || 'NULL'}`);
    });

    console.log('\n✅ You can now log in as ADMIN and access all features!');

  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    client.close();
  }
}

fixUserRole();
