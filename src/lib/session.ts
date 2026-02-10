import { getServerSession } from 'next-auth';
import { authOptions } from './auth';
import { headers } from 'next/headers';

/**
 * 서버 컴포넌트에서 세션 가져오기
 */
export async function getSession() {
  return await getServerSession(authOptions);
}

/**
 * 현재 사용자 정보 가져오기
 * 개발 환경에서는 X-Test-User 헤더로 mock user 지원
 */
export async function getCurrentUser() {
  // 개발 환경에서 테스트용 헤더 확인
  if (process.env.NODE_ENV === 'development') {
    const headersList = await headers();
    const testUser = headersList.get('x-test-user');
    if (testUser) {
      try {
        return JSON.parse(testUser);
      } catch {
        // JSON 파싱 실패 시 무시
      }
    }
  }

  const session = await getSession();
  return session?.user;
}

/**
 * 역할 확인
 */
export async function hasRole(role: 'ADMIN' | 'MANAGER' | 'EMPLOYEE') {
  const user = await getCurrentUser();
  return user?.role === role;
}

/**
 * ADMIN 권한 확인
 */
export async function isAdmin() {
  return await hasRole('ADMIN');
}

/**
 * MANAGER 또는 ADMIN 권한 확인
 */
export async function isManagerOrAdmin() {
  const user = await getCurrentUser();
  return user?.role === 'ADMIN' || user?.role === 'MANAGER';
}
