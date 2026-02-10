# Phase A5: 휴가 관리 API 구현 리포트

**작성일**: 2026-02-09
**소요 시간**: ~3시간
**상태**: ✅ COMPLETED

---

## 1. 개요

휴가 신청, 승인, 반려 API를 구현하고 curl 테스트를 통해 검증 완료.

## 2. 구현 내용

### 2.1 파일 생성

✅ **생성된 파일**:
- `src/lib/validations/leave.ts` - Zod 검증 스키마
- `src/lib/services/leave.ts` - 휴가 관련 비즈니스 로직
- `src/app/api/leaves/route.ts` - GET (목록), POST (신청)
- `src/app/api/leaves/[id]/approve/route.ts` - PATCH (승인)
- `src/app/api/leaves/[id]/reject/route.ts` - PATCH (반려)

### 2.2 주요 기능

#### 휴가 신청 (POST /api/leaves)
- 휴가 유형: ANNUAL, SICK, PERSONAL
- 휴가 일수 자동 계산 (시작일 ~ 종료일, 포함)
- 잔여 연차 검증 (ANNUAL 유형만)
- 날짜 중복 검증 (승인된 휴가와 겹치지 않도록)
- ADMIN이 대신 신청 가능 (employeeId 파라미터)

#### 휴가 승인 (PATCH /api/leaves/[id]/approve)
- 권한 검증: MANAGER, ADMIN만 가능
- 연차 자동 차감 (ANNUAL 유형만)
- 이미 처리된 휴가 재승인 방지

#### 휴가 반려 (PATCH /api/leaves/[id]/reject)
- 권한 검증: MANAGER, ADMIN만 가능
- 반려 사유 필수 입력
- 이미 처리된 휴가 재반려 방지

#### 휴가 목록 조회 (GET /api/leaves)
- 역할별 필터링:
  - EMPLOYEE: 본인 휴가만 조회
  - MANAGER/ADMIN: 전체 또는 특정 직원 휴가 조회
- 필터: employeeId, status, leaveType, startDate, endDate
- 페이지네이션: page, limit
- 직원 정보 포함 (JOIN)

### 2.3 구현 이슈 및 해결

#### 이슈 1: 날짜 타입 불일치
**문제**:
```
TypeError: value.getTime is not a function
```

**원인**:
- 스키마에서 `createdAt`, `updatedAt`, `approvedAt`은 `integer('...', { mode: 'timestamp' })` 타입
- 코드에서 `new Date().toISOString()` (문자열) 전달

**해결**:
```typescript
// 변경 전
createdAt: new Date().toISOString()

// 변경 후
createdAt: new Date()
```

Drizzle ORM이 `mode: 'timestamp'` 필드에는 Date 객체를 자동으로 Unix timestamp로 변환.

#### 이슈 2: 날짜 중복 확인 로직 오류
**문제**:
```
TypeError: value.getTime is not a function
```
`or()`, `and()` 조합에서 날짜 비교 시 오류 발생.

**해결**:
Drizzle ORM 조건 대신 JavaScript로 직접 비교:
```typescript
// 승인된 휴가 조회 후 루프로 중복 체크
for (const leave of approvedLeaves) {
  if (leave.startDate <= endDate && leave.endDate >= startDate) {
    return { overlap: true, message: '...' };
  }
}
```

#### 이슈 3: Zod 스키마 null 처리
**문제**:
```
ZodError: Invalid input: expected string, received null
```
`searchParams.get()`은 파라미터가 없을 때 `null` 반환, Zod는 `undefined` 기대.

**해결**:
```typescript
// 변경 전
employeeId: searchParams.get('employeeId')

// 변경 후
employeeId: searchParams.get('employeeId') || undefined
```

---

## 3. curl 테스트 결과

### 3.1 테스트 환경
- **서버**: http://localhost:3000
- **포트**: 3000
- **인증 방식**: `x-test-user` 헤더 (개발 환경)

### 3.2 테스트 시나리오

#### ✅ 1. 휴가 신청 (POST /api/leaves)
```bash
curl -X POST http://localhost:3000/api/leaves \
  -H "Content-Type: application/json" \
  -H "x-test-user: {\"id\":\"test-user-1\",\"role\":\"EMPLOYEE\",\"employeeId\":\"f18a3920-46ff-46fb-b6cf-84472d6e7636\"}" \
  -d '{"leaveType":"ANNUAL","startDate":"2026-02-10","endDate":"2026-02-12","reason":"가족 여행"}'
```

**결과**: ✅ SUCCESS
- 휴가 신청 생성됨
- days: 3일 (자동 계산)
- status: PENDING

#### ✅ 2. 휴가 목록 조회 (GET /api/leaves)
```bash
curl http://localhost:3000/api/leaves \
  -H "x-test-user: {\"id\":\"test-user-1\",\"role\":\"EMPLOYEE\",\"employeeId\":\"f18a3920-46ff-46fb-b6cf-84472d6e7636\"}"
```

**결과**: ✅ SUCCESS
- 본인 휴가 1건 조회
- 직원 정보 포함 (이름, 직원번호)
- 페이지네이션 정보 포함

#### ✅ 3. 휴가 승인 (PATCH /api/leaves/[id]/approve)
```bash
curl -X PATCH http://localhost:3000/api/leaves/R5r_dZlA1Z4IVeMOhnZdk/approve \
  -H "x-test-user: {\"id\":\"test-manager\",\"role\":\"MANAGER\",\"employeeId\":\"2fd908a7-37dd-410e-a606-ef2f23e3fed9\"}"
```

**결과**: ✅ SUCCESS
- status: APPROVED
- approverId: 승인자 ID 기록
- approvedAt: 승인 시각 기록

#### ✅ 4. 연차 차감 확인 (GET /api/employees/[id])
```bash
curl http://localhost:3000/api/employees/f18a3920-46ff-46fb-b6cf-84472d6e7636 \
  -H "x-test-user: {\"id\":\"test-admin\",\"role\":\"ADMIN\",\"employeeId\":\"emp-test\"}"
```

**결과**: ✅ SUCCESS
- 연차 차감 확인: 15일 → 12일 (3일 차감)

#### ✅ 5. 휴가 반려 (PATCH /api/leaves/[id]/reject)
```bash
curl -X PATCH http://localhost:3000/api/leaves/P6VCyv8EVUV7DWjEcmdpA/reject \
  -H "Content-Type: application/json" \
  -H "x-test-user: {\"id\":\"test-manager\",\"role\":\"MANAGER\",\"employeeId\":\"2fd908a7-37dd-410e-a606-ef2f23e3fed9\"}" \
  -d '{"rejectionReason":"인원 부족으로 해당 날짜 휴가 불가"}'
```

**결과**: ✅ SUCCESS
- status: REJECTED
- rejectionReason: 반려 사유 기록
- approverId: 반려자 ID 기록

#### ✅ 6. 잔여 연차 부족 시 신청 차단
```bash
curl -X POST http://localhost:3000/api/leaves \
  -H "Content-Type: application/json" \
  -H "x-test-user: {\"id\":\"test-user-1\",\"role\":\"EMPLOYEE\",\"employeeId\":\"f18a3920-46ff-46fb-b6cf-84472d6e7636\"}" \
  -d '{"leaveType":"ANNUAL","startDate":"2026-03-01","endDate":"2026-03-13","reason":"장기 휴가"}'
```

**결과**: ✅ SUCCESS (차단됨)
```json
{"error":"잔여 연차가 부족합니다 (잔여: 12일, 신청: 13일)"}
```

#### ✅ 7. 날짜 중복 시 신청 차단
```bash
curl -X POST http://localhost:3000/api/leaves \
  -H "Content-Type: application/json" \
  -H "x-test-user: {\"id\":\"test-user-1\",\"role\":\"EMPLOYEE\",\"employeeId\":\"f18a3920-46ff-46fb-b6cf-84472d6e7636\"}" \
  -d '{"leaveType":"ANNUAL","startDate":"2026-02-11","endDate":"2026-02-13","reason":"추가 휴가"}'
```

**결과**: ✅ SUCCESS (차단됨)
```json
{"error":"해당 기간에 이미 승인된 휴가가 있습니다 (2026-02-10 ~ 2026-02-12)"}
```

#### ✅ 8. 권한 검증 (EMPLOYEE 승인 시도)
```bash
curl -X PATCH http://localhost:3000/api/leaves/R5r_dZlA1Z4IVeMOhnZdk/approve \
  -H "x-test-user: {\"id\":\"test-user-1\",\"role\":\"EMPLOYEE\",\"employeeId\":\"f18a3920-46ff-46fb-b6cf-84472d6e7636\"}"
```

**결과**: ✅ SUCCESS (차단됨)
```json
{"error":"승인 권한이 없습니다"}
```

#### ✅ 9. 상태별 필터 조회 (APPROVED)
```bash
curl "http://localhost:3000/api/leaves?status=APPROVED" \
  -H "x-test-user: {\"id\":\"test-admin\",\"role\":\"ADMIN\",\"employeeId\":\"emp-test\"}"
```

**결과**: ✅ SUCCESS
- APPROVED 상태 휴가 1건 조회
- 필터 정상 작동

---

## 4. 테스트 결과 요약

| 테스트 항목 | 결과 | 비고 |
|-----------|------|------|
| 휴가 신청 | ✅ PASS | 3일 휴가, PENDING 상태 |
| 휴가 목록 조회 | ✅ PASS | 본인 휴가 1건 조회 |
| 휴가 승인 | ✅ PASS | APPROVED 상태, 승인자 기록 |
| 연차 차감 확인 | ✅ PASS | 15일 → 12일 |
| 휴가 반려 | ✅ PASS | REJECTED 상태, 반려 사유 기록 |
| 잔여 연차 부족 차단 | ✅ PASS | 에러 메시지 정상 |
| 날짜 중복 차단 | ✅ PASS | 에러 메시지 정상 |
| 권한 검증 | ✅ PASS | EMPLOYEE 승인 차단 |
| 상태별 필터 조회 | ✅ PASS | APPROVED 필터 정상 |

**전체**: 9/9 통과 (100%)

---

## 5. 주요 학습 사항

1. **Drizzle ORM timestamp 타입 처리**
   - `integer('...', { mode: 'timestamp' })` 필드에는 Date 객체 전달
   - 자동으로 Unix timestamp로 변환됨

2. **날짜 중복 검증**
   - Drizzle ORM의 복잡한 조건문보다 JavaScript 로직이 더 안정적
   - 문자열 날짜 비교 (`<=`, `>=`)로 충분

3. **Zod null 처리**
   - `searchParams.get()`의 `null` 반환값을 `undefined`로 변환 필요
   - `|| undefined` 패턴 사용

---

## 6. 다음 단계

✅ Phase A5 완료
➡️ **Phase A6: 대시보드 API** 진행 예정

---

**작성자**: Claude Sonnet 4.5
**검토 완료**: 2026-02-09
