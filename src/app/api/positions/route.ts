import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { positions, employees } from '@/db/schema';
import { eq, asc, sql } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/session';
import { createPositionSchema } from '@/lib/validations/position';
import { z } from 'zod';

/**
 * GET /api/positions
 * 직급 목록 조회 (level 기준 정렬)
 */
export async function GET(request: NextRequest) {
  try {
    // 인증 확인
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: '인증이 필요합니다' }, { status: 401 });
    }

    // 직급 목록 조회 (level 오름차순)
    const allPositions = await db
      .select({
        id: positions.id,
        positionCode: positions.positionCode,
        name: positions.name,
        level: positions.level,
        defaultAnnualLeave: positions.defaultAnnualLeave,
        createdAt: positions.createdAt,
        updatedAt: positions.updatedAt,
      })
      .from(positions)
      .orderBy(asc(positions.level));

    // 각 직급의 직원 수 조회
    const positionCounts = await db
      .select({
        positionId: employees.positionId,
        count: sql<number>`count(*)`,
      })
      .from(employees)
      .where(eq(employees.status, 'ACTIVE'))
      .groupBy(employees.positionId);

    const countMap = new Map(
      positionCounts.map((item) => [item.positionId, Number(item.count)])
    );

    // 직원 수 정보 추가
    const positionsWithCount = allPositions.map((pos) => ({
      ...pos,
      employeeCount: countMap.get(pos.id) || 0,
    }));

    return NextResponse.json({
      data: positionsWithCount,
    });
  } catch (error) {
    console.error('직급 목록 조회 오류:', error);
    return NextResponse.json({ error: '서버 오류가 발생했습니다' }, { status: 500 });
  }
}

/**
 * POST /api/positions
 * 신규 직급 생성 (ADMIN 전용)
 */
export async function POST(request: NextRequest) {
  try {
    // 인증 및 권한 확인
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: '인증이 필요합니다' }, { status: 401 });
    }

    if (user.role !== 'ADMIN') {
      return NextResponse.json({ error: '권한이 없습니다' }, { status: 403 });
    }

    // 요청 본문 파싱 및 검증
    const body = await request.json();
    const validatedData = createPositionSchema.parse(body);

    // 직급 코드 중복 확인
    const existingPosition = await db
      .select()
      .from(positions)
      .where(eq(positions.positionCode, validatedData.positionCode))
      .limit(1);

    if (existingPosition.length > 0) {
      return NextResponse.json({ error: '이미 존재하는 직급 코드입니다' }, { status: 400 });
    }

    // 직급 생성
    const newPosition = await db
      .insert(positions)
      .values({
        positionCode: validatedData.positionCode,
        name: validatedData.name,
        level: validatedData.level,
        defaultAnnualLeave: validatedData.defaultAnnualLeave,
      })
      .returning() as any[];

    return NextResponse.json(
      {
        data: newPosition[0],
        message: '직급이 생성되었습니다',
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('직급 생성 오류:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: '잘못된 요청 데이터', details: error.issues },
        { status: 400 }
      );
    }
    return NextResponse.json({ error: '서버 오류가 발생했습니다' }, { status: 500 });
  }
}
