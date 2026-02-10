# Phase A3: 조직 관리 API 구현 리포트

**Status**: ✅ COMPLETED
**Date**: 2026-02-09
**Actual Time**: ~3 hours

---

## 목표

부서 및 직급 CRUD API 구현

---

## 구현 내용

### 1. 파일 생성

✅ **Zod 검증 스키마**
- `src/lib/validations/department.ts`
  - `createDepartmentSchema`: 부서 생성 검증
  - `updateDepartmentSchema`: 부서 수정 검증

- `src/lib/validations/position.ts`
  - `createPositionSchema`: 직급 생성 검증
  - `updatePositionSchema`: 직급 수정 검증

✅ **부서 API Routes**
- `src/app/api/departments/route.ts`
  - GET: 부서 목록 조회 (계층 구조 + 플랫 리스트)
  - POST: 신규 부서 생성

- `src/app/api/departments/[id]/route.ts`
  - GET: 부서 상세 조회
  - PATCH: 부서 정보 수정
  - DELETE: 부서 삭제

✅ **직급 API Routes**
- `src/app/api/positions/route.ts`
  - GET: 직급 목록 조회 (level 정렬)
  - POST: 신규 직급 생성

- `src/app/api/positions/[id]/route.ts`
  - GET: 직급 상세 조회
  - PATCH: 직급 정보 수정
  - DELETE: 직급 삭제

### 2. 주요 기능

#### 부서 계층 구조
- 트리 구조 자동 생성
- parentDepartmentId를 기준으로 재귀적 변환
- 플랫 리스트도 함께 제공 (flat 필드)

#### 순환 참조 방지
- 자기 자신을 상위 부서로 설정 불가
- 하위 부서를 상위 부서로 설정 불가

#### 삭제 시 검증
- **부서**: 소속 직원 또는 하위 부서가 있으면 삭제 불가
- **직급**: 소속 직원이 있으면 삭제 불가

#### 직급 정렬
- level 기준 오름차순 정렬
- 1 (사원) → 6 (이사) 순서

#### 직원 수 표시
- 각 부서/직급별 ACTIVE 상태 직원 수 조회
- employeeCount 필드로 제공

---

## curl 테스트 결과

### 서버 정보
- URL: http://localhost:3002
- Port: 3002

### 테스트 시나리오

#### ✅ 1. 부서 생성 (POST)
```bash
curl -X POST http://localhost:3002/api/departments \
  -H "Content-Type: application/json" \
  -H "x-test-user: {\"id\":\"test-admin\",\"email\":\"admin@test.com\",\"name\":\"Admin\",\"role\":\"ADMIN\"}" \
  -d '{"departmentCode": "FIN", "name": "재무팀"}'
```

**응답**:
```json
{
  "data": {
    "id": "d17737fe-282c-4f15-b5fa-e5b1599faa51",
    "departmentCode": "FIN",
    "name": "재무팀",
    "parentDepartmentId": null,
    "managerId": null
  },
  "message": "부서가 생성되었습니다"
}
```

#### ✅ 2. 부서 목록 조회 (GET)
```bash
curl "http://localhost:3002/api/departments" \
  -H "x-test-user: {\"id\":\"test-admin\",\"email\":\"admin@test.com\",\"name\":\"Admin\",\"role\":\"ADMIN\"}"
```

**응답**: 계층 구조 트리 + 플랫 리스트 (employeeCount 포함)

#### ✅ 3. 부서 수정 (PATCH)
```bash
curl -X PATCH "http://localhost:3002/api/departments/d17737fe-282c-4f15-b5fa-e5b1599faa51" \
  -H "Content-Type: application/json" \
  -H "x-test-user: {\"id\":\"test-admin\",\"email\":\"admin@test.com\",\"name\":\"Admin\",\"role\":\"ADMIN\"}" \
  -d '{"name": "재무관리팀"}'
```

**응답**: 수정된 부서 정보

#### ✅ 4. 직급 생성 (POST)
```bash
curl -X POST http://localhost:3002/api/positions \
  -H "Content-Type: application/json" \
  -H "x-test-user: {\"id\":\"test-admin\",\"email\":\"admin@test.com\",\"name\":\"Admin\",\"role\":\"ADMIN\"}" \
  -d '{"positionCode": "DIR", "name": "이사", "level": 6, "defaultAnnualLeave": 22}'
```

**응답**:
```json
{
  "data": {
    "id": "f4b0d0f9-d775-473d-881b-3398cdbeff6a",
    "positionCode": "DIR",
    "name": "이사",
    "level": 6,
    "defaultAnnualLeave": 22
  },
  "message": "직급이 생성되었습니다"
}
```

#### ✅ 5. 직급 목록 조회 (GET - level 정렬)
```bash
curl "http://localhost:3002/api/positions" \
  -H "x-test-user: {\"id\":\"test-admin\",\"email\":\"admin@test.com\",\"name\":\"Admin\",\"role\":\"ADMIN\"}"
```

**응답**: level 오름차순 정렬 (1 → 6), employeeCount 포함

#### ✅ 6. 소속 직원 있는 부서 삭제 시도 (에러)
```bash
curl -X DELETE "http://localhost:3002/api/departments/dept-dev" \
  -H "x-test-user: {\"id\":\"test-admin\",\"email\":\"admin@test.com\",\"name\":\"Admin\",\"role\":\"ADMIN\"}"
```

**응답**:
```json
{
  "error": "소속 직원이 있는 부서는 삭제할 수 없습니다"
}
```

#### ✅ 7. 빈 부서 삭제 (DELETE)
```bash
curl -X DELETE "http://localhost:3002/api/departments/d17737fe-282c-4f15-b5fa-e5b1599faa51" \
  -H "x-test-user: {\"id\":\"test-admin\",\"email\":\"admin@test.com\",\"name\":\"Admin\",\"role\":\"ADMIN\"}"
```

**응답**:
```json
{
  "success": true,
  "message": "부서가 삭제되었습니다"
}
```

#### ✅ 8. 소속 직원 있는 직급 삭제 시도 (에러)
```bash
curl -X DELETE "http://localhost:3002/api/positions/pos-staff" \
  -H "x-test-user: {\"id\":\"test-admin\",\"email\":\"admin@test.com\",\"name\":\"Admin\",\"role\":\"ADMIN\"}"
```

**응답**:
```json
{
  "error": "소속 직원이 있는 직급은 삭제할 수 없습니다"
}
```

#### ✅ 9. 빈 직급 삭제 (DELETE)
```bash
curl -X DELETE "http://localhost:3002/api/positions/f4b0d0f9-d775-473d-881b-3398cdbeff6a" \
  -H "x-test-user: {\"id\":\"test-admin\",\"email\":\"admin@test.com\",\"name\":\"Admin\",\"role\":\"ADMIN\"}"
```

**응답**:
```json
{
  "success": true,
  "message": "직급이 삭제되었습니다"
}
```

#### ✅ 10. 중복 코드 검증
```bash
curl -X POST http://localhost:3002/api/departments \
  -H "Content-Type: application/json" \
  -H "x-test-user: {\"id\":\"test-admin\",\"email\":\"admin@test.com\",\"name\":\"Admin\",\"role\":\"ADMIN\"}" \
  -d '{"departmentCode": "DEV", "name": "테스트부서"}'
```

**응답**:
```json
{
  "error": "이미 존재하는 부서 코드입니다"
}
```

#### ✅ 11. 권한 검증 (EMPLOYEE 역할)
```bash
curl -X POST http://localhost:3002/api/departments \
  -H "Content-Type: application/json" \
  -H "x-test-user: {\"id\":\"test-employee\",\"email\":\"employee@test.com\",\"name\":\"Employee\",\"role\":\"EMPLOYEE\"}" \
  -d '{"departmentCode": "TEST", "name": "테스트"}'
```

**응답**:
```json
{
  "error": "권한이 없습니다"
}
```

---

## 테스트 결과 요약

### 성공한 테스트 (11/11)
✅ 부서 생성
✅ 부서 목록 조회 (계층 구조)
✅ 부서 수정
✅ 직급 생성
✅ 직급 목록 조회 (level 정렬)
✅ 소속 직원 있는 부서 삭제 방지
✅ 빈 부서 삭제
✅ 소속 직원 있는 직급 삭제 방지
✅ 빈 직급 삭제
✅ 중복 코드 검증
✅ 권한 검증 (RBAC)

### 실패한 테스트
없음

---

## Acceptance Criteria 확인

- [x] 부서 CRUD API 동작
- [x] 부서 계층 구조 반환
- [x] 순환 참조 방지
- [x] 직급 CRUD API 동작
- [x] 삭제 시 소속 직원 확인
- [x] curl 테스트 모두 통과 (11/11)
- [x] 리포트 작성 완료

---

## 다음 단계

**Phase A4: 근태 관리 API**
- 근태 체크인/체크아웃 API 구현
- 근태 조회 API (월별 캘린더)
- 예상 시간: 3-4시간

---

## 실행 프롬프트

Phase A3 완료했으니 다음 단계를 진행하려면:

```
Phase A4를 구현해줘.
```
