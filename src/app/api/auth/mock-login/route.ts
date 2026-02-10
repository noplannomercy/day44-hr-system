import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { users } from '@/db/schema';
import { eq } from 'drizzle-orm';

/**
 * Mock Login API (개발 환경 전용)
 *
 * 테스트용으로 이메일과 역할을 입력하여 바로 로그인할 수 있습니다.
 * NODE_ENV=production에서는 사용 불가
 */
export async function POST(request: NextRequest) {
  // 프로덕션 환경에서는 차단
  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json(
      { error: 'Mock login is only available in development' },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const { email, role = 'EMPLOYEE' } = body;

    if (!email) {
      return NextResponse.json(
        { error: 'Email is required' },
        { status: 400 }
      );
    }

    // 사용자 조회 또는 생성
    let user = await db.query.users.findFirst({
      where: eq(users.email, email),
    });

    if (!user) {
      // 신규 사용자 생성
      const [newUser] = await db.insert(users).values({
        email,
        name: email.split('@')[0],
        role: role as 'ADMIN' | 'MANAGER' | 'EMPLOYEE',
      }).returning() as any[];

      user = newUser;
    }

    // TypeScript guard: user is guaranteed to be defined here
    if (!user) {
      return NextResponse.json(
        { error: 'Failed to create or find user' },
        { status: 500 }
      );
    }

    // 세션 정보 반환 (실제 세션은 NextAuth를 통해 관리)
    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
      message: 'Mock login successful. Use this with NextAuth session.',
    });
  } catch (error) {
    console.error('Mock login error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
