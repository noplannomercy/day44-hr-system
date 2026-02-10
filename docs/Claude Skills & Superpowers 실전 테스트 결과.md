# Claude Skills & Superpowers 실전 테스트 결과

**테스트 일자:** 2026-02-09
**테스트 환경:** Claude Code + Superpowers Plugin
**테스트 목적:** Skills 자동 발동 메커니즘 파악, Superpowers 각 기능 실전 검증, 기존 Knack 50 워크플로우와 결합 방안 도출

---

## 1. Skills 기본 메커니즘

### 1.1 자동 발동 (Progressive Disclosure)

Skills는 3단계로 컨텍스트에 로드됨:

| 단계 | 내용 | 토큰 비용 |
|---|---|---|
| Level 1 | 모든 스킬의 name + description 상주 | ~100 토큰/스킬 |
| Level 2 | 관련 스킬 판단 시 SKILL.md 전체 로드 | <5k 토큰 |
| Level 3 | 필요시 추가 참조 파일 로드 | 가변 |

**자동 발동 조건:** Claude가 "이미 아는 작업"은 스킬 무시, "스킬이 필요한 작업"만 로드
**명시적 호출 필요:** Claude가 이미 할 줄 아는 작업 (예: Playwright 테스트)은 `webapp-testing 사용해서`라고 명시해야 발동

### 1.2 Skills vs MCP

| 항목 | MCP | Skills |
|---|---|---|
| 연결 방식 | 항상 연결, 컨텍스트 상시 점유 | 필요할 때만 로드 |
| 토큰 비용 | 연결 시점부터 소비 | Progressive Disclosure로 절약 |
| 적합한 용도 | 외부 API 연동 (DB, 브라우저 등) | 워크플로우/방법론 주입 |

---

## 2. webapp-testing 테스트

### 2.1 테스트 1: 제약 없음

**프롬프트:**
```
webapp-testing 사용해서 login.html 테스트해줘
```

**결과:** 30개 테스트 생성, 48초, 전부 Passed → **오버킬**

### 2.2 테스트 2: 범위 제한

**프롬프트:**
```
webapp-testing 사용해서 slide1~5.html 네비게이션 핵심 테스트만 작성해줘
```

**결과:** 2개 테스트, 6초, 전부 Passed → **적절**

### 2.3 교훈

> **"핵심만"이라는 한 마디로 30개 → 2개 압축. 프롬프트 제어 > 스킬 자체**

**프롬프트 제어 패턴:**
- `핵심만` → 범위 축소
- `최대 N개` → 정확한 수량 제어
- `~만 테스트` → 특정 기능 지정

---

## 3. Superpowers 테스트

### 3.1 설치

```
/plugin marketplace add obra/superpowers-marketplace
/plugin install superpowers@superpowers-marketplace
```

### 3.2 사용 가능 명령어

| 명령어 | 용도 |
|---|---|
| `/superpowers:brainstorm` | 소크라테스식 설계 세션 |
| `/superpowers:write-plan` | 마이크로 태스크 분해 |
| `/superpowers:execute-plan` | 배치 실행 |

### 3.3 자동 발동 스킬

| 스킬 | 발동 조건 |
|---|---|
| `test-driven-development` | 구현 시작 시 |
| `systematic-debugging` | 디버깅 요청 시 |
| `subagent-driven-development` | execute-plan에서 명시 호출 시 |
| `requesting-code-review` | 태스크 사이 (subagent 모드) |
| `verification-before-completion` | 완료 선언 전 |

---

## 4. T1: brainstorm 테스트

### 4.1 목적

설계 문서만 생성하고 구현하지 않는지 확인

### 4.2 프롬프트

```
/superpowers:brainstorm 간단한 북마크 관리 CLI 앱
→ (질의응답 진행)
→ "여기서 멈춰, 구현하지 마"
```

### 4.3 결과

| 항목 | 결과 |
|---|---|
| 설계만 멈추기 | ✅ 성공 (코드 없음) |
| 질문 수 | ❌ 40개+ 과잉 |
| 설계 품질 | 간단한 CLI에 엔터프라이즈급 과잉 설계 |
| 산출물 | `docs/plans/` 설계 문서 |

### 4.4 개선 프롬프트

```
/superpowers:brainstorm 간단한 북마크 관리 CLI 앱. 질문은 5개 이내로 핵심만, 나머지는 네가 판단해
```

### 4.5 결론

- brainstorm 단독 사용 시 과잉 질문 → 제약 필수
- 기존 Clarify #1이 더 효율적

---

## 5. T2: write-plan 테스트

### 5.1 목적

brainstorm 설계 문서 기반으로 마이크로 태스크 분해 품질 확인

### 5.2 프롬프트

```
/superpowers:write-plan
→ (T1 설계 문서 기반으로 자동 진행)
```

### 5.3 결과

- **16개 태스크** 생성
- 각 태스크에 **전체 코드 포함** (복붙 가이드)
- TDD RED-GREEN 사이클 명시
- CLI 레이어 테스트 부재 (수동 테스트만)

### 5.4 결론

- write-plan = 코드 복붙 가이드 스타일
- IMPLEMENTATION.md (코드 없이 요구사항만)가 더 효과적

---

## 6. T3: execute-plan 테스트 (코드 있는 plan)

### 6.1 목적

write-plan 산출물로 실행 시 서브에이전트/TDD/코드리뷰 동작 확인

### 6.2 프롬프트

```
/superpowers:execute-plan
→ "Task 1~4까지만 실행해줘"
```

### 6.3 결과

| 항목 | 결과 |
|---|---|
| 로드된 스킬 | `executing-plans` (서브에이전트 아님) |
| 서브에이전트 | ❌ 단일 세션 순차 실행 |
| TDD RED-GREEN | ✅ 테스트 → 실패 → 구현 → 통과 |
| 코드리뷰 | ❌ 없음 |
| 배치 체크포인트 | ✅ Task 4 완료 후 멈춤 |
| 소요 시간 | ~5분 17초 (Task 1~4) |
| 코드 작성 방식 | **plan 코드 복붙** |

### 6.4 결론

- executing-plans = **plan 복붙 머신** (코드가 plan에 있으면)
- 정률님 방식 대비 큰 이점 없음

---

## 7. T3.5: subagent-driven-development 테스트

### 7.1 목적

진짜 서브에이전트 디스패치 + 2단계 코드리뷰 동작 확인

### 7.2 프롬프트

```
/superpowers:execute-plan subagent-driven-development 모드로 Task 5~6 실행해줘
```

### 7.3 결과 (Task 5: BookmarkRepository)

```
1. Task(Implement Task 5)       → 구현     (2m 16s, 28.9k tokens)
2. Task(Spec compliance review) → 스펙리뷰  (3m 9s, 23.3k tokens)
3. Task(Code quality review)    → 품질리뷰  (3m 46s, 26.5k tokens)
4. Task(Fix critical issues)    → 수정     (1m 43s, 26.7k tokens)
5. Task(Re-review)              → 재리뷰    (2m 1s, 23.9k tokens)
```

Task 5~6 완료 후 **Final code review** 추가 (3m 25s, 58.4k tokens)

### 7.4 결과 요약

| 항목 | 결과 |
|---|---|
| 서브에이전트 | ✅ 태스크마다 fresh 서브에이전트 |
| 2단계 코드리뷰 | ✅ spec compliance → code quality |
| 리뷰 후 수정 | ✅ critical issue → fix → 재리뷰 |
| 자체 개선 | ✅ whitespace trimming, transaction safety, race condition 제거 |
| 총 시간 | ~22분 (Task 2개) |
| 토큰 | 200k+ (Task 2개) |

### 7.5 결론

- 품질은 확실히 높음 (plan 넘어서 자체 개선)
- **비용/시간 5~10배** → Level 4+ 복잡한 앱에만 적합
- 간단한 앱에는 오버킬

---

## 8. T3.6: execute-plan 테스트 (코드 없는 plan) ⭐핵심

### 8.1 목적

IMPLEMENTATION.md 스타일 (코드 없이 요구사항만)로 executing-plans 돌렸을 때 Claude가 직접 코드를 잘 작성하는지 확인

### 8.2 plan 작성 스타일

```markdown
## Task 3: DB 초기화

**파일:** src/utils/db.ts

**요구사항:**
- initDatabase(dbPath?): SQLite 연결, 테이블 4개 생성
- getDatabase(): 현재 DB 반환
- closeDatabase(): 연결 종료
- PRAGMA foreign_keys = ON
- bookmarks: id, title, url(UNIQUE), type(CHECK url/file), folder_id(FK), description, created_at, updated_at

**테스트:** initDatabase 후 테이블 4개 존재, foreign_keys 활성화

**검증:** npm test 통과, 커밋
```

### 8.3 프롬프트

```
/superpowers:execute-plan subagent-driven-development 모드로 plan.md의 Task 1~4 실행해줘
```

(Claude가 자체 판단으로 executing-plans를 선택 — 순차 의존성이므로 서브에이전트 불필요)

### 8.4 결과 비교

| 항목 | 코드 있는 plan | 코드 없는 plan |
|---|---|---|
| Task 1~3 시간 | ~5분 17초 (Task 1~4) | **3분 46초 (Task 1~3)** |
| TDD RED-GREEN | ✅ | ✅ |
| 테스트 수 | 13개 (Task 1~4) | **19개 (Task 1~3만으로!)** |
| 자체 판단 | 거의 없음 | ✅ JSDoc, Object.setPrototypeOf 등 |
| 배치 체크포인트 | Task 4까지 한번에 | **Task 3에서 멈추고 피드백 대기** |
| 코드 작성 | plan 복붙 | **Claude 자체 설계 + 작성** |

### 8.5 핵심 발견

> **코드 없는 plan이 더 좋다.**
> Claude가 직접 설계하니까 테스트 더 많이 쓰고, 자체 보완함.
> = Level 2.5 전략 재확인: "경량 프롬프트가 상세 지시보다 에러가 적다"

| 코드 있는 plan | 코드 없는 plan |
|---|---|
| Claude: "복붙하면 되겠네" | Claude: "직접 설계해야 하네" |
| → 사고 없이 기계적 실행 | → 컨텍스트 이해 후 자체 판단 |
| → plan 오류가 그대로 전파 | → 자체 보완 가능 |

---

## 9. T4: systematic-debugging 테스트

### 9.1 목적

4단계 디버깅 프로세스 (근본원인 → 패턴분석 → 가설검증 → 수정) 동작 확인

### 9.2 준비

db.ts에서 `url TEXT NOT NULL UNIQUE` → `url TEXT NOT NULL`로 변경 (UNIQUE 제거),
해당 케이스를 검증하는 테스트 추가 후 실패 유발

### 9.3 프롬프트

```
이 프로젝트에서 npm test 실패하는데 superpowers:systematic-debugging 사용해서 디버깅해줘
```

### 9.4 결과

```
Phase 1: Root Cause Investigation
├── npm test 실행 → 에러 메시지 분석
├── 테스트 코드 읽기
├── DB 스키마 확인
├── git log + git diff로 변경점 추적
└── "UNIQUE 제거됨" 근본원인 특정

Phase 2: Pattern Analysis
└── plan.md 확인 → "url(UNIQUE) 요구사항 명시" 교차검증

Phase 3: Hypothesis and Testing
└── "UNIQUE 복원하면 해결" 가설 수립

Phase 4: Implementation
├── 한 줄 수정 (url TEXT NOT NULL → url TEXT NOT NULL UNIQUE)
└── 전체 테스트 통과 확인 (20/20)
```

### 9.5 결론

| 항목 | 결과 |
|---|---|
| 4단계 프로세스 | ✅ 전부 동작 |
| 추측 수정 방지 | ✅ 증거 수집 후에만 수정 |
| git 이력 추적 | ✅ diff로 변경점 확인 |
| 실전 가치 | 복잡한 멀티파일 버그에서 진짜 빛날 것 |

---

## 10. 실전 적용 가이드

### 10.1 기존 워크플로우 + Superpowers 결합

```
[기존 - 유지]
SRS → Clarify #1 → REQUIREMENTS.md → CLAUDE.md
→ IMPLEMENTATION.md → Clarify #2

[신규 - 구현 단계만 Superpowers]
→ IMPLEMENTATION.md에 헤더 추가:
  > For Claude: REQUIRED SUB-SKILL: Use superpowers:executing-plans
→ /superpowers:execute-plan IMPLEMENTATION.md 실행해줘
→ TDD 자동 + 배치 체크포인트 + 커밋 자동

[버그 발생 시]
→ superpowers:systematic-debugging 사용해서 디버깅해줘
```

### 10.2 IMPLEMENTATION.md 작성 원칙 (확정)

```
❌ 코드 포함, 복붙 가이드 스타일
✅ 요구사항 + 인터페이스 + 테스트 케이스 + 검증 기준
```

**좋은 예:**
```markdown
## Phase 3: BookmarkRepository

**파일:** src/repositories/BookmarkRepository.ts

**요구사항:**
- insert, findById, findByUrl, findAll, update, delete
- 태그: insertOrGetTag, linkBookmarkTags, getBookmarkTags
- 트랜잭션으로 태그 삽입 묶기

**테스트:** insert+id, 태그연동, findById정상/null, delete후null

**검증:** npm test 통과, 커밋
```

**나쁜 예:**
```markdown
## Phase 3: BookmarkRepository

```typescript
export class BookmarkRepository {
  insert(data: { title: string; url: string; ... }): number {
    const db = getDatabase();
    const stmt = db.prepare(`INSERT INTO bookmarks ...`);
    // ... 전체 코드 100줄
  }
}
`` `
```

### 10.3 적용할 것 / 적용 안 할 것

**✅ 적용:**

| 기능 | 적용 시점 | 프롬프트 |
|---|---|---|
| executing-plans | 구현 단계 | `/superpowers:execute-plan IMPLEMENTATION.md 실행해줘` |
| systematic-debugging | 버그 발생 시 | `superpowers:systematic-debugging 사용해서 디버깅해줘` |
| webapp-testing | E2E 테스트 | `webapp-testing 사용해서 [파일] 핵심 테스트만 작성해줘` |

**❌ 적용 안 함:**

| 기능 | 이유 |
|---|---|
| brainstorm | 과잉 질문, Clarify #1이 더 효율적 |
| write-plan | 코드 복붙 가이드, IMPLEMENTATION.md가 더 좋음 |
| subagent-driven (전면 사용) | 토큰 비용 5~10배, Level 4+ 복잡한 앱에만 선택적 사용 |

### 10.4 프롬프트 제어 필수 패턴

| 상황 | 제약 프롬프트 |
|---|---|
| 테스트 범위 제한 | `핵심만`, `최대 N개` |
| 실행 범위 제한 | `Task N~M까지만 실행해줘` |
| 설계만 원할 때 | `구현하지 마, 설계문서까지만` |
| 질문 제한 | `질문은 5개 이내로 핵심만, 나머지는 네가 판단해` |
| 디버깅 | `superpowers:systematic-debugging 사용해서 디버깅해줘` |
| 서브에이전트 강제 | `subagent-driven-development 모드로 실행해줘` |

---

## 11. 미진행 테스트

| 테스트 | 상태 | 비고 |
|---|---|---|
| T5: subagent 심화 | 스킵 | T3.5에서 충분히 확인 |
| T6: git worktree | 스킵 | 실전에서 자연스럽게 확인 예정 |
| T7: 워크플로우 결합 | 사실상 완료 | T3.6에서 검증됨 |
| **T8: 커스텀 스킬 작성** | **미진행** | **가장 가치 높음, 다음 세션에서 진행** |

### T8 계획: Knack 50 워크플로우 커스텀 스킬

writing-skills 스킬을 사용해서 기존 워크플로우를 커스텀 스킬로 변환:
```
SRS → Clarify #1 → REQUIREMENTS.md → CLAUDE.md
→ IMPLEMENTATION.md → Clarify #2 → execute-plan
```

이를 자동 발동 스킬로 만들면 매번 프롬프트 없이 워크플로우 강제 가능.