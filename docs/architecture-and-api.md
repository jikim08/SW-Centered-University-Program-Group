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

## 화면과 역할

| 화면 | 경로 | 주요 동작 |
|---|---|---|
| 로그인·회원가입 | `/` | 역할별 로그인, 학생 계정 생성 |
| 사업 목록·상세 | `/programs`, `/programs/:id` | 사업명 검색, 모집 상태 필터, 10건 단위 페이지 이동, 참여 신청·심사 |
| 사업 등록·수정 | `/programs/new`, `/programs/:id/edit` | 담당 사업의 썸네일, 일정, 지원 유형별 한도, 교수 서명 요건 설정 |
| 지원금 신청·수정 | `/applications/new`, `/applications/:id/edit` | 승인된 사업 선택, 유형별 양식, 증빙 첨부, 임시저장 |
| 신청 목록·신청 확인 | `/applications` | 학생 본인의 신청 또는 담당 사업의 제출 신청 조회 |
| 서명 요청 목록 | `/signatures` | 배정 요청 및 처리 이력 조회, 교수 서명 이미지 관리 |
| 지급 관리 | `/payments` | 승인·지급 예정·지급 완료 신청 조회 |
| 신청 상세 | `/applications/:id` | 신청 내용, 교수 서명, 제출본, 처리 이력, 심사·지급 정보 조회 |

로그인 후 사업 목록을 엽니다. 사업 행에는 사진, 모집 마감일, 교수 서명 필요 여부가 있으며 학생 계정에는 본인의 참여 상태도 표시합니다. 신청 상세의 처리 이력은 접힌 상태로 열립니다. 제목을 선택하면 처리자·시간·버전·사유가 표시됩니다.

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
  DRAFT --> SUBMITTED: 서명 불필요
  SIGNED --> SUBMITTED: 학생 최종 제출
  SUBMITTED --> APPROVED: 담당자 승인
  SUBMITTED --> REJECTED: 사유 및 수정 요청
  REJECTED --> DRAFT: 수정 / 버전 증가
  APPROVED --> PAYMENT_SCHEDULED: 지급 예정 등록
  PAYMENT_SCHEDULED --> PAID: 실제 지급 정보 등록
```

- 참여 상태는 `PENDING → APPROVED / REJECTED`이며 `(program_id, student_id)` 고유 제약으로 학생 한 명당 같은 사업에 참여 신청을 한 번씩 받습니다.
- 마감일·종료일은 해당 날짜 **23:59:59 KST까지 유효**합니다. 사업 종료 다음 날부터 신규 작성·서명 요청·신규 제출·재제출을 차단합니다. 종료 전 최종 제출본의 심사·지급은 허용합니다. 수정 저장 자체는 종료 이후에도 가능하나 제출은 불가능합니다.
- 사업에서는 교수 서명 필요 여부와 유형별 **신청 건당 금액 상한**을 설정합니다. 동일 사업에 여러 지원금 신청서를 작성할 수 있으며, 각 신청 건에 설정한 상한을 검사합니다.
- 임시저장은 제목·사업·유형이 필요하고 나머지는 부분 저장할 수 있습니다. 서명 요청/제출 시 필수 내용·증빙·승인된 참여·현재 기준을 다시 검사합니다.
- 금액은 원 단위 정수이며 최대 1억원, 음수·소수 금액/수량을 거절합니다. 사업 한도가 더 작으면 해당 한도가 우선입니다.
- 수정 저장마다 버전이 1 증가하고 기존 서명은 무효화됩니다. 서명 요청 중에는 편집할 수 없습니다. 서명은 해당 교수·버전·이미지 파일 ID·시각을 기록합니다. 이미지 교체는 새 파일로 저장되어 과거 서명을 바꾸지 않습니다.
- 학생은 교수 서명 완료 이후 신청서 상세에서 최종 제출합니다. 서명 요건이 없는 사업은 임시저장 후 제출할 수 있습니다. 삭제는 최초 제출 이력이 없는 `DRAFT`에 한해 허용합니다.
- 지급 예정액은 신청/승인 금액 이하, 실제 지급액은 예정액 이하로 기록합니다. 실제 지급일은 처리일 이전 또는 당일로 입력합니다.

### 지원금 양식

공통 항목은 사업, 지원 유형, 신청자 정보, 제목, 목적·내용, 사용 기간, 금액, 증빙입니다. 신청자 정보는 로그인한 학생의 계정에서 불러옵니다. 서명이 필요한 사업에는 담당 교수를 지정합니다.

| 유형 | 추가 입력 | 금액·검증 |
|---|---|---|
| 회의비 | 회의명, 장소, 참석 인원, 명단, 회의 내용 | 금액 직접 입력. 쉼표 또는 줄바꿈으로 구분한 명단이 참석 인원과 일치해야 합니다. |
| 전문가활용비 | 이름, 소속, 활용 내용, 일시, 시간 | 금액 직접 입력. 활용 시간은 양수입니다. |
| 재료비 | 품목명, 수량, 단가 | 품목별 수량 × 단가의 합 |
| SW비 | 소프트웨어명, 사용 목적, 수량, 단가 | 수량 × 단가. 이용 기간은 공통 사용 기간에 입력합니다. |
| 출장비 | 출장 목적, 출장지, 교통비, 숙박비, 식비, 기타 비용·사유 | 비용 항목의 합. 기타 비용을 입력하면 사유가 필요합니다. 출장 기간은 공통 사용 기간에 입력합니다. |
| 기타 | 사용 내용, 비용 항목명, 수량, 단가 | 항목별 수량 × 단가의 합 |

계산 가능한 항목은 브라우저에서 미리 표시하고 서버가 원본 입력으로 재계산합니다. 증빙 파일은 PDF·PNG·JPEG, 교수 서명 이미지는 PNG·JPEG를 지원하며 한 파일의 크기는 최대 10MB입니다.

## 데이터 보존과 트랜잭션

| 테이블 | 책임 |
|---|---|
| users | 역할, 학생 정보, 해시 비밀번호 |
| programs / program_types | 담당자, 일정, 서명 설정, 유형별 기준 |
| program_thumbnails | 사업별 썸네일 1장, 이미지 형식과 본문 |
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

사업 썸네일은 PNG·JPEG로 최대 5MB까지 첨부합니다. 서버는 이미지 형식과 해상도를 확인하고 긴 변이 최대 640px인 썸네일을 저장합니다. 사업 정보와 이미지 등록·교체·삭제는 같은 트랜잭션으로 처리합니다. 기존 SQLite에서도 서버가 시작할 때 썸네일 테이블을 생성합니다.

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
| GET /api/programs/{id}/thumbnail | 해당 사업을 조회할 수 있는 계정에 썸네일 이미지 제공 |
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

목록 쿼리는 `q`, `status`, `page`(1부터), `size`(1~50)이며 응답은 `{items,total,page,size}`입니다. 사업 목록 화면은 `size=10`, 신청·참여 목록 화면은 `size=8`을 요청합니다. 검색과 상태 필터를 바꾸면 첫 페이지부터 표시합니다. 사업은 사업명으로, 지원금 신청은 제목·신청자명·사업명으로 검색합니다. 참여 목록의 `program_id`, 신청 목록의 `payments=true`로 조회 범위를 더 좁힐 수 있습니다.

사업 목록과 상세의 `has_thumbnail` 값이 1이면 인증된 썸네일 API로 이미지를 조회합니다. 등록·수정은 기존 JSON 요청을 지원합니다. 이미지를 함께 저장할 때는 `multipart/form-data`에서 `program`에 JSON 본문을, `thumbnail`에 이미지 파일을 보냅니다. 수정 폼에 `remove_thumbnail=true`를 보내면 이미지를 삭제하고 기본 사진을 사용합니다.

### 요청 예시

**`POST /api/auth/login`**

```json
{"email":"student@sw.ac.kr","password":"환경변수로 정한 비밀번호","role":"STUDENT"}
```

**`POST /api/programs`**

```json
{"title":"프로젝트 지원","description":"사업 소개","recruitment_end":"2027-01-15","end_date":"2027-03-15","signature_required":true,"types":[{"type":"MEETING","max_amount":300000}]}
```

**`POST /api/applications`**

```json
{"program_id":1,"type":"MEETING","title":"기획 회의비","purpose":"프로젝트 기획","used_from":"2026-12-16","used_to":"2026-12-16","amount":50000,"professor_id":2,"details":{"meeting_name":"기획회의","place":"공학관","attendee_count":2,"participants":"김학생,이학생","minutes":"기능 및 일정 결정"},"evidence_ids":["업로드에서 받은 UUID"],"version":1}
```

| 동작 | 요청 본문 예시 |
|---|---|
| 서명 요청·최종 제출 | `{"version":1}` |
| 서명 거절 | `{"version":1,"accept":false,"reason":"회의 내용을 보완해주세요"}` |
| 반려 | `{"version":1,"accept":false,"reason":"증빙 부족","correction":"영수증을 추가해주세요"}` |
| 지급 예정·실제 지급 | `{"version":1,"date":"2026-12-16","amount":45000}` |

`PUT`은 조회한 최신 버전을 보내야 하며 저장 후 새 버전을 반환합니다. 이전 화면의 버전으로 처리하면 409가 발생합니다. 지급/심사는 버전 증가 없이 상태가 달라지며, 상태 조건으로 중복 처리를 차단합니다.

[Spring Boot JDBC/DataSource](https://docs.spring.io/spring-boot/3.5/reference/data/sql.html) · [SQLite 외래키](https://www.sqlite.org/foreignkeys.html) · [공식 Maven Wrapper](https://maven.apache.org/tools/wrapper/)
