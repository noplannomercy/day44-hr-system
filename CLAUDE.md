# HR 관리 시스템

중소기업(50~200명) 올인원 HR 관리 웹앱. Level 5, 22개 기능, RBAC.

## 기술 스택

- Next.js 15 (App Router), TypeScript, shadcn/ui, Tailwind CSS
- Turso (SQLite) + Drizzle ORM
- NextAuth.js v4 + Google OAuth
- Recharts, React Hook Form + Zod
- Playwright (E2E), Vercel

## 폴더 구조

```
src/
├── app/                # Next.js App Router
│   ├── (auth)/login/   # 로그인
│   ├── (dashboard)/    # 대시보드, employees, departments, attendance, leaves 등
│   └── api/           # API Routes
├── components/        # UI, layout, forms, charts
├── db/               # schema.ts (10 tables), migrations/
└── lib/              # auth.ts, utils.ts, validations.ts
```

## 핵심 규칙

### 데이터베이스
- 10개 테이블: users, employees, departments, positions, attendance, leaves, salaries, evaluations, announcements, audit_logs
- Drizzle ORM 필수, Raw SQL 금지
- Soft Delete: status='RESIGNED'
- Timestamps 자동 관리

### 인증 & 권한
- NextAuth.js + Google OAuth
- 역할: ADMIN (전체), MANAGER (부서원), EMPLOYEE (본인만)
- Middleware: `/api/*`, `/(dashboard)/*` 보호
- 세션: 24시간, DB 저장

### 컴포넌트
- Server Components 우선 (데이터 페칭)
- Client Components: 인터랙션만 ("use client")
- Server Actions: 모든 mutations
- shadcn/ui 사용

### API
- REST: GET, POST, PATCH, DELETE
- Zod 검증 필수
- 응답: `{ data, error, message }`

### 코딩
- TypeScript strict mode
- ESLint 준수
- camelCase (변수), PascalCase (컴포넌트)

## 제약사항

- ❌ 실시간 알림, 파일 업로드, 외부 API 연동
- ✅ 중소기업 (50~200명), 단순 급여 관리, 단일 승인자

## 개발 명령어

```bash
# 개발 서버
npm run dev              # http://localhost:3000

# 빌드
npm run build            # 프로덕션 빌드
npm run start            # 프로덕션 서버

# 린트
npm run lint             # ESLint 실행

# 데이터베이스
npx drizzle-kit generate # 마이그레이션 생성
npx drizzle-kit push     # 스키마 푸시
npx drizzle-kit studio   # DB GUI

# 테스트
npx playwright test      # E2E 테스트 실행
```

## 환경변수 (.env.local)

```env
# Database
DATABASE_URL=libsql://...
DATABASE_AUTH_TOKEN=...

# NextAuth
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=...

# Google OAuth
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
```

더 자세한 내용은 `specs/` 폴더 참고.
