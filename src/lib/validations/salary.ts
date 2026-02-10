import { z } from 'zod';

/**
 * 급여 정보 생성 스키마
 */
export const createSalarySchema = z.object({
  employeeId: z.string().min(1, '직원 ID를 입력해주세요'),
  yearMonth: z.string().regex(/^\d{4}-\d{2}$/, '년월 형식이 올바르지 않습니다 (YYYY-MM)'),
  baseSalary: z.number().positive('기본급은 0보다 커야 합니다'),
  mealAllowance: z.number().nonnegative('식대는 0 이상이어야 합니다').optional().default(0),
  transportAllowance: z.number().nonnegative('교통비는 0 이상이어야 합니다').optional().default(0),
  tax: z.number().nonnegative('세금은 0 이상이어야 합니다').optional().default(0),
  netSalary: z.number().positive('실수령액은 0보다 커야 합니다'),
});

/**
 * 급여 조회 쿼리 스키마
 */
export const salaryQuerySchema = z.object({
  employeeId: z.string().optional(),
  yearMonth: z.string().optional(),
  year: z.string().optional(),
  page: z.string().optional().transform(val => val ? parseInt(val, 10) : 1),
  limit: z.string().optional().transform(val => val ? parseInt(val, 10) : 20),
});

export type CreateSalaryInput = z.infer<typeof createSalarySchema>;
export type SalaryQueryInput = z.infer<typeof salaryQuerySchema>;
