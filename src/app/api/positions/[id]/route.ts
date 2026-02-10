import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { positions, employees } from '@/db/schema';
import { eq, sql } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/session';
import { updatePositionSchema } from '@/lib/validations/position';
import { z } from 'zod';

/**
 * GET /api/positions/[id]
 * 직급 상세 조회
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // 인증 확인
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: '인증이 필요합니다' }, { status: 401 });
    }

    const { id: positionId } = await params;

    // 직급 정보 조회
    const position = await db
      .select()
      .from(positions)
      .where(eq(positions.id, positionId))
      .limit(1);

    if (position.length === 0) {
      return NextResponse.json({ error: '직급을 찾을 수 없습니다' }, { status: 404 });
    }

    // 직급 직원 수 조회
    const employeeCount = await db
      .select({ count: sql<number>`count(*)` })
      .from(employees)
      .where(eq(employees.positionId, positionId));

    return NextResponse.json({
      data: {
        ...position[0],
        employeeCount: Number(employeeCount[0]?.count || 0),
      },
    });
  } catch (error) {
    console.error('직급 조회 오류:', error);
    return NextResponse.json({ error: '서버 오류가 발생했습니다' }, { status: 500 });
  }
}

/**
 * PATCH /api/positions/[id]
 * 직급 정보 수정 (ADMIN 전용)
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // 인증 및 권한 확인
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: '인증이 필요합니다' }, { status: 401 });
    }

    if (user.role !== 'ADMIN') {
      return NextResponse.json({ error: '권한이 없습니다' }, { status: 403 });
    }

    const { id: positionId } = await params;

    // 직급 존재 확인
    const existingPosition = await db
      .select()
      .from(positions)
      .where(eq(positions.id, positionId))
      .limit(1);

    if (existingPosition.length === 0) {
      return NextResponse.json({ error: '직급을 찾을 수 없습니다' }, { status: 404 });
    }

    // 요청 본문 파싱 및 검증
    const body = await request.json();
    const validatedData = updatePositionSchema.parse(body);

    // 직급 코드 중복 확인 (본인 제외)
    if (validatedData.positionCode) {
      const duplicateCode = await db
        .select()
        .from(positions)
        .where(eq(positions.positionCode, validatedData.positionCode))
        .limit(1);

      if (duplicateCode.length > 0 && duplicateCode[0].id !== positionId) {
        return NextResponse.json({ error: '이미 존재하는 직급 코드입니다' }, { status: 400 });
      }
    }

    // 직급 정보 수정
    await db
      .update(positions)
      .set({
        ...validatedData,
        updatedAt: new Date(),
      })
      .where(eq(positions.id, positionId));

    // 수정된 직급 정보 조회
    const updatedPosition = await db
      .select()
      .from(positions)
      .where(eq(positions.id, positionId))
      .limit(1);

    return NextResponse.json({
      data: updatedPosition[0],
      message: '직급 정보가 수정되었습니다',
    });
  } catch (error) {
    console.error('직급 수정 오류:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: '잘못된 요청 데이터', details: error.issues },
        { status: 400 }
      );
    }
    return NextResponse.json({ error: '서버 오류가 발생했습니다' }, { status: 500 });
  }
}

/**
 * DELETE /api/positions/[id]
 * 직급 삭제 (ADMIN 전용)
 * 소속 직원이 있으면 삭제 불가
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // 인증 및 권한 확인
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: '인증이 필요합니다' }, { status: 401 });
    }

    if (user.role !== 'ADMIN') {
      return NextResponse.json({ error: '권한이 없습니다' }, { status: 403 });
    }

    const { id: positionId } = await params;

    // 직급 존재 확인
    const existingPosition = await db
      .select()
      .from(positions)
      .where(eq(positions.id, positionId))
      .limit(1);

    if (existingPosition.length === 0) {
      return NextResponse.json({ error: '직급을 찾을 수 없습니다' }, { status: 404 });
    }

    // 소속 직원 확인
    const employeeCount = await db
      .select({ count: sql<number>`count(*)` })
      .from(employees)
      .where(eq(employees.positionId, positionId));

    if (Number(employeeCount[0]?.count || 0) > 0) {
      return NextResponse.json(
        { error: '소속 직원이 있는 직급은 삭제할 수 없습니다' },
        { status: 400 }
      );
    }

    // 직급 삭제
    await db.delete(positions).where(eq(positions.id, positionId));

    return NextResponse.json({
      success: true,
      message: '직급이 삭제되었습니다',
    });
  } catch (error) {
    console.error('직급 삭제 오류:', error);
    return NextResponse.json({ error: '서버 오류가 발생했습니다' }, { status: 500 });
  }
}
