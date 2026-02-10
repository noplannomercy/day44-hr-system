import { NextAuthOptions } from 'next-auth';
import GoogleProvider from 'next-auth/providers/google';
import CredentialsProvider from 'next-auth/providers/credentials';
import { db } from '@/db';
import { users } from '@/db/schema';
import { eq } from 'drizzle-orm';

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
    // Mock login for development
    ...(process.env.NODE_ENV === 'development'
      ? [
          CredentialsProvider({
            name: 'MockLogin',
            credentials: {
              email: { label: 'Email', type: 'email' },
              role: { label: 'Role', type: 'text' },
            },
            async authorize(credentials) {
              if (!credentials?.email) return null;

              // Find or create user
              let user = await db.query.users.findFirst({
                where: eq(users.email, credentials.email),
              });

              if (!user) {
                const [newUser] = (await db
                  .insert(users)
                  .values({
                    email: credentials.email,
                    name: credentials.email.split('@')[0],
                    role: (credentials.role as 'ADMIN' | 'MANAGER' | 'EMPLOYEE') || 'EMPLOYEE',
                  })
                  .returning()) as any[];
                user = newUser;
              }

              if (!user) return null;

              return {
                id: user.id,
                email: user.email,
                name: user.name,
                role: user.role,
              };
            },
          }),
        ]
      : []),
  ],
  session: {
    strategy: 'jwt',
    maxAge: 24 * 60 * 60, // 24 hours
  },
  pages: {
    signIn: '/login',
  },
  callbacks: {
    async signIn({ user, account, profile }) {
      if (!user.email) return false;

      try {
        // 사용자 조회
        const existingUser = await db.query.users.findFirst({
          where: eq(users.email, user.email),
        });

        if (!existingUser) {
          // 신규 사용자 생성
          await db.insert(users).values({
            email: user.email,
            name: user.name || '',
            role: 'EMPLOYEE', // 기본 역할
          });
        }

        return true;
      } catch (error) {
        console.error('Sign in error:', error);
        return false;
      }
    },
    async jwt({ token, user, trigger, session }) {
      if (user) {
        // 로그인 시 DB에서 사용자 정보 조회
        const dbUser = await db.query.users.findFirst({
          where: eq(users.email, user.email!),
        });

        if (dbUser) {
          token.id = dbUser.id;
          token.role = dbUser.role;
          token.employeeId = dbUser.employeeId;
        }
      }

      // 세션 업데이트 시 (역할 변경 등)
      if (trigger === 'update' && session) {
        token.role = session.role;
      }

      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as 'ADMIN' | 'MANAGER' | 'EMPLOYEE';
        session.user.employeeId = token.employeeId as string | null;
      }
      return session;
    },
  },
};
