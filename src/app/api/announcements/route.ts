import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { announcements } from '@/db/schema';
import { createAnnouncementSchema, announcementQuerySchema } from '@/lib/validations/announcement';
import { eq, and, desc, like, sql } from 'drizzle-orm';
import { nanoid } from 'nanoid';

/**
 * GET /api/announcements
 * 공지사항 목록 조회
 */
export async function GET(request: NextRequest) {
  try {
    // NextAuth 세션 확인
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json({ error: '인증이 필요합니다' }, { status: 401 });
    }

    // 쿼리 파라미터 파싱
    const searchParams = request.nextUrl.searchParams;
    const query = announcementQuerySchema.parse({
      search: searchParams.get('search') || undefined,
      isPinned: searchParams.get('isPinned') || undefined,
      page: searchParams.get('page') || undefined,
      limit: searchParams.get('limit') || undefined,
    });

    // 필터 조건
    const conditions: any[] = [];

    if (query.search) {
      conditions.push(
        sql`(${announcements.title} LIKE ${`%${query.search}%`} OR ${announcements.content} LIKE ${`%${query.search}%`})`
      );
    }

    if (query.isPinned !== undefined) {
      conditions.push(eq(announcements.isPinned, query.isPinned));
    }

    // 페이지네이션
    const offset = (query.page - 1) * query.limit;

    // 공지사항 목록 조회
    const announcementList = await db
      .select()
      .from(announcements)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(announcements.isPinned), desc(announcements.createdAt))
      .limit(query.limit)
      .offset(offset);

    // 전체 개수 조회
    const [{ count }] = await db
      .select({ count: sql<number>`count(*)` })
      .from(announcements)
      .where(conditions.length > 0 ? and(...conditions) : undefined);

    return NextResponse.json({
      data: announcementList,
      pagination: {
        page: query.page,
        limit: query.limit,
        total: count,
        totalPages: Math.ceil(count / query.limit),
      },
    });
  } catch (error: any) {
    console.error('공지사항 목록 조회 실패:', error);

    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: '입력 데이터가 올바르지 않습니다', details: error.issues },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: '공지사항 목록 조회 중 오류가 발생했습니다' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/announcements
 * 공지사항 생성 (ADMIN만 가능)
 */
export async function POST(request: NextRequest) {
  try {
    // NextAuth 세션 확인
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json({ error: '인증이 필요합니다' }, { status: 401 });
    }

    const userId = session.user.id;
    const userRole = session.user.role;

    // 권한 확인: ADMIN만 가능
    if (userRole !== 'ADMIN') {
      return NextResponse.json({ error: '공지사항 생성 권한이 없습니다' }, { status: 403 });
    }

    const body = await request.json();
    const validatedData = createAnnouncementSchema.parse(body);

    // 공지사항 생성
    const announcementId = nanoid();
    const [newAnnouncement] = await db
      .insert(announcements)
      .values({
        id: announcementId,
        title: validatedData.title,
        content: validatedData.content,
        authorId: userId,
        isPinned: validatedData.isPinned,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning() as any[];

    return NextResponse.json(
      {
        data: newAnnouncement,
        message: '공지사항이 생성되었습니다',
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('공지사항 생성 실패:', error);

    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: '입력 데이터가 올바르지 않습니다', details: error.issues },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: '공지사항 생성 중 오류가 발생했습니다' },
      { status: 500 }
    );
  }
}
