import { drizzle } from 'drizzle-orm/libsql';
import { createClient } from '@libsql/client';
import * as schema from './schema';

// Turso 클라이언트 생성
const client = createClient({
  url: process.env.DATABASE_URL!,
  authToken: process.env.DATABASE_AUTH_TOKEN!,
});

// Drizzle ORM 초기화
export const db = drizzle(client, { schema });

// 타입 안정성을 위한 export
export { schema };
