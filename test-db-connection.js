import { createClient } from '@libsql/client';
import * as dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const client = createClient({
  url: process.env.DATABASE_URL,
  authToken: process.env.DATABASE_AUTH_TOKEN,
});

async function testConnection() {
  try {
    console.log('Testing Turso connection...');
    console.log('URL:', process.env.DATABASE_URL);
    console.log('Token:', process.env.DATABASE_AUTH_TOKEN ? 'Set (length: ' + process.env.DATABASE_AUTH_TOKEN.length + ')' : 'Not set');

    const result = await client.execute('SELECT 1 as test');
    console.log('✅ Connection successful!');
    console.log('Result:', result);
  } catch (error) {
    console.error('❌ Connection failed:');
    console.error(error.message);
    console.error('Full error:', error);
  }
}

testConnection();
