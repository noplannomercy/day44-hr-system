// 테스트 데이터 생성 스크립트
import { config } from 'dotenv';
import { createClient } from '@libsql/client';

// .env.local 파일 로드
config({ path: '.env.local' });

const client = createClient({
  url: process.env.DATABASE_URL,
  authToken: process.env.DATABASE_AUTH_TOKEN,
});

async function setupTestData() {
  try {
    console.log('테스트 데이터 생성 시작...');

    // 부서 생성
    const departments = [
      {
        id: 'dept-dev',
        departmentCode: 'DEV',
        name: '개발팀',
      },
      {
        id: 'dept-hr',
        departmentCode: 'HR',
        name: '인사팀',
      },
      {
        id: 'dept-sales',
        departmentCode: 'SALES',
        name: '영업팀',
      },
    ];

    for (const dept of departments) {
      try {
        await client.execute({
          sql: `INSERT OR IGNORE INTO departments (id, department_code, name, created_at, updated_at)
                VALUES (?, ?, ?, unixepoch(), unixepoch())`,
          args: [dept.id, dept.departmentCode, dept.name],
        });
        console.log(`✓ 부서 생성: ${dept.name}`);
      } catch (error) {
        console.log(`  부서 이미 존재: ${dept.name}`);
      }
    }

    // 직급 생성
    const positions = [
      {
        id: 'pos-staff',
        positionCode: 'STAFF',
        name: '사원',
        level: 1,
        defaultAnnualLeave: 15,
      },
      {
        id: 'pos-senior',
        positionCode: 'SENIOR',
        name: '주임',
        level: 2,
        defaultAnnualLeave: 15,
      },
      {
        id: 'pos-assistant',
        positionCode: 'ASSISTANT',
        name: '대리',
        level: 3,
        defaultAnnualLeave: 16,
      },
      {
        id: 'pos-manager',
        positionCode: 'MANAGER',
        name: '과장',
        level: 4,
        defaultAnnualLeave: 18,
      },
      {
        id: 'pos-deputy',
        positionCode: 'DEPUTY',
        name: '차장',
        level: 5,
        defaultAnnualLeave: 20,
      },
    ];

    for (const pos of positions) {
      try {
        await client.execute({
          sql: `INSERT OR IGNORE INTO positions (id, position_code, name, level, default_annual_leave, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, unixepoch(), unixepoch())`,
          args: [pos.id, pos.positionCode, pos.name, pos.level, pos.defaultAnnualLeave],
        });
        console.log(`✓ 직급 생성: ${pos.name}`);
      } catch (error) {
        console.log(`  직급 이미 존재: ${pos.name}`);
      }
    }

    console.log('\n✅ 테스트 데이터 생성 완료!');
  } catch (error) {
    console.error('❌ 오류:', error);
  } finally {
    client.close();
  }
}

setupTestData();
