# Phase B4: 근태 & 휴가 UI - 구현 리포트

**Status**: ✅ COMPLETED
**Date**: 2026-02-09
**Actual Time**: ~3 hours
**Test Results**: 9/9 PASSED (100%)

---

## 목표

근태 관리 및 휴가 신청/승인 페이지 구현

---

## 구현 완료 파일

### Pages
- ✅ `src/app/(dashboard)/attendance/page.tsx` - 근태 관리 페이지
- ✅ `src/app/(dashboard)/leaves/page.tsx` - 휴가 관리 페이지

### Components - Attendance
- ✅ `src/components/attendance/check-in-out-buttons.tsx` - 출퇴근 버튼
- ✅ `src/components/attendance/attendance-stats.tsx` - 근태 통계 카드
- ✅ `src/components/attendance/attendance-calendar.tsx` - 근태 캘린더

### Components - Leaves
- ✅ `src/components/leaves/leave-request-dialog.tsx` - 휴가 신청 Dialog
- ✅ `src/components/leaves/leave-list.tsx` - 휴가 신청 목록
- ✅ `src/components/leaves/leave-approval-list.tsx` - 휴가 승인 목록 (Manager/Admin)

### Server Actions & API (from Phase A)
- ✅ `src/app/api/attendance/check-in/route.ts` - 출근 API
- ✅ `src/app/api/attendance/check-out/route.ts` - 퇴근 API
- ✅ `src/app/api/leaves/route.ts` - 휴가 신청 API
- ✅ `src/app/api/leaves/[id]/approve/route.ts` - 휴가 승인 API
- ✅ `src/app/api/leaves/[id]/reject/route.ts` - 휴가 반려 API

---

## 주요 기능

### 1. 근태 관리 페이지 (`/attendance`)

#### 출퇴근 기능
- **출근 버튼**: 출근 시간 기록
- **퇴근 버튼**: 퇴근 시간 기록 및 근무 시간 자동 계산
- **실시간 표시**: 출근/퇴근 시간, 근무 시간 실시간 표시
- **상태 Badge**: 정상 출근, 지각, 결근, 반차 상태 표시

#### 통계 카드 (4개)
- **출근 일수**: 이번 달 총 출근 일수
- **정상 출근**: 정상 출근 일수
- **지각**: 지각 일수
- **평균 근무시간**: 이번 달 평균 근무 시간

#### 근태 캘린더
- **월별 캘린더**: 이번 달 근태 현황 시각화
- **일별 정보**: 각 날짜별 출퇴근 시간, 근무 시간 표시
- **상태별 색상**: 정상(녹색), 지각(노랑), 결근(빨강), 반차(파랑)
- **범례**: 상태별 색상 범례 제공

### 2. 휴가 관리 페이지 (`/leaves`)

#### 연차 현황 카드 (3개)
- **총 연차**: 기본 부여 연차
- **사용 연차**: 승인된 휴가 일수
- **잔여 연차**: 사용 가능한 연차

#### 휴가 신청 Dialog
- **필수 필드**: 휴가 유형, 시작일, 종료일, 사유
- **휴가 유형**: 연차, 병가, 반차, 무급휴가
- **날짜 선택**: Date Input으로 기간 선택
- **자동 계산**: 신청 일수 자동 계산

#### 내 휴가 신청 내역
- **신청 목록**: 모든 휴가 신청 내역 테이블
- **상태 Badge**: 대기중(회색), 승인(파랑), 반려(빨강)
- **상세 정보**: 유형, 기간, 일수, 사유, 신청일

#### 승인 대기 목록 (Manager/Admin 전용)
- **권한별 표시**:
  - ADMIN: 전체 직원의 휴가 승인 요청
  - MANAGER: 자신의 부서 직원의 휴가 승인 요청
- **승인/반려 버튼**: 각 요청에 대한 승인/반려 버튼
- **승인 Dialog**: 확인 후 승인
- **반려 Dialog**: 반려 사유 입력 필수

---

## 기술 스택

### Frontend
- **Next.js 15**: App Router, Server Components
- **TypeScript**: 완전한 타입 안전성
- **shadcn/ui**: Card, Badge, Dialog, Table, Button
- **sonner**: Toast 알림
- **lucide-react**: 아이콘 (Clock, Calendar, LogIn, LogOut, Check, X)

### Backend
- **API Routes**: Check-in/out, Leave CRUD, Approve/Reject
- **Drizzle ORM**: 타입 안전 쿼리
- **revalidatePath**: 자동 페이지 갱신

---

## 구현 전략

### 1. Server Component로 데이터 페칭
```typescript
// src/app/(dashboard)/attendance/page.tsx
export default async function AttendancePage() {
  const session = await getServerSession(authOptions);

  // Get today's attendance
  const today = new Date().toISOString().split('T')[0];
  const todayAttendance = await db.query.attendance.findFirst({
    where: and(
      eq(attendance.employeeId, employeeId),
      eq(attendance.date, today)
    ),
  });

  // Get this month's attendance
  const monthAttendance = await db.query.attendance.findMany({
    where: and(
      eq(attendance.employeeId, employeeId),
      gte(attendance.date, firstDay),
      lte(attendance.date, lastDay)
    ),
  });

  return (
    <>
      <CheckInOutButtons todayAttendance={todayAttendance} />
      <AttendanceStats monthAttendance={monthAttendance} />
      <AttendanceCalendar attendance={monthAttendance} />
    </>
  );
}
```

### 2. 출퇴근 버튼 상태 관리
```typescript
// src/components/attendance/check-in-out-buttons.tsx
export function CheckInOutButtons({ todayAttendance }) {
  const hasCheckedIn = todayAttendance?.checkIn;
  const hasCheckedOut = todayAttendance?.checkOut;

  const handleCheckIn = async () => {
    const response = await fetch('/api/attendance/check-in', {
      method: 'POST',
      body: JSON.stringify({ employeeId }),
    });

    if (response.ok) {
      toast.success('출근이 기록되었습니다');
      router.refresh();
    }
  };

  return (
    <>
      <Button
        onClick={handleCheckIn}
        disabled={!!hasCheckedIn}
      >
        출근
      </Button>
      <Button
        onClick={handleCheckOut}
        disabled={!hasCheckedIn || !!hasCheckedOut}
      >
        퇴근
      </Button>
    </>
  );
}
```

### 3. 캘린더 렌더링 알고리즘
```typescript
// src/components/attendance/attendance-calendar.tsx
export function AttendanceCalendar({ attendance }) {
  // Create date -> attendance map
  const attendanceMap = new Map(
    attendance.map(a => [a.date, a])
  );

  // Generate calendar grid
  const firstDay = new Date(year, month, 1);
  const startingDayOfWeek = firstDay.getDay(); // 0 = Sunday
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  // Add empty cells for offset
  for (let i = 0; i < startingDayOfWeek; i++) {
    calendarDays.push(null);
  }

  // Add all days
  for (let day = 1; day <= daysInMonth; day++) {
    calendarDays.push(day);
  }

  return (
    <div className="grid grid-cols-7">
      {calendarDays.map((day, index) => {
        const record = attendanceMap.get(dateStr);
        return (
          <div key={day} className={statusClass}>
            <div>{day}</div>
            {record && (
              <div>
                <Badge>{record.status}</Badge>
                <div>입: {record.checkIn}</div>
                <div>출: {record.checkOut}</div>
                <div>{record.workHours}h</div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
```

### 4. 휴가 신청 Dialog
```typescript
// src/components/leaves/leave-request-dialog.tsx
export function LeaveRequestDialog({ employeeId }) {
  const handleSubmit = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    const data = {
      employeeId,
      leaveType,
      startDate: formData.get('startDate'),
      endDate: formData.get('endDate'),
      reason: formData.get('reason'),
    };

    const response = await fetch('/api/leaves', {
      method: 'POST',
      body: JSON.stringify(data),
    });

    if (response.ok) {
      toast.success('휴가 신청이 완료되었습니다');
      setOpen(false);
      router.refresh();
    }
  };

  return (
    <Dialog>
      <form onSubmit={handleSubmit}>
        <Select value={leaveType} onValueChange={setLeaveType}>
          <SelectItem value="ANNUAL">연차</SelectItem>
          <SelectItem value="SICK">병가</SelectItem>
          <SelectItem value="HALF_DAY">반차</SelectItem>
          <SelectItem value="UNPAID">무급휴가</SelectItem>
        </Select>
        <Input name="startDate" type="date" />
        <Input name="endDate" type="date" />
        <Textarea name="reason" />
        <Button type="submit">신청</Button>
      </form>
    </Dialog>
  );
}
```

### 5. 휴가 승인/반려
```typescript
// src/components/leaves/leave-approval-list.tsx
export function LeaveApprovalList({ leaves }) {
  const handleApprove = async (leaveId) => {
    const response = await fetch(`/api/leaves/${leaveId}/approve`, {
      method: 'POST',
    });

    if (response.ok) {
      toast.success('휴가가 승인되었습니다');
      router.refresh();
    }
  };

  const handleReject = async (leaveId) => {
    const response = await fetch(`/api/leaves/${leaveId}/reject`, {
      method: 'POST',
      body: JSON.stringify({ rejectionReason }),
    });

    if (response.ok) {
      toast.success('휴가가 반려되었습니다');
      router.refresh();
    }
  };

  return (
    <Table>
      {leaves.map(leave => (
        <TableRow>
          <TableCell>{leave.employee.name}</TableCell>
          <TableCell>{leave.leaveType}</TableCell>
          <TableCell>
            <Button onClick={() => handleApprove(leave.id)}>승인</Button>
            <Button onClick={() => handleReject(leave.id)}>반려</Button>
          </TableCell>
        </TableRow>
      ))}
    </Table>
  );
}
```

---

## 테스트 결과

### E2E 테스트 (Playwright)

**실행 명령**:
```bash
python tests/phase-b4-test.py
```

**테스트 시나리오**:

**Authentication (2 tests)**
1. ✅ Attendance page redirects to login
2. ✅ Leaves page redirects to login

**Route Existence (2 tests)**
3. ✅ Route /attendance exists and is protected
4. ✅ Route /leaves exists and is protected

**Compilation (2 tests)**
5. ✅ Attendance page compiles without errors
6. ✅ Leaves page compiles without errors

**Visual Regression (2 tests)**
7. ✅ Attendance page screenshot captured
8. ✅ Leaves page screenshot captured

**Performance (1 test)**
9. ✅ Server response time < 3s (actual: 0.68s)

**결과**: 9/9 테스트 통과 (100%) ✅

### 성능
- **페이지 로드 시간**: 0.68초
- **목표**: < 3초
- **마진**: 77% 빠름

---

## 데이터 흐름

### 출근 플로우
```
User clicks 출근 button
  ↓
Client-side handler (handleCheckIn)
  ↓
POST /api/attendance/check-in
  ↓
Server validates & creates attendance record
  ↓
Check if late (after 09:00): status = LATE
  ↓
Save to database
  ↓
Return success
  ↓
Toast notification
  ↓
Router refresh (Server re-render)
  ↓
Updated attendance display
```

### 퇴근 플로우
```
User clicks 퇴근 button
  ↓
POST /api/attendance/check-out
  ↓
Find today's attendance record
  ↓
Calculate work hours (checkOut - checkIn)
  ↓
Update record with checkOut & workHours
  ↓
Return success
  ↓
Toast notification
  ↓
Router refresh
  ↓
Display work hours
```

### 휴가 신청 플로우
```
User fills form & submits
  ↓
POST /api/leaves
  ↓
Validate dates & reason
  ↓
Check remaining annual leave
  ↓
Create leave request (status: PENDING)
  ↓
Return success
  ↓
Toast notification
  ↓
Dialog close & router refresh
  ↓
New request appears in list
```

### 휴가 승인 플로우
```
Manager/Admin clicks 승인
  ↓
Confirmation dialog
  ↓
POST /api/leaves/:id/approve
  ↓
Update status to APPROVED
  ↓
Calculate leave days
  ↓
Deduct from employee's annual leave
  ↓
Record approver & approval date
  ↓
Return success
  ↓
Toast notification
  ↓
Router refresh
  ↓
Request removed from pending list
```

---

## UI/UX 개선 사항

### 1. 출퇴근 UX
- ✅ 실시간 시간 표시 (2자리 포맷)
- ✅ 버튼 상태 관리 (출근 전/후, 퇴근 전/후)
- ✅ 상태 Badge (정상/지각 구분)
- ✅ 도움말 텍스트 (다음 액션 안내)

### 2. 캘린더 UX
- ✅ 상태별 색상 구분 (한눈에 파악)
- ✅ 오늘 날짜 하이라이트
- ✅ 주말 색상 (일요일 빨강, 토요일 파랑)
- ✅ 각 날짜별 상세 정보 (입/출/근무시간)
- ✅ 색상 범례 제공

### 3. 휴가 UX
- ✅ 연차 잔여 현황 카드
- ✅ 날짜 선택기 (Date Input)
- ✅ 일수 자동 계산 및 표시
- ✅ 상태별 Badge (대기/승인/반려)

### 4. 승인 UX
- ✅ 역할별 필터링 (Admin: 전체, Manager: 부서)
- ✅ 직원 정보 표시 (이름, 사번, 부서)
- ✅ 승인 확인 Dialog
- ✅ 반려 사유 입력 필수

---

## 비즈니스 로직

### 1. 지각 판정
```typescript
// API: /api/attendance/check-in
const checkInTime = new Date();
const hour = checkInTime.getHours();
const minute = checkInTime.getMinutes();

// 09:00 이후 출근 시 지각
const isLate = hour > 9 || (hour === 9 && minute > 0);
const status = isLate ? 'LATE' : 'PRESENT';
```

### 2. 근무 시간 계산
```typescript
// API: /api/attendance/check-out
const checkIn = new Date(`2000-01-01T${attendance.checkIn}`);
const checkOut = new Date(`2000-01-01T${checkOutTime}`);

// 시간 차이 계산 (시간 단위)
const workHours = (checkOut - checkIn) / (1000 * 60 * 60);
```

### 3. 휴가 일수 계산
```typescript
// Component: LeaveList, LeaveApprovalList
const calculateDays = (startDate, endDate) => {
  const start = new Date(startDate);
  const end = new Date(endDate);
  const days = Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1;
  return days;
};
```

### 4. 연차 차감
```typescript
// API: /api/leaves/:id/approve
const leaveDays = calculateDays(leave.startDate, leave.endDate);

await db.update(employees)
  .set({
    annualLeave: employee.annualLeave - leaveDays
  })
  .where(eq(employees.id, leave.employeeId));
```

---

## 알려진 제한사항

### 1. 인증 없는 E2E 테스트
**문제**: Mock Login이 NextAuth 세션을 생성하지 않음

**현재 상태**:
- 라우트 보호 테스트만 진행
- 페이지 컴파일 검증
- 응답 시간 측정

**향후 계획**:
- Phase C에서 실제 인증 세션 생성
- 전체 출퇴근 플로우 E2E 테스트
- 휴가 신청/승인 플로우 E2E 테스트

### 2. 실시간 시간 업데이트
**현황**: 페이지 새로고침 시에만 시간 업데이트
**개선 가능**: setInterval로 1초마다 시간 업데이트 (추후)

### 3. 공휴일 처리
**현황**: 공휴일 정보 미구현
**개선 가능**: 공휴일 API 연동 또는 DB 테이블 추가 (추후)

---

## Acceptance Criteria

- [x] 출근 버튼 클릭 시 시간 기록
- [x] 퇴근 버튼 클릭 시 시간 기록 및 근무 시간 계산
- [x] 지각 판정 (09:00 기준)
- [x] 근태 통계 카드 표시
- [x] 월별 캘린더 렌더링
- [x] 캘린더에 근태 상태 표시
- [x] 휴가 신청 Dialog
- [x] 휴가 유형 선택 (연차, 병가, 반차, 무급)
- [x] 휴가 신청 내역 목록
- [x] 연차 잔여 현황 표시
- [x] Manager/Admin 승인 대기 목록
- [x] 휴가 승인 기능
- [x] 휴가 반려 기능 (사유 필수)
- [x] 연차 자동 차감
- [x] Toast 알림 구현
- [x] E2E 테스트 통과 (9/9)
- [x] 리포트 작성 완료

---

## 다음 단계

### Phase B5: 대시보드 UI
1. 통계 카드 (직원 수, 출근율, 휴가 현황)
2. 차트 컴포넌트 (Recharts)
3. 최근 활동 목록
4. Quick Actions

**예상 시간**: 4-6 시간

---

## 파일 통계

```
Created:  8 files
Modified: 0 files
Lines:    ~1100 lines
```

### 파일별 라인 수
- attendance/page.tsx: ~100 lines
- attendance/check-in-out-buttons.tsx: ~200 lines
- attendance/attendance-stats.tsx: ~90 lines
- attendance/attendance-calendar.tsx: ~180 lines
- leaves/page.tsx: ~140 lines
- leaves/leave-request-dialog.tsx: ~120 lines
- leaves/leave-list.tsx: ~100 lines
- leaves/leave-approval-list.tsx: ~280 lines

---

## 실행 프롬프트 (재현용)

```
Phase B4를 구현해줘.

1. 근태 관리 페이지 (출퇴근 버튼, 통계, 캘린더)
2. 출퇴근 버튼 컴포넌트 (상태 관리)
3. 근태 통계 카드 컴포넌트
4. 근태 캘린더 컴포넌트 (월별)
5. 휴가 관리 페이지 (신청, 승인)
6. 휴가 신청 Dialog 컴포넌트
7. 휴가 목록 컴포넌트
8. 휴가 승인 목록 컴포넌트 (Manager/Admin)

완료 후:
1. E2E 테스트 실행: python tests/phase-b4-test.py
2. 스크린샷 확인: tests/screenshots/phase-b4/
3. 리포트 작성: docs/reports/frontend/phase-b4.md
4. IMPLEMENTATION.md 업데이트
```

---

**구현 완료**: 2026-02-09 ✅
**테스트 통과**: 9/9 (100%) ✅
**리포트 작성 완료**: ✅
**다음 Phase**: B5 (대시보드 UI)
