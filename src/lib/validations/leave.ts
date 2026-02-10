import { z } from 'zod';

/**
 * 휴가 신청 스키마
 */
export const createLeaveSchema = z.object({
  leaveType: z.enum(['ANNUAL', 'HALF_MORNING', 'HALF_AFTERNOON', 'SICK', 'FAMILY']),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, '날짜 형식이 올바르지 않습니다 (YYYY-MM-DD)'),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, '날짜 형식이 올바르지 않습니다 (YYYY-MM-DD)'),
  reason: z.string().min(1, '휴가 사유를 입력해주세요').max(500, '사유는 500자 이내로 입력해주세요'),
  employeeId: z.string().optional(), // ADMIN이 대신 신청할 때 사용
}).refine(
  (data) => {
    const start = new Date(data.startDate);
    const end = new Date(data.endDate);
    return start <= end;
  },
  {
    message: '종료일은 시작일 이후여야 합니다',
    path: ['endDate'],
  }
);

/**
 * 휴가 반려 스키마
 */
export const rejectLeaveSchema = z.object({
  rejectionReason: z.string().min(1, '반려 사유를 입력해주세요').max(500, '사유는 500자 이내로 입력해주세요'),
});

/**
 * 휴가 조회 쿼리 스키마
 */
export const leaveQuerySchema = z.object({
  employeeId: z.string().optional(),
  status: z.enum(['PENDING', 'APPROVED', 'REJECTED']).optional(),
  leaveType: z.enum(['ANNUAL', 'HALF_MORNING', 'HALF_AFTERNOON', 'SICK', 'FAMILY']).optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  page: z.string().optional().transform(val => val ? parseInt(val, 10) : 1),
  limit: z.string().optional().transform(val => val ? parseInt(val, 10) : 20),
});

export type CreateLeaveInput = z.infer<typeof createLeaveSchema>;
export type RejectLeaveInput = z.infer<typeof rejectLeaveSchema>;
export type LeaveQueryInput = z.infer<typeof leaveQuerySchema>;
