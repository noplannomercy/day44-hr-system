import { test, expect } from '@playwright/test';
import { loginAsAdmin, loginAsEmployee } from './auth-setup';

test.describe('Authentication Tests', () => {
  test('Mock Login API should work', async ({ page }) => {
    // Mock Login API 직접 테스트
    const response = await page.request.post('http://localhost:3003/api/auth/mock-login', {
      data: {
        email: 'test@example.com',
        role: 'EMPLOYEE',
      },
    });

    expect(response.ok()).toBeTruthy();
    const data = await response.json();
    expect(data.success).toBe(true);
    expect(data.user.email).toBe('test@example.com');
    expect(data.user.role).toBe('EMPLOYEE');
  });

  test('Admin login helper should work', async ({ page }) => {
    await loginAsAdmin(page);

    // 로그인 후 페이지가 로드되었는지 확인
    await expect(page).toHaveURL('http://localhost:3003');
  });

  test('Employee login helper should work', async ({ page }) => {
    await loginAsEmployee(page);

    // 로그인 후 페이지가 로드되었는지 확인
    await expect(page).toHaveURL('http://localhost:3003');
  });

  test('Unauthenticated user should be redirected to login', async ({ page }) => {
    // 새 컨텍스트로 인증 없이 접근
    await page.goto('http://localhost:3003');

    // 로그인 페이지로 리디렉션되어야 함
    await expect(page).toHaveURL(/\/login/);
  });
});
