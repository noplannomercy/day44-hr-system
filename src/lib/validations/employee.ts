import { z } from 'zod';

/**
 * 직원 생성 스키마
 */
export const createEmployeeSchema = z.object({
  name: z.string().min(2, '이름은 2자 이상이어야 합니다'),
  email: z.string().email('유효한 이메일 주소를 입력해주세요'),
  phone: z.string().optional(),
  departmentId: z.string().min(1, '부서를 선택해주세요'),
  positionId: z.string().min(1, '직급을 선택해주세요'),
  hireDate: z.string().refine(
    (date) => {
      const d = new Date(date);
      return !isNaN(d.getTime()) && d <= new Date();
    },
    '입사일은 현재 날짜 이전이어야 합니다'
  ),
  salary: z.number().positive('급여는 양수여야 합니다').optional(),
  annualLeave: z.number().min(0, '연차는 0 이상이어야 합니다').optional(),
});

/**
 * 직원 수정 스키마 (부분 업데이트)
 */
export const updateEmployeeSchema = z.object({
  name: z.string().min(2, '이름은 2자 이상이어야 합니다').optional(),
  email: z.string().email('유효한 이메일 주소를 입력해주세요').optional(),
  phone: z.string().optional(),
  departmentId: z.string().min(1, '부서를 선택해주세요').optional(),
  positionId: z.string().min(1, '직급을 선택해주세요').optional(),
  salary: z.number().positive('급여는 양수여야 합니다').optional(),
  annualLeave: z.number().min(0, '연차는 0 이상이어야 합니다').optional(),
  resignationDate: z.string().optional(),
  status: z.enum(['ACTIVE', 'RESIGNED']).optional(),
});

/**
 * 직원 조회 쿼리 파라미터 스키마
 */
export const employeeQuerySchema = z.object({
  page: z.string().optional().default('1').transform(Number),
  limit: z.string().optional().default('20').transform(Number),
  search: z.string().optional(),
  departmentId: z.string().optional(),
  positionId: z.string().optional(),
  status: z.enum(['ACTIVE', 'RESIGNED']).optional(),
});

export type CreateEmployeeInput = z.infer<typeof createEmployeeSchema>;
export type UpdateEmployeeInput = z.infer<typeof updateEmployeeSchema>;
export type EmployeeQueryParams = z.infer<typeof employeeQuerySchema>;
