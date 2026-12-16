# 설계 및 API

## 구조

```text
frontend/src/
  pages/        로그인, 사업, 참여 심사, 신청서, 지급 화면
  forms/        지원 유형별 입력과 화면 금액 계산
  components/   목록 상태, 파일, 제출본, 이력, 역할별 처리
  auth.jsx      탭 단위 JWT 세션
  api.js        인증 API 호출
backend/src/main/java/kr/ac/swportal/
  auth/         학생 가입, BCrypt, JWT, 보안 필터
  program/      사업, 유형별 기준, 참여 승인
  application/  작성, 버전, 서명, 제출, 심사, 지급
  file/         BLOB 저장, 이미지 검증, 권한 있는 다운로드
  common/       DB 접근 보조, 오류, 시간, 초기 데이터
```

Controller는 입력 DTO와 인증 주체를 받아 Service에 위임합니다. Service는 역할·소유권·현재 상태·업무 기한을 검사하고 `@Transactional` 경계를 구성합니다. Repository만 SQL을 실행하며, 공통 `Store`는 JDBC 바인딩·조회·페이지네이션을 돕습니다. 날짜 경계는 Asia/Seoul, 이력 시각은 UTC로 저장하고 화면에서 한국 시간으로 표시합니다.

## 상태와 규칙

```mermaid
stateDiagram-v2
  [*] --> DRAFT
  DRAFT --> SIGNATURE_REQUESTED: 서명 필요
  SIGNATURE_REQUESTED --> SIGNED: 배정 교수 서명
  SIGNATURE_REQUESTED --> SIGNATURE_REJECTED: 사유로 거절
  SIGNATURE_REJECTED --> DRAFT: 수정 저장
  SIGNATURE_REJECTED --> SIGNATURE_REQUESTED: 재요청
  SIGNED --> DRAFT: 수정 / 서명 무효화
  DRAFT --> SUBMITTED: 서명 불필요 또는 현재 유효 서명
  SIGNED --> SUBMITTED: 학생 최종 제출
  SUBMITTED --> APPROVED: 담당자 승인
  SUBMITTED --> REJECTED: 사유 및 수정 요청
  REJECTED --> DRAFT: 수정 / 버전 증가
  APPROVED --> PAYMENT_SCHEDULED: 지급 예정 등록
  PAYMENT_SCHEDULED --> PAID: 실제 지급 정보 등록
```

- 참여 상태는 `PENDING → APPROVED / REJECTED`이며 `(program_id, student_id)` 고유 제약으로 중복 신청을 차단합니다. 참여 반려 후 재신청은 이번 범위에 포함하지 않습니다.
- 마감일·종료일은 해당 날짜 **23:59:59 KST까지 유효**합니다. 사업 종료 다음 날부터 신규 작성·서명 요청·신규 제출·재제출을 차단합니다. 종료 전 최종 제출본의 심사·지급은 허용합니다. 수정 저장 자체는 종료 이후에도 가능하나 제출은 불가능합니다.
- 사업별 설정은 교수 서명 필요 여부와 유형별 **신청 건당 금액 상한**입니다. 여러 신청 건을 허용하며 학생 누적 한도·사업 총예산은 적용하지 않습니다.
- 임시저장은 제목·사업·유형이 필요하고 나머지는 부분 저장할 수 있습니다. 서명 요청/제출 시 필수 내용·증빙·승인된 참여·현재 기준을 다시 검사합니다.
- 회의비와 전문가활용비는 신청 금액을 입력합니다. 회의비는 참석 인원과 명단의 수를 검사하고, 전문가활용비는 일시와 양수 시간을 검사합니다.
- 재료비/기타는 품목별 정수 수량 × 정수 단가를 합산합니다. SW비는 수량 × 단가이며 기간은 공통 사용 기간을 이용합니다. 출장비는 교통비·숙박비·식비·기타의 합이며 기타 비용이 있으면 사유가 필요합니다. 계산 유형의 클라이언트 총액은 신뢰하지 않습니다.
- 금액은 원 단위 정수이며 최대 1억원, 음수·소수 금액/수량을 거절합니다. 사업 한도가 더 작으면 해당 한도가 우선입니다.
- 수정 저장마다 버전이 1 증가하고 기존 서명은 무효화됩니다. 서명 요청 중에는 편집할 수 없습니다. 서명은 해당 교수·버전·이미지 파일 ID·시각을 기록합니다. 이미지 교체는 새 파일로 저장되어 과거 서명을 바꾸지 않습니다.
- 최종 제출은 학생의 별도 행동입니다. 제출 이후 취소 API가 없습니다. 최초 제출 이력이 없는 `DRAFT`만 삭제할 수 있습니다.
- 지급 예정액은 신청/승인 금액 이하, 실제 지급액은 예정액 이하로 기록합니다. 실제 지급일은 미래일 수 없습니다. 예정 변경·지급 취소/정정은 이번 범위 밖입니다.

## 데이터 보존과 트랜잭션

| 테이블 | 책임 |
|---|---|
| users | 역할, 학생 정보, 해시 비밀번호 |
| programs / program_types | 담당자, 일정, 서명 설정, 유형별 기준 |
| participations | 학생의 사업 참여와 승인 결과 |
| applications | 신청서의 현재 내용·버전·상태 |
| files / professor_profiles | 파일 본문 및 교수의 현재 서명 이미지 |
| application_files / file_grants | 현재 첨부와 과거 파일 접근 연결 |
| signatures | 버전별 서명 및 무효 여부 |
| application_revisions | 최종 제출 당시 내용·증빙·서명·적용 기준 |
| application_history | 행위자, 상태 변화, 버전, 사유, 수정 요청, 지급 내역 |
| payments | 신청별 1개의 지급 예정과 실제 지급 정보 |

외래키, 상태 CHECK, 신청·서명·제출 버전·지급 고유 제약을 사용합니다. 갱신은 현재 상태와 버전을 WHERE 조건에 포함합니다. 지급 정보/서명/상태 변경 후 이력 저장이 실패하면 같은 트랜잭션의 앞선 저장도 롤백합니다. 테스트에서는 SQLite 트리거로 중간 INSERT 실패를 주입하고, 동시 요청 2개 중 정확히 1개만 성공하는지 검증합니다.

제출본은 현재 사업 설정이나 신청서 수정으로 덮어쓰지 않습니다. 파일은 현재 첨부에서 제거되어도 제출 이력에서 조회할 수 있도록 연결을 유지합니다. 파일의 URL에는 JWT를 넣지 않고 `Authorization` 헤더를 사용합니다. 다운로드는 기본 attachment, `no-store`, `nosniff`입니다. 교수 이미지 원본은 본인만 조회할 수 있고 실제 서명에 연결된 이미지는 해당 신청서 열람 권한이 있을 때만 제공됩니다.

## REST API

모든 보호 API는 `Authorization: Bearer <token>`이 필요합니다. 데이터 필드는 `snake_case`, 날짜는 `YYYY-MM-DD`, 전문가는 `YYYY-MM-DDTHH:mm`을 사용합니다. 오류 본문은 `{ "message": "설명" }`입니다. 400 입력 오류, 401 인증 실패, 403 권한 위반, 404 없음, 409 중복/상태 충돌, 413 파일 초과, 500 내부 오류로 구분합니다.

| 메서드·경로 | 용도 / 권한 |
|---|---|
| GET /api/health | 서버 상태, 공개 |
| POST /api/auth/register | 학생 가입, 공개 |
| POST /api/auth/login | 이메일·비밀번호·역할 로그인, 공개 |
| GET /api/auth/me | 현재 사용자 |
| GET /api/programs | 사업 목록, 담당자는 본인 담당만 |
| GET /api/programs/eligible | 참여 승인된 미종료 사업 전체, 학생 |
| GET /api/programs/{id} | 사업 상세, 담당자는 본인 담당만 |
| POST /api/programs | 사업 등록, 담당자 |
| PUT /api/programs/{id} | 담당 사업 수정 |
| POST /api/programs/{id}/participations | 참여 신청, 학생 |
| GET /api/participations | 담당 사업의 참여 신청 |
| POST /api/participations/{id}/decision | 참여 승인·반려, 담당자 |
| GET /api/professors | 교수 선택 목록 |
| GET /api/applications | 권한에 맞는 신청 목록 |
| POST /api/applications | 임시저장, 참여 승인 학생 |
| GET /api/applications/{id} | 내용·이력·서명·제출본·지급 상세 |
| PUT /api/applications/{id} | 수정 저장, 본인 학생 |
| DELETE /api/applications/{id}?version=N | 미제출 임시저장본 삭제 |
| POST /api/applications/{id}/request-signature | 학생 서명 요청 |
| POST /api/applications/{id}/signature | 배정 교수 서명·거절 |
| POST /api/applications/{id}/submit | 학생 최종 제출 |
| POST /api/applications/{id}/review | 담당자 승인·반려 |
| POST /api/applications/{id}/schedule | 지급 예정 등록 |
| POST /api/applications/{id}/pay | 실제 지급 기록 |
| POST /api/files | multipart `file`, `kind=EVIDENCE / SIGNATURE` |
| GET /api/files/{id} | 권한 검사 후 파일 응답 |
| GET /api/signature-profile | 교수 본인의 현재 서명 이미지 메타데이터 |

목록 쿼리: `q`, `status`, `page`(1부터), `size`(1~50). 참여 목록은 `program_id`, 신청 목록은 `payments=true`를 추가할 수 있습니다. 응답은 `{items,total,page,size}`입니다. 검색은 제목/학생 이름/사업명 등 해당 목록 필드에 적용하며, 서버에서 권한 조건과 함께 페이지네이션합니다.

### 요청 예시

```json
// POST /api/auth/login
{"email":"student@sw.ac.kr","password":"환경변수로 정한 비밀번호","role":"STUDENT"}

// POST /api/programs
{"title":"프로젝트 지원","description":"사업 소개","recruitment_end":"2027-01-15","end_date":"2027-03-15","signature_required":true,"types":[{"type":"MEETING","max_amount":300000}]}

// POST /api/applications (최초 version=1)
{"program_id":1,"type":"MEETING","title":"기획 회의비","purpose":"프로젝트 기획","used_from":"2026-12-16","used_to":"2026-12-16","amount":50000,"professor_id":2,"details":{"meeting_name":"기획회의","place":"공학관","attendee_count":2,"participants":"김학생,이학생","minutes":"기능 및 일정 결정"},"evidence_ids":["업로드에서 받은 UUID"],"version":1}

// request-signature / submit
{"version":1}
// signature
{"version":1,"accept":false,"reason":"회의 내용을 보완해주세요"}
// review (반려 시 reason, correction 모두 필수)
{"version":1,"accept":false,"reason":"증빙 부족","correction":"영수증을 추가해주세요"}
// schedule / pay
{"version":1,"date":"2026-12-16","amount":45000}
```

`PUT`은 조회한 최신 버전을 보내야 하며 저장 후 새 버전을 반환합니다. 이전 화면의 버전으로 처리하면 409가 발생합니다. 지급/심사는 버전 증가 없이 상태가 달라지며, 상태 조건으로 중복 처리를 차단합니다.

근거: [Spring Boot JDBC/DataSource](https://docs.spring.io/spring-boot/3.5/reference/data/sql.html), [SQLite 외래키](https://www.sqlite.org/foreignkeys.html), [공식 Maven Wrapper](https://maven.apache.org/tools/wrapper/).
