import { z } from 'zod';

/**
 * 인사 평가 생성 스키마
 */
export const createEvaluationSchema = z.object({
  employeeId: z.string().min(1, '직원 ID를 입력해주세요'),
  evaluatorId: z.string().min(1, '평가자 ID를 입력해주세요'),
  period: z.string().regex(/^\d{4}-H[12]$/, '평가 기간 형식이 올바르지 않습니다 (YYYY-H1 또는 YYYY-H2)'),
  performanceScore: z.number().int().min(1, '성과 점수는 1 이상이어야 합니다').max(5, '성과 점수는 5 이하여야 합니다'),
  attitudeScore: z.number().int().min(1, '태도 점수는 1 이상이어야 합니다').max(5, '태도 점수는 5 이하여야 합니다'),
  collaborationScore: z.number().int().min(1, '협업 점수는 1 이상이어야 합니다').max(5, '협업 점수는 5 이하여야 합니다'),
  developmentScore: z.number().int().min(1, '발전 점수는 1 이상이어야 합니다').max(5, '발전 점수는 5 이하여야 합니다'),
  totalScore: z.number().min(1, '총점은 1 이상이어야 합니다').max(5, '총점은 5 이하여야 합니다'),
  comments: z.string().max(1000, '코멘트는 1000자 이내로 입력해주세요').optional(),
});

/**
 * 평가 조회 쿼리 스키마
 */
export const evaluationQuerySchema = z.object({
  employeeId: z.string().optional(),
  evaluatorId: z.string().optional(),
  period: z.string().optional(),
  year: z.string().optional(),
  page: z.string().optional().transform(val => val ? parseInt(val, 10) : 1),
  limit: z.string().optional().transform(val => val ? parseInt(val, 10) : 20),
});

export type CreateEvaluationInput = z.infer<typeof createEvaluationSchema>;
export type EvaluationQueryInput = z.infer<typeof evaluationQuerySchema>;
