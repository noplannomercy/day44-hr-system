import { z } from 'zod';

/**
 * 공지사항 생성 스키마
 */
export const createAnnouncementSchema = z.object({
  title: z.string().min(1, '제목을 입력해주세요').max(200, '제목은 200자 이내로 입력해주세요'),
  content: z.string().min(1, '내용을 입력해주세요').max(5000, '내용은 5000자 이내로 입력해주세요'),
  isPinned: z.boolean().optional().default(false),
});

/**
 * 공지사항 수정 스키마
 */
export const updateAnnouncementSchema = z.object({
  title: z.string().min(1, '제목을 입력해주세요').max(200, '제목은 200자 이내로 입력해주세요').optional(),
  content: z.string().min(1, '내용을 입력해주세요').max(5000, '내용은 5000자 이내로 입력해주세요').optional(),
  isPinned: z.boolean().optional(),
});

/**
 * 공지사항 조회 쿼리 스키마
 */
export const announcementQuerySchema = z.object({
  search: z.string().optional(),
  isPinned: z.string().optional().transform(val => val === 'true'),
  page: z.string().optional().transform(val => val ? parseInt(val, 10) : 1),
  limit: z.string().optional().transform(val => val ? parseInt(val, 10) : 20),
});

export type CreateAnnouncementInput = z.infer<typeof createAnnouncementSchema>;
export type UpdateAnnouncementInput = z.infer<typeof updateAnnouncementSchema>;
export type AnnouncementQueryInput = z.infer<typeof announcementQuerySchema>;
