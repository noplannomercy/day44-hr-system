# HR 관리 시스템 SRS (Software Requirements Specification)

## 문서 정보
- **프로젝트명**: 중소기업용 HR 관리 시스템
- **문서 버전**: 1.0
- **작성일**: 2026-02-06
- **최종 수정일**: 2026-02-06
- **작성자**: AI Assistant

---

## 목차
1. [개요](#1-개요)
2. [기능 요구사항 (FR)](#2-기능-요구사항-fr)
3. [비기능 요구사항 (NFR)](#3-비기능-요구사항-nfr)
4. [사용자 스토리](#4-사용자-스토리)
5. [화면별 상세 요구사항](#5-화면별-상세-요구사항)
6. [API 명세](#6-api-명세)
7. [제약사항](#7-제약사항)
8. [테스트 요구사항](#8-테스트-요구사항)

---

## 1. 개요

### 1.1 목적
본 문서는 HR 관리 시스템의 소프트웨어 요구사항을 상세히 정의하여, 개발팀이 시스템을 정확하게 구현할 수 있도록 기술적 명세를 제공합니다.

### 1.2 범위
- 중소기업(50~200명) 대상 웹 기반 HR 관리 시스템
- 인증, 직원 관리, 조직 관리, 근태, 휴가, 급여, 평가 등 22개 기능
- Next.js 15 + TypeScript + Turso DB 기반 풀스택 웹 애플리케이션

### 1.3 참조 문서
- [PRD.md](./PRD.md) - 제품 요구사항 정의서
- Next.js 15 공식 문서
- Drizzle ORM 공식 문서
- NextAuth.js v4 공식 문서

---

## 2. 기능 요구사항 (FR)

### 2.1 P0 기능 (필수, MVP)

#### FR-001: 사용자 인증 및 세션 관리

**요구사항 ID**: FR-001
**우선순위**: P0 (Critical)
**관련 화면**: `/login`, 전체 페이지

**상세 요구사항**:

1. **FR-001-01: Google OAuth 2.0 로그인**
   - NextAuth.js v4를 사용하여 Google OAuth 2.0 구현
   - Google Cloud Console에서 OAuth 2.0 클라이언트 ID 발급 필요
   - 승인된 리디렉션 URI: `{BASE_URL}/api/auth/callback/google`
   - 요청 스코프: `email`, `profile`
   - 로그인 성공 시 사용자 정보(email, name)를 `users` 테이블에 저장 또는 업데이트

2. **FR-001-02: 세션 관리**
   - 세션 저장소: Turso DB (database strategy)
   - 세션 만료 시간: 24시간 (maxAge: 86400초)
   - 세션 갱신: 매 요청마다 자동 갱신
   - JWT 토큰 사용 (NextAuth.js 기본 설정)

3. **FR-001-03: 역할 기반 접근 제어 (RBAC)**
   - 역할 종류: `ADMIN`, `MANAGER`, `EMPLOYEE`
   - 역할은 `users.role` 필드에 저장
   - 초기 로그인 시 기본 역할: `EMPLOYEE`
   - 관리자가 수동으로 역할 변경 (설정 페이지)

4. **FR-001-04: 권한별 라우트 보호**
   - Middleware를 사용하여 라우트 보호
   - 보호 대상 라우트:
     - `/api/*`: 모든 API 라우트 (로그인 필요)
     - `/employees/*`: ADMIN, MANAGER만 접근
     - `/departments/*`: ADMIN만 접근
     - `/settings/users`: ADMIN만 접근
   - 미인증 사용자 접근 시 `/login`으로 리디렉션
   - 권한 없는 사용자 접근 시 403 에러 페이지 표시

5. **FR-001-05: 로그아웃**
   - `signOut()` 함수 호출로 세션 종료
   - 로그아웃 후 `/login`으로 리디렉션
   - 세션 쿠키 삭제

**입력**:
- Google 계정 정보 (OAuth 2.0 플로우)

**출력**:
- 세션 토큰 (쿠키)
- 사용자 정보 (이름, 이메일, 역할)

**검증 규칙**:
- 이메일 형식 검증 (Google에서 제공)
- 세션 유효성 검증 (매 요청마다)

**에러 처리**:
- `OAuth error`: Google 인증 실패 시 에러 메시지 표시
- `Session expired`: 세션 만료 시 자동 로그아웃 및 로그인 페이지 리디렉션

---

#### FR-002: 직원 정보 관리 (CRUD)

**요구사항 ID**: FR-002
**우선순위**: P0 (Critical)
**관련 화면**: `/employees`, `/employees/[id]`, `/employees/new`

**상세 요구사항**:

1. **FR-002-01: 직원 생성 (Create)**
   - 권한: ADMIN만 가능
   - 입력 필드:
     - 필수: `name`, `email`, `hireDate`, `departmentId`, `positionId`
     - 선택: `phone`, `salary`, `annualLeave`
   - `employeeNumber` 자동 생성 (형식: `EMP-{YYYYMMDD}-{순번 4자리}`)
   - `status` 기본값: `ACTIVE`
   - 생성 시 `createdAt`, `updatedAt` 자동 설정 (DB 기본값)

2. **FR-002-02: 직원 목록 조회 (Read - List)**
   - 권한: ADMIN, MANAGER (모든 직원), EMPLOYEE (본인만)
   - 페이지네이션: 페이지당 20명
   - 정렬: `createdAt` DESC (최신순)
   - 필터링:
     - 부서별 (`departmentId`)
     - 직급별 (`positionId`)
     - 재직 상태 (`status`: ACTIVE/RESIGNED)
   - 검색:
     - 이름 부분 일치 (LIKE `%keyword%`)
     - 이메일 부분 일치
     - 직원번호 완전 일치

3. **FR-002-03: 직원 상세 조회 (Read - Detail)**
   - 권한: ADMIN, MANAGER (모든 직원), EMPLOYEE (본인만)
   - 반환 데이터:
     - 직원 기본 정보
     - 소속 부서 정보 (JOIN)
     - 직급 정보 (JOIN)
     - 최근 근태 기록 (최근 7일)
     - 휴가 사용 현황
   - EMPLOYEE 역할은 `급여` 필드 제외

4. **FR-002-04: 직원 정보 수정 (Update)**
   - 권한: ADMIN (모든 필드), MANAGER (제한적), EMPLOYEE (본인 연락처만)
   - 수정 가능 필드 (ADMIN):
     - 모든 필드 (단, `id`, `employeeNumber`, `createdAt` 제외)
   - 수정 가능 필드 (EMPLOYEE):
     - `phone` (본인만)
   - 수정 시 `updatedAt` 자동 갱신

5. **FR-002-05: 직원 삭제 (Delete - Soft Delete)**
   - 권한: ADMIN만 가능
   - 실제 삭제가 아닌 `status`를 `RESIGNED`로 변경
   - `resignationDate`를 현재 날짜로 설정
   - 삭제된 직원은 목록에서 기본적으로 숨김 (필터로 조회 가능)

**입력**:
- 직원 정보 폼 데이터

**출력**:
- 생성/수정/삭제 성공 메시지
- 직원 상세 정보 (조회 시)
- 직원 목록 (리스트 조회 시)

**검증 규칙**:
- `email`: 이메일 형식, 중복 불가 (Unique 제약조건)
- `hireDate`: 현재 날짜 이전, 필수
- `departmentId`, `positionId`: 존재하는 부서/직급 ID (Foreign Key)
- `salary`: 양수
- `annualLeave`: 0 이상

**에러 처리**:
- `Email already exists`: 이메일 중복 시
- `Department not found`: 존재하지 않는 부서 ID
- `Position not found`: 존재하지 않는 직급 ID
- `Unauthorized`: 권한 없음

---

#### FR-003: 부서 관리

**요구사항 ID**: FR-003
**우선순위**: P0 (Critical)
**관련 화면**: `/departments`

**상세 요구사항**:

1. **FR-003-01: 부서 생성**
   - 권한: ADMIN만 가능
   - 입력 필드:
     - 필수: `departmentCode`, `name`
     - 선택: `parentDepartmentId`, `managerId`
   - 계층 구조 최대 3단계
   - `departmentCode` 중복 불가 (Unique)

2. **FR-003-02: 부서 목록 조회**
   - 권한: 모든 사용자
   - 계층 구조로 반환 (트리 형태)
   - 각 부서의 직원 수 포함 (COUNT)
   - 부서장 정보 포함 (JOIN employees)

3. **FR-003-03: 부서 수정**
   - 권한: ADMIN만 가능
   - 수정 가능 필드: `name`, `parentDepartmentId`, `managerId`
   - `departmentCode`는 수정 불가

4. **FR-003-04: 부서 삭제**
   - 권한: ADMIN만 가능
   - 제약사항: 소속 직원이 1명이라도 있으면 삭제 불가
   - 하위 부서가 있으면 삭제 불가
   - 삭제 전 확인 모달 표시

**검증 규칙**:
- `departmentCode`: 영문 대문자 + 숫자, 3~10자, 중복 불가
- `parentDepartmentId`: 존재하는 부서 ID, 순환 참조 불가
- `managerId`: 존재하는 직원 ID
- 계층 깊이: 최대 3단계

**에러 처리**:
- `Department code already exists`: 부서코드 중복
- `Cannot delete department with employees`: 소속 직원 존재
- `Cannot delete department with sub-departments`: 하위 부서 존재
- `Circular reference detected`: 순환 참조

---

#### FR-004: 직급 관리

**요구사항 ID**: FR-004
**우선순위**: P0 (Critical)
**관련 화면**: `/positions`

**상세 요구사항**:

1. **FR-004-01: 직급 생성**
   - 권한: ADMIN만 가능
   - 입력 필드:
     - 필수: `positionCode`, `name`, `level`, `defaultAnnualLeave`
   - `level`: 숫자 (1~10, 낮을수록 높은 직급)
   - `defaultAnnualLeave`: 기본 연차 일수 (15일)

2. **FR-004-02: 직급 목록 조회**
   - 권한: 모든 사용자
   - 정렬: `level` ASC (높은 직급부터)
   - 각 직급의 소속 직원 수 포함

3. **FR-004-03: 직급 수정**
   - 권한: ADMIN만 가능
   - 수정 가능 필드: `name`, `level`, `defaultAnnualLeave`
   - `positionCode`는 수정 불가

4. **FR-004-04: 직급 삭제**
   - 권한: ADMIN만 가능
   - 제약사항: 소속 직원이 1명이라도 있으면 삭제 불가

**검증 규칙**:
- `positionCode`: 영문 대문자, 2~5자, 중복 불가
- `level`: 1~10 정수
- `defaultAnnualLeave`: 10~25 정수

---

### 2.2 P1 기능 (중요)

#### FR-005: 조직도 시각화

**요구사항 ID**: FR-005
**우선순위**: P1 (High)
**관련 화면**: `/organization`

**상세 요구사항**:

1. **FR-005-01: 조직도 렌더링**
   - 부서 계층 구조를 트리 형태로 시각화
   - 각 노드: 부서명, 부서장, 직원 수 표시
   - Recharts TreeMap 또는 커스텀 재귀 컴포넌트 사용
   - 반응형 디자인 (모바일에서도 확인 가능)

2. **FR-005-02: 상호작용**
   - 부서 노드 클릭 시 소속 직원 목록 표시 (사이드 패널)
   - 직원 카드 클릭 시 상세 정보 모달
   - 확대/축소 기능 (선택사항)

**출력**:
- 조직도 트리 구조 (SVG 또는 Canvas)

---

#### FR-006: 근태 관리

**요구사항 ID**: FR-006
**우선순위**: P1 (High)
**관련 화면**: `/attendance`

**상세 요구사항**:

1. **FR-006-01: 출근 체크인**
   - 권한: 모든 사용자 (본인만)
   - 당일 중복 체크인 방지
   - 체크인 시간 자동 기록 (`checkIn`: current timestamp)
   - 출근 시간 기준: 09:00
     - 09:00 이전: `PRESENT` (정상 출근)
     - 09:00 이후: `LATE` (지각)

2. **FR-006-02: 퇴근 체크아웃**
   - 권한: 모든 사용자 (본인만)
   - 퇴근 시간 자동 기록 (`checkOut`: current timestamp)
   - 퇴근 시간 기준: 18:00
     - 18:00 이후: 정상
     - 18:00 이전: `EARLY_LEAVE` (조퇴)
   - 근무 시간 자동 계산: `workHours = (checkOut - checkIn) / 3600` (시간 단위)

3. **FR-006-03: 근태 현황 조회**
   - 권한:
     - EMPLOYEE: 본인 근태만 조회
     - ADMIN, MANAGER: 전체 직원 근태 조회
   - 조회 방식:
     - 캘린더 뷰 (월별)
     - 리스트 뷰 (날짜별)
   - 통계 정보:
     - 총 출근일, 지각 횟수, 조퇴 횟수, 결근 횟수
     - 평균 근무 시간

4. **FR-006-04: 결근 자동 처리**
   - 일일 배치 작업 (서버 크론 또는 수동)
   - 어제 날짜에 체크인 기록이 없는 직원을 자동으로 `ABSENT` 처리
   - 휴가 승인된 날짜는 제외

**검증 규칙**:
- 체크인: 당일만 가능, 중복 불가
- 체크아웃: 체크인 이후에만 가능
- 과거 날짜 수정 불가 (ADMIN 제외)

**에러 처리**:
- `Already checked in today`: 중복 체크인
- `Check-in required before check-out`: 체크인 없이 체크아웃 시도

---

#### FR-007: 휴가 신청 및 승인

**요구사항 ID**: FR-007
**우선순위**: P1 (High)
**관련 화면**: `/leaves`

**상세 요구사항**:

1. **FR-007-01: 휴가 신청**
   - 권한: 모든 사용자
   - 입력 필드:
     - 필수: `leaveType`, `startDate`, `endDate`
     - 선택: `reason`
   - 휴가 종류:
     - `ANNUAL`: 연차 (1일 단위)
     - `HALF_MORNING`: 오전 반차 (0.5일)
     - `HALF_AFTERNOON`: 오후 반차 (0.5일)
     - `SICK`: 병가 (증빙 필요 없음)
     - `FAMILY`: 경조사 (증빙 필요 없음)
   - 휴가 일수 자동 계산: `days = (endDate - startDate) + 1`
   - 반차는 `startDate = endDate`, `days = 0.5`
   - 중복 신청 방지: 같은 날짜에 이미 승인된 휴가가 있으면 신청 불가

2. **FR-007-02: 휴가 승인 워크플로우**
   - 1단계: 부서장 (MANAGER) 승인
     - 신청자의 `departmentId`와 동일한 부서의 `managerId` 직원이 승인
   - 2단계: HR 관리자 (ADMIN) 최종 승인 (선택사항, 설정으로 활성화)
   - 승인 시:
     - `status`를 `APPROVED`로 변경
     - `approverId` 설정
     - `approvedAt` 설정
     - 신청자의 `annualLeave`에서 `days`만큼 차감 (연차인 경우)
   - 반려 시:
     - `status`를 `REJECTED`로 변경
     - `rejectionReason` 입력 필수

3. **FR-007-03: 휴가 현황 조회**
   - 개인:
     - 잔여 연차: `employees.annualLeave`
     - 사용 내역: 승인된 휴가 목록
     - 신청 내역: 모든 상태의 휴가 목록
   - 관리자:
     - 팀별 휴가 현황 (부서별)
     - 승인 대기 목록 (`status = PENDING`)

4. **FR-007-04: 연차 자동 부여**
   - 입사 1년 후 15일 부여
   - 입사 1년 미만: 비례 계산 (월 단위)
     - 공식: `annualLeave = 15 * (근무 월수 / 12)`
   - 매년 1월 1일 연차 리셋 (배치 작업)

**검증 규칙**:
- `startDate <= endDate`
- `startDate >= today` (과거 날짜 신청 불가)
- 연차 신청 시 잔여 연차 확인
- 중복 날짜 체크

**에러 처리**:
- `Insufficient annual leave`: 연차 부족
- `Duplicate leave request`: 중복 날짜
- `Invalid date range`: 날짜 범위 오류

---

#### FR-008: 대시보드

**요구사항 ID**: FR-008
**우선순위**: P1 (High)
**관련 화면**: `/`

**상세 요구사항**:

1. **FR-008-01: HR 관리자 대시보드**
   - 권한: ADMIN
   - 위젯:
     - 전체 직원 수 (재직/퇴사)
     - 부서별 인원 분포 (파이 차트)
     - 월별 입사/퇴사 현황 (라인 차트, 최근 12개월)
     - 휴가 승인 대기 건수 (배지)
     - 최근 활동 로그 (최근 10건)

2. **FR-008-02: 일반 직원 대시보드**
   - 권한: EMPLOYEE, MANAGER
   - 위젯:
     - 본인 근태 요약 (이번 달 출근일, 지각 횟수)
     - 잔여 연차 (큰 숫자로 강조)
     - 본인 휴가 신청 내역 (최근 5건)
     - 최근 공지사항 (최근 3건)

**출력**:
- 차트 데이터 (JSON)
- 통계 숫자

---

### 2.3 P2 기능 (부가)

#### FR-009: 급여 관리

**요구사항 ID**: FR-009
**우선순위**: P2 (Medium)
**관련 화면**: `/salaries`

**상세 요구사항**:

1. **FR-009-01: 급여 정보 입력**
   - 권한: ADMIN만 가능
   - 입력 필드: `baseSalary`, `mealAllowance`, `transportAllowance`, `tax`
   - `netSalary` 자동 계산: `baseSalary + mealAllowance + transportAllowance - tax`

2. **FR-009-02: 급여 명세서 조회**
   - 권한:
     - ADMIN: 모든 직원
     - EMPLOYEE: 본인만
   - 월별 조회 (`yearMonth`: "YYYY-MM")

3. **FR-009-03: 급여 통계**
   - 권한: ADMIN
   - 부서별 평균 급여
   - 총 인건비 (월별)

**제약사항**:
- 자동 급여 계산 미지원 (수동 입력)
- PDF 출력 기능 선택사항

---

#### FR-010: 인사 평가

**요구사항 ID**: FR-010
**우선순위**: P2 (Medium)
**관련 화면**: `/evaluations`

**상세 요구사항**:

1. **FR-010-01: 평가 생성**
   - 권한: MANAGER (부서원), ADMIN (전체)
   - 평가 항목: `performanceScore`, `attitudeScore`, `collaborationScore`, `developmentScore`
   - 점수: 1~5 (정수)
   - `totalScore` 자동 계산: 평균 점수

2. **FR-010-02: 평가 조회**
   - 권한:
     - ADMIN: 모든 평가
     - EMPLOYEE: 본인 평가만

**제약사항**:
- 360도 평가 미지원 (직속 상사만)

---

#### FR-011: 공지사항

**요구사항 ID**: FR-011
**우선순위**: P2 (Medium)
**관련 화면**: `/announcements`

**상세 요구사항**:

1. **FR-011-01: 공지 작성**
   - 권한: ADMIN만 가능
   - 입력 필드: `title`, `content`, `isPinned`
   - 마크다운 지원 (선택사항)

2. **FR-011-02: 공지 조회**
   - 권한: 모든 사용자
   - 고정 공지 상단 배치
   - 페이지네이션: 10건씩
   - 검색: 제목, 내용

---

#### FR-012: 활동 로그 (Audit Log)

**요구사항 ID**: FR-012
**우선순위**: P2 (Medium)
**관련 화면**: `/audit-logs`

**상세 요구사항**:

1. **FR-012-01: 로그 자동 기록**
   - 기록 대상:
     - 직원 정보 변경 (생성/수정/삭제)
     - 휴가 승인/반려
     - 권한 변경
     - 로그인/로그아웃
   - 로그 필드: `userId`, `action`, `target`, `details` (JSON), `ipAddress`, `createdAt`
   - Middleware 또는 Server Action에서 자동 기록

2. **FR-012-02: 로그 조회**
   - 권한: ADMIN만 가능
   - 필터: 날짜, 사용자, 액션
   - 페이지네이션: 50건씩

---

#### FR-013 ~ FR-022: 추가 기능

- **FR-013**: 권한 관리 고급 기능
- **FR-014**: 직원 검색 및 필터링
- **FR-015**: 직원 상세 프로필
- **FR-016**: 근태 통계 리포트
- **FR-017**: 휴가 캘린더
- **FR-018**: 입퇴사 관리
- **FR-019**: 직원 생일 알림
- **FR-020**: 데이터 내보내기 (Excel/CSV)
- **FR-021**: 반응형 디자인
- **FR-022**: 다크 모드

---

## 3. 비기능 요구사항 (NFR)

### 3.1 성능 요구사항

#### NFR-001: 페이지 로딩 성능
- **요구사항**: 초기 페이지 로딩 시간 3초 이내
- **측정 방법**: Lighthouse Performance Score 90 이상
- **구현 방법**:
  - Next.js 이미지 최적화 (`next/image`)
  - 코드 스플리팅 (dynamic import)
  - 서버 컴포넌트 활용

#### NFR-002: 페이지 전환 성능
- **요구사항**: 페이지 전환 시간 1초 이내
- **측정 방법**: Chrome DevTools Performance 탭
- **구현 방법**:
  - Prefetching (Next.js Link)
  - Optimistic UI 업데이트

#### NFR-003: 대용량 데이터 처리
- **요구사항**: 직원 500명 이상에서도 원활한 동작
- **구현 방법**:
  - 페이지네이션 필수
  - 인덱싱 (DB 레벨)
  - Lazy loading

### 3.2 보안 요구사항

#### NFR-004: HTTPS 적용
- **요구사항**: 모든 통신 HTTPS 암호화
- **구현 방법**: Vercel 자동 HTTPS

#### NFR-005: CSRF 방지
- **요구사항**: CSRF 토큰 검증
- **구현 방법**: NextAuth.js 기본 CSRF 방지

#### NFR-006: SQL Injection 방지
- **요구사항**: 모든 DB 쿼리 파라미터화
- **구현 방법**: Drizzle ORM 사용 (자동 방지)

#### NFR-007: XSS 방지
- **요구사항**: 사용자 입력 검증 및 이스케이프
- **구현 방법**:
  - Zod 스키마 검증
  - React 자동 이스케이프
  - DOMPurify (마크다운 사용 시)

#### NFR-008: 세션 보안
- **요구사항**: 세션 하이재킹 방지
- **구현 방법**:
  - HttpOnly 쿠키
  - Secure 쿠키 (HTTPS)
  - SameSite=Lax

### 3.3 사용성 요구사항

#### NFR-009: 반응형 디자인
- **요구사항**: 모바일, 태블릿, 데스크탑 모두 지원
- **구현 방법**: Tailwind CSS 반응형 유틸리티

#### NFR-010: 접근성 (Accessibility)
- **요구사항**: WCAG 2.1 AA 레벨 준수
- **구현 방법**:
  - Semantic HTML
  - ARIA 속성 (Radix UI 기본 지원)
  - 키보드 네비게이션

#### NFR-011: 에러 메시지
- **요구사항**: 사용자 친화적인 에러 메시지
- **구현 방법**:
  - 구체적인 에러 설명
  - 해결 방법 제시
  - Toast 알림 (shadcn/ui Sonner)

#### NFR-012: 로딩 상태
- **요구사항**: 모든 비동기 작업에 로딩 인디케이터
- **구현 방법**:
  - Skeleton 로더
  - Spinner
  - Progress bar

### 3.4 확장성 요구사항

#### NFR-013: 모듈화
- **요구사항**: 기능별 모듈 분리
- **구현 방법**:
  - 기능별 폴더 구조
  - 재사용 가능한 컴포넌트
  - Custom hooks

#### NFR-014: 데이터베이스 마이그레이션
- **요구사항**: 스키마 변경 추적 및 롤백 가능
- **구현 방법**: Drizzle Kit 마이그레이션

### 3.5 유지보수 요구사항

#### NFR-015: 코드 품질
- **요구사항**: ESLint 규칙 준수
- **구현 방법**: `npm run lint` 통과 필수

#### NFR-016: 타입 안정성
- **요구사항**: TypeScript strict mode
- **구현 방법**: `tsconfig.json` strict 옵션

---

## 4. 사용자 스토리

### 4.1 P0 사용자 스토리 (MVP)

#### Epic 1: 인증 및 권한 관리

**US-001**: Google 로그인
> **As a** 사용자
> **I want to** Google 계정으로 로그인하고 싶다
> **So that** 별도의 회원가입 없이 시스템을 사용할 수 있다

**인수 조건**:
- [ ] Google 로그인 버튼 클릭 시 OAuth 플로우 시작
- [ ] 로그인 성공 시 대시보드로 리디렉션
- [ ] 세션 쿠키 저장
- [ ] 로그인 실패 시 에러 메시지 표시

---

**US-002**: 역할별 메뉴 접근 제어
> **As a** 일반 직원
> **I want to** 내 권한에 맞는 메뉴만 보고 싶다
> **So that** 접근할 수 없는 기능에 대한 혼란을 방지할 수 있다

**인수 조건**:
- [ ] ADMIN 역할만 직원 관리 메뉴 표시
- [ ] EMPLOYEE 역할은 대시보드, 근태, 휴가 메뉴만 표시
- [ ] 권한 없는 URL 직접 접근 시 403 페이지 표시

---

#### Epic 2: 직원 관리

**US-003**: 신규 직원 등록
> **As a** HR 관리자
> **I want to** 신규 입사자를 시스템에 등록하고 싶다
> **So that** 직원 정보를 중앙에서 관리할 수 있다

**인수 조건**:
- [ ] 신규 직원 등록 폼 제공
- [ ] 필수 필드 검증 (이름, 이메일, 입사일, 부서, 직급)
- [ ] 직원번호 자동 생성
- [ ] 등록 성공 시 직원 목록 페이지로 이동
- [ ] 이메일 중복 시 에러 메시지 표시

---

**US-004**: 직원 목록 조회 및 검색
> **As a** HR 관리자
> **I want to** 전체 직원 목록을 조회하고 검색하고 싶다
> **So that** 특정 직원을 빠르게 찾을 수 있다

**인수 조건**:
- [ ] 직원 목록 테이블 표시 (이름, 이메일, 부서, 직급)
- [ ] 이름/이메일로 검색 가능
- [ ] 부서/직급 필터링 가능
- [ ] 페이지네이션 (20명씩)
- [ ] 직원 행 클릭 시 상세 페이지 이동

---

**US-005**: 직원 정보 수정
> **As a** HR 관리자
> **I want to** 직원 정보를 수정하고 싶다
> **So that** 변경된 정보를 최신으로 유지할 수 있다

**인수 조건**:
- [ ] 직원 상세 페이지에서 수정 버튼 제공
- [ ] 수정 폼 기본값으로 기존 정보 표시
- [ ] 수정 성공 시 상세 페이지로 돌아가며 변경사항 반영
- [ ] 이메일 중복 검증

---

**US-006**: 퇴사 처리
> **As a** HR 관리자
> **I want to** 퇴사한 직원을 처리하고 싶다
> **So that** 재직 직원과 구분할 수 있다

**인수 조건**:
- [ ] 직원 상세 페이지에서 퇴사 처리 버튼 제공
- [ ] 확인 모달 표시
- [ ] 퇴사 처리 시 상태를 RESIGNED로 변경
- [ ] 퇴사일 자동 설정
- [ ] 퇴사자는 기본 목록에서 숨김

---

#### Epic 3: 조직 관리

**US-007**: 부서 생성
> **As a** HR 관리자
> **I want to** 새로운 부서를 생성하고 싶다
> **So that** 조직 구조를 시스템에 반영할 수 있다

**인수 조건**:
- [ ] 부서 생성 폼 제공
- [ ] 부서코드, 부서명, 상위부서 입력
- [ ] 부서코드 중복 검증
- [ ] 생성 성공 시 부서 목록에 반영

---

**US-008**: 직급 생성
> **As a** HR 관리자
> **I want to** 새로운 직급을 생성하고 싶다
> **So that** 직급 체계를 시스템에 반영할 수 있다

**인수 조건**:
- [ ] 직급 생성 폼 제공
- [ ] 직급코드, 직급명, 레벨, 기본 연차 입력
- [ ] 직급코드 중복 검증
- [ ] 생성 성공 시 직급 목록에 반영

---

### 4.2 P1 사용자 스토리 (핵심 기능)

#### Epic 4: 조직도

**US-009**: 조직도 조회
> **As a** 사용자
> **I want to** 조직 구조를 한눈에 보고 싶다
> **So that** 우리 회사의 조직도를 파악할 수 있다

**인수 조건**:
- [ ] 부서 계층 구조를 트리 형태로 시각화
- [ ] 부서 클릭 시 소속 직원 목록 표시
- [ ] 직원 클릭 시 상세 정보 모달
- [ ] 모바일에서도 확인 가능 (반응형)

---

#### Epic 5: 근태 관리

**US-010**: 출근 체크인
> **As a** 직원
> **I want to** 출근 시 체크인하고 싶다
> **So that** 출근 시간이 자동으로 기록된다

**인수 조건**:
- [ ] 근태 페이지에 체크인 버튼 제공
- [ ] 클릭 시 현재 시간 기록
- [ ] 09:00 이후 체크인 시 "지각" 표시
- [ ] 당일 중복 체크인 방지

---

**US-011**: 퇴근 체크아웃
> **As a** 직원
> **I want to** 퇴근 시 체크아웃하고 싶다
> **So that** 퇴근 시간과 근무 시간이 자동으로 기록된다

**인수 조건**:
- [ ] 근태 페이지에 체크아웃 버튼 제공
- [ ] 클릭 시 현재 시간 기록
- [ ] 근무 시간 자동 계산 및 표시
- [ ] 체크인 없이 체크아웃 시 에러

---

**US-012**: 월별 근태 조회
> **As a** 직원
> **I want to** 내 월별 근태 기록을 조회하고 싶다
> **So that** 지각/조퇴 횟수를 확인할 수 있다

**인수 조건**:
- [ ] 월별 캘린더 뷰 제공
- [ ] 날짜별 출근/퇴근 시간 표시
- [ ] 지각/조퇴 색상으로 구분
- [ ] 통계 요약 (총 출근일, 지각 횟수)

---

#### Epic 6: 휴가 관리

**US-013**: 휴가 신청
> **As a** 직원
> **I want to** 휴가를 신청하고 싶다
> **So that** 승인을 받아 휴가를 사용할 수 있다

**인수 조건**:
- [ ] 휴가 신청 폼 제공
- [ ] 휴가 종류, 시작일, 종료일 선택
- [ ] 잔여 연차 표시
- [ ] 연차 부족 시 신청 불가
- [ ] 신청 성공 시 목록에 "대기" 상태로 표시

---

**US-014**: 휴가 승인/반려
> **As a** 부서장
> **I want to** 팀원의 휴가를 승인 또는 반려하고 싶다
> **So that** 팀 일정을 관리할 수 있다

**인수 조건**:
- [ ] 승인 대기 목록 제공
- [ ] 승인/반려 버튼 제공
- [ ] 반려 시 사유 입력 필수
- [ ] 승인 시 신청자의 연차 자동 차감
- [ ] 신청자에게 알림 (시스템 내)

---

**US-015**: 잔여 연차 조회
> **As a** 직원
> **I want to** 내 잔여 연차를 확인하고 싶다
> **So that** 휴가 계획을 세울 수 있다

**인수 조건**:
- [ ] 대시보드에 잔여 연차 표시 (큰 숫자)
- [ ] 사용 내역 표시 (날짜, 일수)
- [ ] 신청 내역 표시 (날짜, 상태)

---

#### Epic 7: 대시보드

**US-016**: HR 관리자 대시보드
> **As a** HR 관리자
> **I want to** 전체 HR 현황을 한눈에 보고 싶다
> **So that** 빠르게 의사결정할 수 있다

**인수 조건**:
- [ ] 전체 직원 수 (재직/퇴사) 카드
- [ ] 부서별 인원 분포 파이 차트
- [ ] 월별 입사/퇴사 라인 차트
- [ ] 휴가 승인 대기 건수 배지
- [ ] 최근 활동 로그 리스트

---

**US-017**: 개인 대시보드
> **As a** 직원
> **I want to** 내 근태 및 휴가 현황을 한눈에 보고 싶다
> **So that** 출근 현황과 연차를 쉽게 확인할 수 있다

**인수 조건**:
- [ ] 이번 달 출근일 카드
- [ ] 잔여 연차 카드
- [ ] 휴가 신청 내역 리스트
- [ ] 최근 공지사항 리스트

---

### 4.3 P2 사용자 스토리 (부가 기능)

#### Epic 8: 급여 관리

**US-018**: 급여 명세서 조회
> **As a** 직원
> **I want to** 내 월별 급여 명세서를 조회하고 싶다
> **So that** 급여 내역을 확인할 수 있다

**인수 조건**:
- [ ] 월별 급여 명세서 표시
- [ ] 기본급, 수당, 세금, 실수령액 표시
- [ ] PDF 다운로드 버튼 (선택사항)

---

#### Epic 9: 인사 평가

**US-019**: 인사 평가 입력
> **As a** 부서장
> **I want to** 팀원의 인사 평가를 입력하고 싶다
> **So that** 평가 결과를 기록할 수 있다

**인수 조건**:
- [ ] 평가 대상 직원 선택
- [ ] 평가 항목별 점수 입력 (1~5)
- [ ] 코멘트 입력
- [ ] 총점 자동 계산

---

#### Epic 10: 공지사항

**US-020**: 공지사항 조회
> **As a** 직원
> **I want to** 최신 공지사항을 확인하고 싶다
> **So that** 회사 소식을 놓치지 않을 수 있다

**인수 조건**:
- [ ] 공지사항 목록 표시
- [ ] 중요 공지 상단 고정
- [ ] 제목 클릭 시 상세 내용 표시
- [ ] 검색 기능

---

## 5. 화면별 상세 요구사항

### 5.1 로그인 페이지 (`/login`)

**레이아웃**:
- 중앙 정렬 카드 레이아웃
- 로고 (상단)
- 시스템 설명 (부제목)
- Google 로그인 버튼

**UI 컴포넌트**:
- `Button` (shadcn/ui)
- Google 아이콘

**상호작용**:
- Google 로그인 버튼 클릭 → OAuth 플로우 시작

**에러 처리**:
- OAuth 실패 시 Toast 알림 표시

---

### 5.2 대시보드 (`/`)

**레이아웃** (HR 관리자):
- Grid 레이아웃 (2x3)
- 상단: 통계 카드 4개 (전체 직원 수, 재직, 퇴사, 승인 대기)
- 중단: 차트 2개 (부서별 분포, 월별 입사/퇴사)
- 하단: 최근 활동 로그 테이블

**레이아웃** (일반 직원):
- Grid 레이아웃 (2x2)
- 상단: 근태 요약, 잔여 연차
- 하단: 휴가 신청 내역, 최근 공지사항

**UI 컴포넌트**:
- `Card` (shadcn/ui)
- `PieChart`, `LineChart` (Recharts)
- `Badge` (승인 대기 건수)
- `Table` (최근 활동)

---

### 5.3 직원 관리 (`/employees`)

**레이아웃**:
- 상단: 검색 바, 필터 드롭다운, 신규 등록 버튼
- 중앙: 직원 목록 테이블
- 하단: 페이지네이션

**테이블 컬럼**:
- 직원번호, 이름, 이메일, 부서, 직급, 입사일, 상태, 액션

**UI 컴포넌트**:
- `Input` (검색)
- `Select` (필터)
- `Button` (신규 등록)
- `Table` (shadcn/ui)
- `DropdownMenu` (액션: 보기, 수정, 삭제)
- `Pagination`

**상호작용**:
- 검색 입력 → 디바운스 후 API 호출
- 필터 선택 → 즉시 API 호출
- 행 클릭 → 상세 페이지 이동
- 신규 등록 버튼 → `/employees/new` 이동

---

### 5.4 직원 상세 (`/employees/[id]`)

**레이아웃**:
- 탭 레이아웃
  - 기본 정보
  - 근태 기록
  - 휴가 내역
  - 급여 정보 (ADMIN만)

**기본 정보 탭**:
- 프로필 사진, 이름, 이메일, 전화번호, 주소
- 직원번호, 입사일, 부서, 직급
- 수정/삭제 버튼 (ADMIN)

**근태 기록 탭**:
- 월별 캘린더 뷰
- 통계 (출근일, 지각 횟수)

**UI 컴포넌트**:
- `Tabs` (shadcn/ui)
- `Avatar`
- `Card`
- `Calendar` (react-day-picker)

---

### 5.5 조직도 (`/organization`)

**레이아웃**:
- 메인: 조직도 트리
- 사이드: 선택된 부서의 직원 목록

**조직도 트리**:
- 재귀 컴포넌트로 계층 구조 렌더링
- 각 노드: 부서명, 부서장, 직원 수

**UI 컴포넌트**:
- 커스텀 TreeNode 컴포넌트
- `Sheet` (사이드 패널)
- `Dialog` (직원 상세 모달)

**상호작용**:
- 부서 노드 클릭 → 사이드 패널에 직원 목록
- 직원 카드 클릭 → 상세 정보 모달

---

### 5.6 근태 관리 (`/attendance`)

**레이아웃** (일반 직원):
- 상단: 체크인/체크아웃 버튼
- 중앙: 월별 캘린더 뷰
- 하단: 통계 카드

**레이아웃** (관리자):
- 상단: 날짜 선택, 부서 필터
- 중앙: 전체 직원 근태 테이블
- 하단: 차트 (부서별 평균 근무 시간)

**UI 컴포넌트**:
- `Button` (체크인/체크아웃)
- `Calendar`
- `Table`
- `BarChart` (Recharts)
- `Card` (통계)

**상호작용**:
- 체크인 버튼 → API 호출 → 성공 시 시간 표시
- 캘린더 날짜 클릭 → 해당 날짜 근태 상세 표시

---

### 5.7 휴가 관리 (`/leaves`)

**레이아웃** (일반 직원):
- 상단: 잔여 연차 카드, 휴가 신청 버튼
- 중앙: 내 휴가 신청 내역 테이블

**레이아웃** (관리자):
- 탭: "내 휴가", "승인 대기", "전체 휴가"
- 승인 대기 탭: 승인/반려 액션 버튼

**휴가 신청 폼** (Dialog):
- 휴가 종류 선택
- 시작일/종료일 DatePicker
- 사유 Textarea
- 제출 버튼

**UI 컴포넌트**:
- `Card` (잔여 연차)
- `Dialog` (신청 폼)
- `Select` (휴가 종류)
- `DatePicker` (react-day-picker)
- `Textarea`
- `Table`
- `Button` (승인/반려)

**상호작용**:
- 휴가 신청 버튼 → Dialog 오픈
- 제출 → API 호출 → 성공 시 목록 새로고침
- 승인 버튼 → 확인 모달 → API 호출

---

### 5.8 부서 관리 (`/departments`)

**레이아웃**:
- 상단: 부서 생성 버튼
- 중앙: 부서 목록 (계층 구조)
- 각 부서 행: 부서명, 부서코드, 부서장, 직원 수, 액션

**UI 컴포넌트**:
- `Button` (생성)
- `Table` (계층 구조, 인덴트로 표현)
- `DropdownMenu` (수정/삭제)
- `Dialog` (생성/수정 폼)

**부서 폼**:
- 부서코드 Input
- 부서명 Input
- 상위부서 Select
- 부서장 Select

---

### 5.9 설정 (`/settings`)

**레이아웃**:
- 탭: "프로필", "테마", "권한 관리" (ADMIN만)

**프로필 탭**:
- 이름, 이메일 (읽기 전용)
- 전화번호 수정

**테마 탭**:
- 라디오 버튼: Light / Dark

**권한 관리 탭** (ADMIN):
- 사용자 목록
- 역할 변경 Select

**UI 컴포넌트**:
- `Tabs`
- `Input`
- `RadioGroup`
- `Select`
- `Table`

---

## 6. API 명세

### 6.1 인증 API

#### `POST /api/auth/signin`
**설명**: NextAuth.js 자동 생성
**요청**: Google OAuth 2.0 플로우
**응답**: 세션 쿠키

#### `POST /api/auth/signout`
**설명**: 로그아웃
**응답**: 세션 삭제

---

### 6.2 직원 API

#### `GET /api/employees`
**설명**: 직원 목록 조회
**권한**: ADMIN, MANAGER (전체), EMPLOYEE (본인만)
**쿼리 파라미터**:
- `page`: 페이지 번호 (기본값: 1)
- `limit`: 페이지당 개수 (기본값: 20)
- `search`: 검색 키워드 (이름/이메일)
- `departmentId`: 부서 필터
- `positionId`: 직급 필터
- `status`: 재직 상태 (ACTIVE/RESIGNED)

**응답**:
```typescript
{
  data: Employee[];
  total: number;
  page: number;
  limit: number;
}
```

---

#### `GET /api/employees/[id]`
**설명**: 직원 상세 조회
**권한**: ADMIN, MANAGER (전체), EMPLOYEE (본인만)
**응답**:
```typescript
{
  id: string;
  employeeNumber: string;
  name: string;
  email: string;
  phone: string;
  department: Department;
  position: Position;
  hireDate: string;
  status: string;
  salary: number; // ADMIN만
  annualLeave: number;
  // ...
}
```

---

#### `POST /api/employees`
**설명**: 직원 생성
**권한**: ADMIN
**요청 본문**:
```typescript
{
  name: string;
  email: string;
  phone?: string;
  departmentId: string;
  positionId: string;
  hireDate: string;
  salary?: number;
  annualLeave?: number;
}
```
**응답**: 생성된 직원 객체

---

#### `PATCH /api/employees/[id]`
**설명**: 직원 수정
**권한**: ADMIN (전체), EMPLOYEE (phone만)
**요청 본문**: 수정할 필드만 포함
**응답**: 수정된 직원 객체

---

#### `DELETE /api/employees/[id]`
**설명**: 직원 삭제 (Soft Delete)
**권한**: ADMIN
**응답**: 성공 메시지

---

### 6.3 부서 API

#### `GET /api/departments`
**설명**: 부서 목록 조회 (계층 구조)
**권한**: 모든 사용자
**응답**:
```typescript
[
  {
    id: string;
    departmentCode: string;
    name: string;
    managerId: string;
    manager?: Employee;
    employeeCount: number;
    children: Department[]; // 재귀
  }
]
```

---

#### `POST /api/departments`
**설명**: 부서 생성
**권한**: ADMIN
**요청 본문**:
```typescript
{
  departmentCode: string;
  name: string;
  parentDepartmentId?: string;
  managerId?: string;
}
```

---

#### `PATCH /api/departments/[id]`
**설명**: 부서 수정
**권한**: ADMIN

---

#### `DELETE /api/departments/[id]`
**설명**: 부서 삭제
**권한**: ADMIN
**에러**: 소속 직원 또는 하위 부서 존재 시 실패

---

### 6.4 직급 API

#### `GET /api/positions`
**설명**: 직급 목록 조회
**권한**: 모든 사용자
**응답**:
```typescript
[
  {
    id: string;
    positionCode: string;
    name: string;
    level: number;
    defaultAnnualLeave: number;
    employeeCount: number;
  }
]
```

---

#### `POST /api/positions`
**설명**: 직급 생성
**권한**: ADMIN

---

#### `PATCH /api/positions/[id]`
**설명**: 직급 수정
**권한**: ADMIN

---

#### `DELETE /api/positions/[id]`
**설명**: 직급 삭제
**권한**: ADMIN

---

### 6.5 근태 API

#### `GET /api/attendance`
**설명**: 근태 기록 조회
**권한**: ADMIN (전체), EMPLOYEE (본인만)
**쿼리 파라미터**:
- `employeeId`: 직원 ID
- `year`: 연도 (YYYY)
- `month`: 월 (1~12)

**응답**:
```typescript
[
  {
    id: string;
    employeeId: string;
    date: string;
    checkIn: string;
    checkOut: string;
    workHours: number;
    status: string; // PRESENT, LATE, EARLY_LEAVE, ABSENT
  }
]
```

---

#### `POST /api/attendance/check-in`
**설명**: 출근 체크인
**권한**: 모든 사용자 (본인만)
**요청 본문**: 없음 (employeeId는 세션에서)
**응답**: 생성된 근태 기록

---

#### `POST /api/attendance/check-out`
**설명**: 퇴근 체크아웃
**권한**: 모든 사용자 (본인만)
**응답**: 업데이트된 근태 기록 (workHours 포함)

---

### 6.6 휴가 API

#### `GET /api/leaves`
**설명**: 휴가 목록 조회
**권한**: ADMIN (전체), EMPLOYEE (본인만)
**쿼리 파라미터**:
- `employeeId`: 직원 ID
- `status`: PENDING / APPROVED / REJECTED

**응답**:
```typescript
[
  {
    id: string;
    employeeId: string;
    employee?: Employee;
    leaveType: string;
    startDate: string;
    endDate: string;
    days: number;
    reason: string;
    status: string;
    approverId?: string;
    approver?: Employee;
    approvedAt?: string;
    rejectionReason?: string;
  }
]
```

---

#### `POST /api/leaves`
**설명**: 휴가 신청
**권한**: 모든 사용자
**요청 본문**:
```typescript
{
  leaveType: string;
  startDate: string;
  endDate: string;
  reason?: string;
}
```
**응답**: 생성된 휴가 신청

---

#### `PATCH /api/leaves/[id]/approve`
**설명**: 휴가 승인
**권한**: MANAGER, ADMIN
**응답**: 업데이트된 휴가 (status: APPROVED)

---

#### `PATCH /api/leaves/[id]/reject`
**설명**: 휴가 반려
**권한**: MANAGER, ADMIN
**요청 본문**:
```typescript
{
  rejectionReason: string;
}
```

---

### 6.7 대시보드 API

#### `GET /api/dashboard/stats`
**설명**: 대시보드 통계
**권한**: 역할별 다른 데이터 반환
**응답** (ADMIN):
```typescript
{
  totalEmployees: number;
  activeEmployees: number;
  resignedEmployees: number;
  pendingLeaves: number;
  departmentDistribution: { departmentName: string; count: number }[];
  monthlyHiring: { month: string; hired: number; resigned: number }[];
  recentLogs: AuditLog[];
}
```

**응답** (EMPLOYEE):
```typescript
{
  attendanceSummary: {
    thisMonthDays: number;
    lateDays: number;
  };
  remainingLeave: number;
  recentLeaves: Leave[];
  recentAnnouncements: Announcement[];
}
```

---

### 6.8 급여 API

#### `GET /api/salaries`
**설명**: 급여 내역 조회
**권한**: ADMIN (전체), EMPLOYEE (본인만)
**쿼리 파라미터**:
- `employeeId`: 직원 ID
- `yearMonth`: YYYY-MM

---

#### `POST /api/salaries`
**설명**: 급여 정보 입력
**권한**: ADMIN

---

### 6.9 인사 평가 API

#### `GET /api/evaluations`
**설명**: 평가 조회
**권한**: ADMIN (전체), EMPLOYEE (본인만)

---

#### `POST /api/evaluations`
**설명**: 평가 생성
**권한**: MANAGER, ADMIN

---

### 6.10 공지사항 API

#### `GET /api/announcements`
**설명**: 공지사항 목록
**권한**: 모든 사용자

---

#### `POST /api/announcements`
**설명**: 공지사항 작성
**권한**: ADMIN

---

### 6.11 활동 로그 API

#### `GET /api/audit-logs`
**설명**: 활동 로그 조회
**권한**: ADMIN
**쿼리 파라미터**:
- `userId`: 사용자 ID
- `action`: 액션 타입
- `startDate`: 시작 날짜
- `endDate`: 종료 날짜

---

## 7. 제약사항

### 7.1 기술적 제약사항

#### TC-001: 데이터베이스
- **제약**: Turso (SQLite) 사용으로 일부 복잡한 쿼리 제한
- **영향**: JSON 함수 제한적, 복잡한 집계 쿼리 성능 저하 가능
- **대응**: 애플리케이션 레벨에서 데이터 처리

#### TC-002: 실시간 기능
- **제약**: WebSocket, SSE 미사용
- **영향**: 실시간 알림 불가
- **대응**: 페이지 새로고침 또는 폴링 (선택사항)

#### TC-003: 파일 업로드
- **제약**: 프로필 사진 등 파일 업로드 제한적
- **영향**: 외부 스토리지 (S3, Cloudinary) 필요
- **대응**: Phase 2 이후 추가 고려

#### TC-004: 세션 저장소
- **제약**: Turso DB를 세션 저장소로 사용
- **영향**: 동시 접속자 많을 경우 DB 부하 증가
- **대응**: Redis 마이그레이션 고려 (선택사항)

### 7.2 비즈니스 제약사항

#### BC-001: 사용자 규모
- **제약**: 중소기업 (50~200명) 대상
- **영향**: 대규모 조직에는 부적합
- **대응**: 페이지네이션, 인덱싱 최적화

#### BC-002: 급여 계산
- **제약**: 복잡한 급여 계산 로직 미지원
- **영향**: 세금 자동 계산 불가
- **대응**: 수동 입력

#### BC-003: 외부 연동
- **제약**: Slack, 급여 시스템 API 연동 제외
- **영향**: 수동으로 데이터 관리 필요
- **대응**: Phase 3 이후 고려

#### BC-004: 다국어 지원
- **제약**: 한국어만 지원
- **영향**: 글로벌 기업 사용 불가
- **대응**: i18n 라이브러리 추가 가능 (선택사항)

### 7.3 일정 제약사항

#### SC-001: 개발 기간
- **제약**: 총 4~6주
- **영향**: P2 기능 일부 제외 가능
- **대응**: MVP 우선 개발

### 7.4 데이터 제약사항

#### DC-001: 부서 계층
- **제약**: 최대 3단계
- **영향**: 복잡한 조직 구조 표현 제한
- **대응**: 비즈니스 요구사항 확인

#### DC-002: 휴가 승인
- **제약**: 단일 승인자 (부서장)
- **영향**: 다단계 승인 불가
- **대응**: Phase 2에서 2단계 승인 추가 고려

#### DC-003: 직원번호
- **제약**: `EMP-{YYYYMMDD}-{순번}` 형식
- **영향**: 날짜별 순번 관리 필요
- **대응**: 트랜잭션 처리로 동시성 제어

---

## 8. 테스트 요구사항

### 8.1 E2E 테스트 (Playwright)

#### 테스트 범위
- **P0 기능**: 100% 커버리지
- **P1 기능**: 80% 이상
- **P2 기능**: 50% 이상

#### 주요 테스트 시나리오

**TS-001: 로그인 플로우**
1. `/login` 접속
2. Google 로그인 버튼 클릭
3. OAuth 플로우 완료
4. 대시보드 리디렉션 확인
5. 세션 쿠키 확인

**TS-002: 직원 생성 플로우**
1. ADMIN으로 로그인
2. `/employees` 접속
3. "신규 등록" 버튼 클릭
4. 폼 입력 (이름, 이메일, 부서, 직급)
5. 제출
6. 목록에 신규 직원 표시 확인

**TS-003: 휴가 신청 및 승인 플로우**
1. EMPLOYEE로 로그인
2. `/leaves` 접속
3. "휴가 신청" 버튼 클릭
4. 폼 입력 (휴가 종류, 날짜)
5. 제출
6. MANAGER로 로그인
7. 승인 대기 목록에서 승인
8. EMPLOYEE 계정에서 잔여 연차 차감 확인

**TS-004: 근태 체크인/체크아웃 플로우**
1. EMPLOYEE로 로그인
2. `/attendance` 접속
3. "체크인" 버튼 클릭
4. 시간 기록 확인
5. "체크아웃" 버튼 클릭
6. 근무 시간 계산 확인

**TS-005: 권한 제어**
1. EMPLOYEE로 로그인
2. `/employees` 직접 접근 시도
3. 403 에러 또는 리디렉션 확인
4. 네비게이션 메뉴에 직원 관리 메뉴 미표시 확인

### 8.2 단위 테스트 (선택사항)

- Utility 함수 테스트
- Validation 함수 테스트 (Zod 스키마)
- 날짜 계산 함수 테스트

### 8.3 테스트 환경

- **브라우저**: Chromium, Firefox (선택)
- **DB**: 테스트 전용 Turso DB 인스턴스
- **시드 데이터**: 테스트용 샘플 데이터 (부서, 직급, 직원)

### 8.4 테스트 자동화

- **CI/CD**: GitHub Actions
- **트리거**: PR 생성 시 자동 실행
- **리포트**: Playwright HTML Report

---

## 9. 부록

### 9.1 용어 정의

- **ADMIN**: HR 관리자 역할
- **MANAGER**: 부서장 역할
- **EMPLOYEE**: 일반 직원 역할
- **MVP**: Minimum Viable Product (최소 기능 제품)
- **Soft Delete**: 실제 삭제가 아닌 상태 변경
- **RBAC**: Role-Based Access Control (역할 기반 접근 제어)

### 9.2 변경 이력

| 버전 | 날짜 | 변경 내용 | 작성자 |
|------|------|-----------|--------|
| 1.0  | 2026-02-06 | 초안 작성 | AI Assistant |

---

**문서 승인**:
- [ ] 기획팀 검토
- [ ] 개발팀 검토
- [ ] 최종 승인

**다음 단계**:
1. 데이터베이스 스키마 구현 (Drizzle ORM)
2. 인증 시스템 구축 (NextAuth.js)
3. P0 기능 개발 시작
4. E2E 테스트 작성 (Playwright)
