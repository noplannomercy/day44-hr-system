import { z } from 'zod';

/**
 * 근태 조회 쿼리 파라미터 스키마
 */
export const attendanceQuerySchema = z.object({
  year: z.string().optional().default(new Date().getFullYear().toString()).transform(Number),
  month: z.string().optional().default((new Date().getMonth() + 1).toString()).transform(Number),
  employeeId: z.string().optional(),
});

/**
 * 체크인 스키마
 */
export const checkInSchema = z.object({
  employeeId: z.string().optional(), // ADMIN이 다른 직원 대신 체크인 가능
  checkInTime: z.string().optional(), // 수동 시간 입력 (ADMIN 전용)
});

/**
 * 체크아웃 스키마
 */
export const checkOutSchema = z.object({
  employeeId: z.string().optional(), // ADMIN이 다른 직원 대신 체크아웃 가능
  checkOutTime: z.string().optional(), // 수동 시간 입력 (ADMIN 전용)
});

export type AttendanceQueryParams = z.infer<typeof attendanceQuerySchema>;
export type CheckInInput = z.infer<typeof checkInSchema>;
export type CheckOutInput = z.infer<typeof checkOutSchema>;
