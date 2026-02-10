import { z } from 'zod';

/**
 * 직급 생성 스키마
 */
export const createPositionSchema = z.object({
  positionCode: z.string().min(2, '직급 코드는 2자 이상이어야 합니다').max(10, '직급 코드는 10자 이하여야 합니다'),
  name: z.string().min(2, '직급명은 2자 이상이어야 합니다'),
  level: z.number().int().min(1, '레벨은 1 이상이어야 합니다').max(10, '레벨은 10 이하여야 합니다'),
  defaultAnnualLeave: z.number().int().min(0, '기본 연차는 0 이상이어야 합니다').default(15),
});

/**
 * 직급 수정 스키마
 */
export const updatePositionSchema = z.object({
  positionCode: z.string().min(2, '직급 코드는 2자 이상이어야 합니다').max(10, '직급 코드는 10자 이하여야 합니다').optional(),
  name: z.string().min(2, '직급명은 2자 이상이어야 합니다').optional(),
  level: z.number().int().min(1, '레벨은 1 이상이어야 합니다').max(10, '레벨은 10 이하여야 합니다').optional(),
  defaultAnnualLeave: z.number().int().min(0, '기본 연차는 0 이상이어야 합니다').optional(),
});

export type CreatePositionInput = z.infer<typeof createPositionSchema>;
export type UpdatePositionInput = z.infer<typeof updatePositionSchema>;
