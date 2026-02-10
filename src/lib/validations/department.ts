import { z } from 'zod';

/**
 * 부서 생성 스키마
 */
export const createDepartmentSchema = z.object({
  departmentCode: z.string().min(2, '부서 코드는 2자 이상이어야 합니다').max(10, '부서 코드는 10자 이하여야 합니다'),
  name: z.string().min(2, '부서명은 2자 이상이어야 합니다'),
  parentDepartmentId: z.string().optional(),
  managerId: z.string().optional(),
});

/**
 * 부서 수정 스키마
 */
export const updateDepartmentSchema = z.object({
  departmentCode: z.string().min(2, '부서 코드는 2자 이상이어야 합니다').max(10, '부서 코드는 10자 이하여야 합니다').optional(),
  name: z.string().min(2, '부서명은 2자 이상이어야 합니다').optional(),
  parentDepartmentId: z.string().nullable().optional(),
  managerId: z.string().nullable().optional(),
});

export type CreateDepartmentInput = z.infer<typeof createDepartmentSchema>;
export type UpdateDepartmentInput = z.infer<typeof updateDepartmentSchema>;
