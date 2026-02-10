/**
 * 근태 관련 유틸리티 함수
 */

/**
 * 근태 상태 판정
 * @param checkInTime 체크인 시간 (HH:mm 형식)
 * @returns PRESENT (정상 출근), LATE (지각)
 */
export function determineAttendanceStatus(checkInTime: string): 'PRESENT' | 'LATE' {
  const [hours, minutes] = checkInTime.split(':').map(Number);
  const checkInMinutes = hours * 60 + minutes;
  const standardTime = 9 * 60; // 09:00

  return checkInMinutes > standardTime ? 'LATE' : 'PRESENT';
}

/**
 * 조퇴 여부 판정
 * @param checkOutTime 체크아웃 시간 (HH:mm 형식)
 * @returns true (조퇴), false (정상 퇴근)
 */
export function isEarlyLeave(checkOutTime: string): boolean {
  const [hours, minutes] = checkOutTime.split(':').map(Number);
  const checkOutMinutes = hours * 60 + minutes;
  const standardTime = 18 * 60; // 18:00

  return checkOutMinutes < standardTime;
}

/**
 * 근무 시간 계산 (시간 단위)
 * @param checkInTime 체크인 시간 (HH:mm 형식)
 * @param checkOutTime 체크아웃 시간 (HH:mm 형식)
 * @returns 근무 시간 (소수점 2자리)
 */
export function calculateWorkHours(checkInTime: string, checkOutTime: string): number {
  const [inHours, inMinutes] = checkInTime.split(':').map(Number);
  const [outHours, outMinutes] = checkOutTime.split(':').map(Number);

  const inTotalMinutes = inHours * 60 + inMinutes;
  const outTotalMinutes = outHours * 60 + outMinutes;

  const workMinutes = outTotalMinutes - inTotalMinutes;
  const workHours = workMinutes / 60;

  return Math.round(workHours * 100) / 100; // 소수점 2자리
}

/**
 * 현재 시간을 HH:mm 형식으로 반환
 */
export function getCurrentTime(): string {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

/**
 * 오늘 날짜를 YYYY-MM-DD 형식으로 반환
 */
export function getTodayDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
