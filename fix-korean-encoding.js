import { createClient } from '@libsql/client';
import * as dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const client = createClient({
  url: process.env.DATABASE_URL,
  authToken: process.env.DATABASE_AUTH_TOKEN,
});

async function fixKoreanEncoding() {
  try {
    console.log('\n=== Fixing Korean Character Encoding ===\n');

    // Get current employees
    const current = await client.execute('SELECT id, email FROM employees');
    console.log(`Found ${current.rows.length} employees to update\n`);

    // Define correct names for existing emails
    const nameMapping = {
      'hong@test.com': '홍길동',
      'kim@test.com': '김철수',
      'park@test.com': '박영희',
      'test.emp@test.com': '이민수',
      'emp2@test.com': '최서연',
    };

    console.log('Updating employee names...');
    for (const row of current.rows) {
      const correctName = nameMapping[row.email];
      if (correctName) {
        await client.execute({
          sql: 'UPDATE employees SET name = ? WHERE email = ?',
          args: [correctName, row.email],
        });
        console.log(`✓ Updated: ${row.email} -> ${correctName}`);
      } else {
        console.log(`- Skipped: ${row.email} (no mapping)`);
      }
    }

    // Verify the fix
    console.log('\n=== Verification ===');
    const result = await client.execute('SELECT name, email, status FROM employees');
    result.rows.forEach(row => {
      console.log(`${row.name} (${row.email}) - ${row.status}`);
    });

    console.log('\n✅ Korean encoding fixed successfully!');
    console.log('\n페이지를 새로고침하세요!');

  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    client.close();
  }
}

fixKoreanEncoding();
