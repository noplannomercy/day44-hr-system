# HR 관리 시스템 PRD (Product Requirements Document)

## 1. 프로젝트 개요

### 1.1 프로젝트명
**중소기업용 HR 관리 시스템**

### 1.2 프로젝트 목표
중소기업(직원 50~200명)을 위한 올인원 HR 관리 솔루션을 제공하여, 인사 업무의 효율성을 높이고 데이터 기반 의사결정을 지원합니다.

### 1.3 배경
- 중소기업은 전용 HR 시스템 도입에 높은 비용 부담
- Excel 기반 수작업으로 인한 오류 및 비효율
- 직원 정보, 근태, 휴가, 급여 등이 분산 관리되어 통합 관리 필요

### 1.4 프로젝트 레벨
**Level 5** - 20개 이상의 피처, 복잡한 비즈니스 로직, 다중 사용자 권한 관리

---

## 2. 사용자 페르소나

### 2.1 HR 관리자 (Primary)
- **역할**: 전체 HR 시스템 관리, 직원 정보 관리, 휴가/근태 승인
- **목표**: 효율적인 인사 업무 처리, 정확한 데이터 관리
- **Pain Points**: Excel 관리의 한계, 승인 프로세스 복잡

### 2.2 부서장 (Secondary)
- **역할**: 부서원 근태/휴가 승인, 부서 현황 모니터링
- **목표**: 빠른 의사결정, 팀원 관리 효율화
- **Pain Points**: 승인 요청 누락, 부서 현황 파악 어려움

### 2.3 일반 직원 (Secondary)
- **역할**: 본인 정보 조회, 휴가 신청, 근태 기록
- **목표**: 간편한 휴가 신청, 본인 정보 확인
- **Pain Points**: 휴가 잔여일수 파악 어려움, 승인 상태 불투명

---

## 3. 핵심 기능 상세

### 3.1 P0 기능 (필수, MVP)

#### F1. 사용자 인증 및 권한 관리
**목적**: 안전한 로그인 및 역할 기반 접근 제어

**기능 상세**:
- Google OAuth 2.0 기반 소셜 로그인
- 세션 관리 (NextAuth.js)
- 역할 구분: ADMIN, MANAGER, EMPLOYEE
- 권한별 메뉴/기능 접근 제어
- 로그아웃 및 세션 만료 처리

**사용자 스토리**:
- "HR 관리자로서, Google 계정으로 로그인하여 시스템에 접근한다"
- "일반 직원으로서, 관리자 전용 메뉴에 접근할 수 없다"

---

#### F2. 직원 정보 관리 (CRUD)
**목적**: 직원 기본 정보의 생성, 조회, 수정, 삭제

**기능 상세**:
- **생성**: 신규 직원 등록 (이름, 이메일, 입사일, 부서, 직급, 연봉 등)
- **조회**:
  - 전체 직원 목록 (페이지네이션, 검색, 필터링)
  - 개별 직원 상세 정보
  - 본인 정보 조회 (일반 직원)
- **수정**: 직원 정보 업데이트 (권한별 수정 가능 필드 제한)
- **삭제**: 퇴사 처리 (Soft Delete, 상태 변경)

**데이터 필드**:
- 기본 정보: 이름, 이메일, 전화번호, 주소
- 고용 정보: 직원번호, 입사일, 퇴사일, 고용형태
- 조직 정보: 부서, 직급, 직책
- 급여 정보: 기본급, 수당

**검증 규칙**:
- 이메일 중복 불가
- 입사일은 현재 날짜 이전
- 필수 필드: 이름, 이메일, 입사일, 부서, 직급

---

#### F3. 부서 관리
**목적**: 조직 구조의 부서 단위 관리

**기능 상세**:
- 부서 생성/수정/삭제
- 부서 정보: 부서명, 부서코드, 부서장, 상위부서
- 부서별 직원 수 조회
- 부서 계층 구조 (최대 3단계)

**제약사항**:
- 부서에 소속 직원이 있으면 삭제 불가 (경고 표시)
- 부서코드 중복 불가

---

#### F4. 직급 관리
**목적**: 직급 체계 정의 및 관리

**기능 상세**:
- 직급 생성/수정/삭제
- 직급 정보: 직급명, 직급코드, 레벨(숫자)
- 직급별 기본 연차 일수 설정
- 직급 순서 관리 (레벨 기반)

**제약사항**:
- 직급에 소속 직원이 있으면 삭제 불가
- 직급코드 중복 불가

---

### 3.2 P1 기능 (중요)

#### F5. 조직도 시각화
**목적**: 조직 구조를 한눈에 파악

**기능 상세**:
- 트리 구조 조직도 (부서 기반)
- 부서 클릭 시 소속 직원 목록 표시
- 직원 클릭 시 상세 정보 모달
- 확대/축소, 드래그 이동 (선택사항)

**기술 구현**:
- Recharts 또는 D3.js 활용 (경량화 고려)
- 재귀 컴포넌트로 계층 구조 렌더링

---

#### F6. 근태 관리
**목적**: 출퇴근 기록 및 관리

**기능 상세**:
- **출퇴근 기록**:
  - 출근 체크인 (시간 자동 기록)
  - 퇴근 체크아웃 (시간 자동 기록)
  - 당일 중복 체크인 방지
- **근무 시간 계산**:
  - 일일 근무 시간 자동 계산
  - 초과 근무 시간 표시 (기준: 8시간)
- **근태 현황 조회**:
  - 개인: 본인 근태 기록 (월별 캘린더 뷰)
  - 관리자: 전체 직원 근태 현황 (리스트, 차트)
- **근태 상태**: 정상 출근, 지각, 조퇴, 결근

**검증 규칙**:
- 출근 시간 기준: 09:00 (지각 기준)
- 퇴근 시간 기준: 18:00
- 과거 날짜 근태 수정 불가 (관리자 제외)

---

#### F7. 휴가 신청 및 승인
**목적**: 연차/반차 신청 및 승인 워크플로우

**기능 상세**:
- **휴가 신청**:
  - 휴가 종류: 연차, 반차(오전/오후), 병가, 경조사
  - 시작일/종료일 선택
  - 사유 입력 (선택)
  - 중복 신청 방지 (같은 날짜)
- **승인 워크플로우**:
  - 1단계: 직속 상사(부서장) 승인
  - 2단계: HR 관리자 최종 승인 (선택사항)
  - 승인/반려 사유 입력
- **휴가 현황**:
  - 개인: 잔여 연차, 사용 내역, 신청 내역
  - 관리자: 팀별 휴가 현황, 승인 대기 목록
- **휴가 차감**:
  - 승인 완료 시 자동 차감
  - 연차는 입사 1년 후 15일 부여 (비례 계산)

**알림**:
- 신청 시 승인자에게 알림 (시스템 내)
- 승인/반려 시 신청자에게 알림

---

#### F8. 대시보드
**목적**: 주요 지표 및 현황을 한눈에 파악

**기능 상세**:
- **전체 대시보드 (HR 관리자)**:
  - 전체 직원 수 (재직/퇴사)
  - 부서별 인원 분포 (파이 차트)
  - 월별 입사/퇴사 현황 (라인 차트)
  - 휴가 승인 대기 건수
  - 최근 활동 로그 (최근 10건)
- **개인 대시보드 (일반 직원)**:
  - 본인 근태 요약 (이번 달 출근일, 지각 횟수)
  - 잔여 연차
  - 본인 휴가 신청 내역
  - 최근 공지사항

**기술 구현**:
- Recharts로 차트 구현
- 실시간 데이터 업데이트 (React Query 사용 고려)

---

### 3.3 P2 기능 (부가)

#### F9. 급여 관리
**목적**: 월별 급여 정보 관리 (간소화 버전)

**기능 상세**:
- 급여 항목: 기본급, 식대, 교통비, 세금, 실수령액
- 월별 급여 명세서 생성 (PDF 출력 기능)
- 급여 지급 내역 조회 (본인/전체)
- 급여 통계 (부서별 평균, 총 인건비)

**제약사항**:
- 자동 계산 미지원 (수동 입력)
- 외부 급여 시스템 연동 제외

---

#### F10. 인사 평가
**목적**: 연간/반기 인사 평가 관리

**기능 상세**:
- 평가 주기 설정 (연간/반기)
- 평가 항목: 업무 성과, 태도, 협업, 자기계발
- 평가 점수: 5점 척도
- 평가 코멘트 입력
- 평가 결과 조회 (본인/관리자)
- 평가 통계 (부서별 평균, 등급 분포)

**제약사항**:
- 360도 평가 미지원 (직속 상사만)
- 평가 결과 기반 자동 승진/보상 미지원

---

#### F11. 공지사항
**목적**: 전사 공지 및 HR 공지 게시

**기능 상세**:
- 공지 작성/수정/삭제 (관리자)
- 공지 조회 (전체 직원)
- 중요 공지 고정 (상단 배치)
- 공지 검색 및 필터링 (날짜, 작성자)
- 첨부파일 지원 (선택사항)

---

#### F12. 활동 로그 (Audit Log)
**목적**: 시스템 내 중요 활동 기록 및 추적

**기능 상세**:
- 기록 대상:
  - 직원 정보 변경 (생성/수정/삭제)
  - 휴가 승인/반려
  - 권한 변경
  - 로그인/로그아웃
- 로그 필드: 사용자, 액션, 대상, 시간, IP 주소
- 로그 조회 (관리자 전용)
- 로그 검색 및 필터링 (날짜, 사용자, 액션)

---

#### F13. 권한 관리 고급 기능
**목적**: 세분화된 권한 제어

**기능 상세**:
- 역할 기반 접근 제어 (RBAC)
  - ADMIN: 모든 기능 접근
  - MANAGER: 부서원 관리, 승인 권한
  - EMPLOYEE: 본인 정보 조회, 휴가 신청
- 부서별 데이터 접근 제어
- 기능별 권한 매트릭스

---

### 3.4 추가 기능 (총 20개 이상)

#### F14. 직원 검색 및 필터링
- 이름, 이메일, 부서, 직급으로 검색
- 고급 필터: 입사일 범위, 재직 상태

#### F15. 직원 상세 프로필
- 프로필 사진 업로드
- 경력 사항, 학력 사항
- 보유 기술/자격증

#### F16. 근태 통계 리포트
- 월별/연별 근태 통계
- 부서별 평균 근무 시간
- 지각/조퇴 빈도 분석

#### F17. 휴가 캘린더
- 전사 휴가 일정 캘린더
- 부서별 휴가 현황 시각화

#### F18. 입퇴사 관리
- 입사 체크리스트 (계정 생성, 장비 지급 등)
- 퇴사 처리 워크플로우

#### F19. 직원 생일 알림
- 당월 생일자 목록 표시

#### F20. 데이터 내보내기
- Excel/CSV 내보내기 (직원 목록, 근태 기록)

#### F21. 반응형 디자인
- 모바일 웹 지원 (태블릿, 스마트폰)

#### F22. 다크 모드
- 라이트/다크 테마 전환

---

## 4. 기술 스택

### 4.1 Frontend
- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript
- **UI Library**: shadcn/ui (Radix UI + Tailwind CSS)
- **Chart Library**: Recharts
- **Form Handling**: React Hook Form + Zod
- **State Management**: React Context / Zustand (필요시)

### 4.2 Backend
- **Framework**: Next.js API Routes (Server Actions)
- **Database**: Turso (SQLite edge database)
- **ORM**: Drizzle ORM
- **Authentication**: NextAuth.js v4
- **Validation**: Zod

### 4.3 Testing
- **E2E Testing**: Playwright (webapp-testing skill)
- **Unit Testing**: Vitest (선택사항)

### 4.4 DevOps
- **Hosting**: Vercel
- **Database Hosting**: Turso Cloud
- **Version Control**: Git

---

## 5. 데이터베이스 스키마

### 5.1 주요 테이블

#### users (사용자)
```typescript
- id: string (PK)
- email: string (unique)
- name: string
- role: enum (ADMIN, MANAGER, EMPLOYEE)
- employeeId: string (FK, nullable)
- createdAt: datetime
- updatedAt: datetime
```

#### employees (직원)
```typescript
- id: string (PK)
- employeeNumber: string (unique)
- name: string
- email: string (unique)
- phone: string
- departmentId: string (FK)
- positionId: string (FK)
- hireDate: date
- resignationDate: date (nullable)
- status: enum (ACTIVE, RESIGNED)
- salary: number
- annualLeave: number
- createdAt: datetime
- updatedAt: datetime
```

#### departments (부서)
```typescript
- id: string (PK)
- departmentCode: string (unique)
- name: string
- parentDepartmentId: string (FK, nullable)
- managerId: string (FK, nullable)
- createdAt: datetime
- updatedAt: datetime
```

#### positions (직급)
```typescript
- id: string (PK)
- positionCode: string (unique)
- name: string
- level: number
- defaultAnnualLeave: number
- createdAt: datetime
- updatedAt: datetime
```

#### attendance (근태)
```typescript
- id: string (PK)
- employeeId: string (FK)
- date: date
- checkIn: datetime
- checkOut: datetime
- workHours: number
- status: enum (PRESENT, LATE, EARLY_LEAVE, ABSENT)
- createdAt: datetime
- updatedAt: datetime
```

#### leaves (휴가)
```typescript
- id: string (PK)
- employeeId: string (FK)
- leaveType: enum (ANNUAL, HALF_MORNING, HALF_AFTERNOON, SICK, FAMILY)
- startDate: date
- endDate: date
- days: number
- reason: string
- status: enum (PENDING, APPROVED, REJECTED)
- approverId: string (FK, nullable)
- approvedAt: datetime (nullable)
- rejectionReason: string (nullable)
- createdAt: datetime
- updatedAt: datetime
```

#### salaries (급여)
```typescript
- id: string (PK)
- employeeId: string (FK)
- yearMonth: string (YYYY-MM)
- baseSalary: number
- mealAllowance: number
- transportAllowance: number
- tax: number
- netSalary: number
- createdAt: datetime
- updatedAt: datetime
```

#### evaluations (인사평가)
```typescript
- id: string (PK)
- employeeId: string (FK)
- evaluatorId: string (FK)
- period: string (YYYY-H1/H2)
- performanceScore: number
- attitudeScore: number
- collaborationScore: number
- developmentScore: number
- totalScore: number
- comments: text
- createdAt: datetime
- updatedAt: datetime
```

#### announcements (공지사항)
```typescript
- id: string (PK)
- title: string
- content: text
- authorId: string (FK)
- isPinned: boolean
- createdAt: datetime
- updatedAt: datetime
```

#### audit_logs (활동 로그)
```typescript
- id: string (PK)
- userId: string (FK)
- action: string
- target: string
- details: json
- ipAddress: string
- createdAt: datetime
```

---

## 6. 화면 설계 (주요 페이지)

### 6.1 로그인 페이지 (`/login`)
- Google OAuth 로그인 버튼
- 로고 및 시스템 설명

### 6.2 대시보드 (`/`)
- 역할별 대시보드 (HR 관리자 vs 일반 직원)
- 주요 지표 카드
- 차트 및 최근 활동

### 6.3 직원 관리 (`/employees`)
- 직원 목록 (테이블)
- 검색/필터 기능
- 신규 직원 등록 버튼
- 액션: 보기, 수정, 삭제

### 6.4 직원 상세 (`/employees/[id]`)
- 기본 정보
- 근태 기록
- 휴가 내역
- 급여 정보 (권한별)

### 6.5 조직도 (`/organization`)
- 트리 구조 시각화
- 부서/직원 정보 표시

### 6.6 근태 관리 (`/attendance`)
- 출퇴근 체크 버튼 (일반 직원)
- 근태 기록 캘린더/리스트
- 근태 통계 (관리자)

### 6.7 휴가 관리 (`/leaves`)
- 휴가 신청 폼
- 내 휴가 현황
- 승인 대기 목록 (관리자)

### 6.8 부서 관리 (`/departments`)
- 부서 목록
- 부서 생성/수정/삭제

### 6.9 설정 (`/settings`)
- 사용자 프로필 수정
- 테마 설정
- 권한 관리 (관리자)

---

## 7. 비기능 요구사항

### 7.1 성능
- 초기 로딩 시간: 3초 이내
- 페이지 전환: 1초 이내
- 대용량 데이터 (500명 이상): 페이지네이션 필수

### 7.2 보안
- HTTPS 적용
- CSRF 방지
- SQL Injection 방지 (Drizzle ORM 활용)
- XSS 방지 (입력 검증)
- 세션 만료: 24시간

### 7.3 사용성
- 반응형 디자인 (모바일 지원)
- 직관적인 UI/UX (shadcn/ui 일관성)
- 에러 메시지 명확화
- 로딩 상태 표시

### 7.4 확장성
- 모듈화된 컴포넌트 구조
- 재사용 가능한 UI 컴포넌트
- 데이터베이스 마이그레이션 관리 (Drizzle Kit)

---

## 8. 제외 항목

### 8.1 기술적 제외
- 실시간 알림 (WebSocket, SSE)
- 모바일 네이티브 앱
- 외부 시스템 연동 (Slack, 급여 시스템 API)

### 8.2 기능적 제외
- 채용 관리 (ATS)
- 교육 훈련 관리
- 복잡한 급여 계산 로직 (세금 자동 계산 등)
- 다국어 지원

---

## 9. 개발 마일스톤

### Phase 1: MVP (P0 기능)
**기간**: 1-2주
- 인증 시스템
- 직원 CRUD
- 부서/직급 관리
- 기본 대시보드

### Phase 2: 핵심 기능 (P1)
**기간**: 2-3주
- 조직도
- 근태 관리
- 휴가 신청/승인
- 대시보드 고도화

### Phase 3: 부가 기능 (P2)
**기간**: 1-2주
- 급여 관리
- 인사 평가
- 공지사항
- 활동 로그

### Phase 4: E2E 테스트 및 배포
**기간**: 1주
- Playwright 테스트 작성
- 버그 수정
- Vercel 배포

---

## 10. 성공 지표 (KPI)

### 10.1 기술적 지표
- E2E 테스트 커버리지: 80% 이상
- Core Web Vitals 통과
- 제로 크리티컬 버그

### 10.2 비즈니스 지표
- 휴가 승인 프로세스 시간 단축: 50%
- HR 업무 효율 향상: 30%
- 사용자 만족도: 4.0/5.0 이상

---

## 11. 리스크 관리

### 11.1 기술적 리스크
- **리스크**: Turso DB 성능 이슈
- **대응**: 인덱싱 최적화, 쿼리 최적화

### 11.2 일정 리스크
- **리스크**: 개발 일정 지연
- **대응**: P2 기능 일부 제외 가능

---

## 12. 참고 자료
- Next.js 15 문서: https://nextjs.org/docs
- Drizzle ORM: https://orm.drizzle.team/
- shadcn/ui: https://ui.shadcn.com/
- NextAuth.js: https://next-auth.js.org/

---

**작성일**: 2026-02-06
**작성자**: AI Assistant
**버전**: 1.0
