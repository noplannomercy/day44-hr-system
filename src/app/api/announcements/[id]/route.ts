import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { announcements } from '@/db/schema';
import { updateAnnouncementSchema } from '@/lib/validations/announcement';
import { eq } from 'drizzle-orm';

/**
 * PATCH /api/announcements/[id]
 * 공지사항 수정 (ADMIN만 가능)
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: announcementId } = await params;

    // NextAuth 세션 확인
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json({ error: '인증이 필요합니다' }, { status: 401 });
    }

    const userRole = session.user.role;

    // 권한 확인: ADMIN만 가능
    if (userRole !== 'ADMIN') {
      return NextResponse.json({ error: '공지사항 수정 권한이 없습니다' }, { status: 403 });
    }

    const body = await request.json();
    const validatedData = updateAnnouncementSchema.parse(body);

    // 공지사항 존재 확인
    const announcement = await db.query.announcements.findFirst({
      where: eq(announcements.id, announcementId),
    });

    if (!announcement) {
      return NextResponse.json({ error: '공지사항을 찾을 수 없습니다' }, { status: 404 });
    }

    // 공지사항 수정
    const [updatedAnnouncement] = await db
      .update(announcements)
      .set({
        ...validatedData,
        updatedAt: new Date(),
      })
      .where(eq(announcements.id, announcementId))
      .returning() as any[];

    return NextResponse.json({
      data: updatedAnnouncement,
      message: '공지사항이 수정되었습니다',
    });
  } catch (error: any) {
    console.error('공지사항 수정 실패:', error);

    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: '입력 데이터가 올바르지 않습니다', details: error.issues },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: '공지사항 수정 중 오류가 발생했습니다' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/announcements/[id]
 * 공지사항 삭제 (ADMIN만 가능)
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: announcementId } = await params;

    // NextAuth 세션 확인
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json({ error: '인증이 필요합니다' }, { status: 401 });
    }

    const userRole = session.user.role;

    // 권한 확인: ADMIN만 가능
    if (userRole !== 'ADMIN') {
      return NextResponse.json({ error: '공지사항 삭제 권한이 없습니다' }, { status: 403 });
    }

    // 공지사항 존재 확인
    const announcement = await db.query.announcements.findFirst({
      where: eq(announcements.id, announcementId),
    });

    if (!announcement) {
      return NextResponse.json({ error: '공지사항을 찾을 수 없습니다' }, { status: 404 });
    }

    // 공지사항 삭제
    await db.delete(announcements).where(eq(announcements.id, announcementId));

    return NextResponse.json({
      message: '공지사항이 삭제되었습니다',
    });
  } catch (error) {
    console.error('공지사항 삭제 실패:', error);
    return NextResponse.json(
      { error: '공지사항 삭제 중 오류가 발생했습니다' },
      { status: 500 }
    );
  }
}
