import { db } from '@/db';
import { employees } from '@/db/schema';
import { eq, and } from 'drizzle-orm';

/**
 * 직원번호 생성
 * 형식: EMP-YYYYMMDD-0001
 */
export async function generateEmployeeNumber(): Promise<string> {
  const today = new Date();
  const dateStr = today.toISOString().split('T')[0].replace(/-/g, '');
  const prefix = `EMP-${dateStr}`;

  // 오늘 생성된 직원 수 조회
  const todayEmployees = await db.query.employees.findMany({
    where: (employees, { like }) => like(employees.employeeNumber, `${prefix}%`),
  });

  const nextNumber = todayEmployees.length + 1;
  const paddedNumber = nextNumber.toString().padStart(4, '0');

  return `${prefix}-${paddedNumber}`;
}

/**
 * 이메일 중복 확인
 */
export async function isEmailExists(email: string, excludeId?: string): Promise<boolean> {
  const employee = await db.query.employees.findFirst({
    where: excludeId
      ? and(eq(employees.email, email), eq(employees.id, excludeId))
      : eq(employees.email, email),
  });

  return !!employee;
}

/**
 * 입사 연차 계산
 * 입사 1년 미만: 비례 계산
 * 입사 1년 이상: 15일
 */
export function calculateAnnualLeave(hireDate: string): number {
  const hire = new Date(hireDate);
  const today = new Date();
  const diffTime = today.getTime() - hire.getTime();
  const diffMonths = Math.floor(diffTime / (1000 * 60 * 60 * 24 * 30));

  if (diffMonths < 12) {
    // 입사 1년 미만: 비례 계산
    return Math.floor((15 * diffMonths) / 12);
  }

  return 15;
}

/**
 * 날짜 형식 검증 (YYYY-MM-DD)
 */
export function isValidDate(dateStr: string): boolean {
  const regex = /^\d{4}-\d{2}-\d{2}$/;
  if (!regex.test(dateStr)) return false;

  const date = new Date(dateStr);
  return !isNaN(date.getTime());
}

/**
 * 근무 시간 계산 (시간 단위)
 */
export function calculateWorkHours(checkIn: Date, checkOut: Date): number {
  const diffMs = checkOut.getTime() - checkIn.getTime();
  const diffHours = diffMs / (1000 * 60 * 60);
  return Math.round(diffHours * 100) / 100; // 소수점 2자리
}

/**
 * 근태 상태 판정
 */
export function determineAttendanceStatus(checkIn: Date, checkOut?: Date): string {
  const hour = checkIn.getHours();
  const minute = checkIn.getMinutes();

  // 09:00 기준 지각 판정
  if (hour > 9 || (hour === 9 && minute > 0)) {
    return 'LATE';
  }

  // 조퇴 판정 (체크아웃이 18:00 이전)
  if (checkOut) {
    const outHour = checkOut.getHours();
    if (outHour < 18) {
      return 'EARLY_LEAVE';
    }
  }

  return 'PRESENT';
}
