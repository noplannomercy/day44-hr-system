// 근태 테이블 스키마 업데이트
import { config } from 'dotenv';
import { createClient } from '@libsql/client';

config({ path: '.env.local' });

const client = createClient({
  url: process.env.DATABASE_URL,
  authToken: process.env.DATABASE_AUTH_TOKEN,
});

async function updateAttendanceSchema() {
  try {
    console.log('🔄 Updating attendance table schema...');

    // 기존 attendance 테이블 삭제
    await client.execute('DROP TABLE IF EXISTS attendance');
    console.log('✓ Dropped old attendance table');

    // 새 attendance 테이블 생성
    await client.execute(`
      CREATE TABLE IF NOT EXISTS attendance (
        id TEXT PRIMARY KEY,
        employee_id TEXT NOT NULL REFERENCES employees(id),
        date TEXT NOT NULL,
        check_in_time TEXT,
        check_out_time TEXT,
        work_hours REAL,
        status TEXT NOT NULL CHECK(status IN ('PRESENT', 'LATE', 'EARLY_LEAVE', 'ABSENT')),
        notes TEXT,
        created_at INTEGER NOT NULL DEFAULT (unixepoch()),
        updated_at INTEGER NOT NULL DEFAULT (unixepoch())
      )
    `);
    console.log('✓ Created new attendance table');

    console.log('✅ Attendance schema updated successfully!');
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    client.close();
  }
}

updateAttendanceSchema();
