/**
 * Playwright 테스트용 인증 헬퍼
 *
 * 각 테스트의 beforeEach에서 mock-login을 호출하여 인증 상태를 설정합니다.
 */

import { Page } from '@playwright/test';

export interface MockUser {
  email: string;
  role: 'ADMIN' | 'MANAGER' | 'EMPLOYEE';
  name?: string;
}

/**
 * Mock Login을 통한 인증 설정
 */
export async function setupAuth(page: Page, user: MockUser) {
  const baseURL = process.env.PLAYWRIGHT_TEST_BASE_URL || 'http://localhost:3003';

  // Mock Login API 호출
  const response = await page.request.post(`${baseURL}/api/auth/mock-login`, {
    data: {
      email: user.email,
      role: user.role,
    },
  });

  if (!response.ok()) {
    throw new Error(`Mock login failed: ${response.status()}`);
  }

  const data = await response.json();
  console.log('Mock login successful:', data);

  // 세션 쿠키가 설정되도록 페이지 리로드
  await page.goto(baseURL);
}

/**
 * ADMIN 사용자로 로그인
 */
export async function loginAsAdmin(page: Page) {
  await setupAuth(page, {
    email: 'admin@test.com',
    role: 'ADMIN',
  });
}

/**
 * MANAGER 사용자로 로그인
 */
export async function loginAsManager(page: Page) {
  await setupAuth(page, {
    email: 'manager@test.com',
    role: 'MANAGER',
  });
}

/**
 * EMPLOYEE 사용자로 로그인
 */
export async function loginAsEmployee(page: Page) {
  await setupAuth(page, {
    email: 'employee@test.com',
    role: 'EMPLOYEE',
  });
}

/**
 * 로그아웃
 */
export async function logout(page: Page) {
  await page.click('[data-testid="logout-button"]');
  await page.waitForURL('/login');
}
