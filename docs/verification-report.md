# 구현·검증 기록 (과제 보고서용)

검증일: 2026-12-16 (Asia/Seoul). 기존 소스와 커밋이 없는 저장소에서 구현을 시작했습니다.

## AI 구현 범위

AI가 React/Vite 화면, Spring MVC REST API, SQLite 스키마, JWT·BCrypt 인증, 역할/소유권 검사, 사업과 참여 관리, 지원금 6종 양식, 서명 버전 관리, 최종 제출·반려·재제출, 심사, 지급 상태, 파일 접근 제어, 자동화 테스트, 실행/백업 스크립트, Docker/Nginx 배포 설정 및 문서를 작성했습니다.

Git 작성자는 저장소에 설정된 `jihoo <jikim08@naver.com>`을 그대로 사용했으며 AI 작성자나 Co-authored-by 트레일러를 추가하지 않았습니다. 기능·업무 규칙·화면·테스트·문서 변경을 나누어 커밋했습니다.

## 실제 검증 결과

| 항목 | 실행 결과 |
|---|---|
| Java / Node | Java 21.0.12.1 / Node 24.21.0 |
| Maven Wrapper | 공식 Wrapper로 Maven 3.9.9 부트스트랩 성공 |
| 서버 자동화 | 실제 SQLite 기반 12개 테스트 클래스, **28개 통과**, 실패·오류·건너뜀 0 |
| 실행 JAR | `./mvnw package` 성공, 약 41MB 실행 JAR 생성 |
| JAR 실제 실행 | 별도 임시 DB·18080 포트에서 시작, `/api/health` → `{"status":"UP"}` 확인 후 종료 |
| React 배포 빌드 | `npm run build` 성공 |
| Chrome 화면 검증 | **2개 통과 (4.7초)**. 세 역할 전체 흐름·반려/재제출 및 모바일 시나리오 |
| SQLite 백업 | online backup 성공, `integrity_check=ok`, 외래키 위반 0 |
| 셸 스크립트 | `bash -n scripts/dev.sh scripts/check.sh` 통과 |
| 배포 설정 | `docker compose --env-file .env.example config --quiet` 통과 |
| 실제 JCloud 배포 | 수행하지 않음. 계정/VM 접속 없이 절차와 설정만 작성 |
| Docker 이미지 | Compose 설정을 검사했으며 이미지 빌드·컨테이너 실행은 수행하지 않음 |

서버 테스트별 개수:

| 클래스 | 개수 | 검증 내용 |
|---|---:|---|
| AuthTest | 1 | 해시 저장·토큰·역할별 로그인 |
| ProgramTest | 3 | 중복 참여·담당자·마감·신청 가능 사업 |
| WorkflowTest | 3 | 정상 지급까지·서명 없는 제출 차단·서명 불필요 사업 |
| AuthorizationTest | 2 | 타 학생·다른 교수·다른 담당자·파일 권한 |
| SignatureTest | 3 | 내용 수정 시 무효화·거절·이미지 교체와 과거 서명 |
| ResubmissionTest | 2 | 반려 후 재제출·종료 이후 재제출 차단·기존 제출본 심사 |
| TransactionTest | 3 | 중복 승인/일정/지급·지급 및 서명 저장 실패 롤백 |
| AmountRulesTest | 2 | 6종 입력 규칙·서버 재계산·음수/소수 차단 |
| HttpSecurityTest | 3 | JWT 필터·권한 상승 가입 차단·잘못된 날짜 400 |
| DraftAndSnapshotTest | 3 | 삭제 제약·기준/제출본 보존·수정 실패 시 서명/버전 롤백 |
| ConcurrentProcessingTest | 1 | 동시 승인/지급 2개 중 정확히 1개 성공 |
| UploadValidationTest | 2 | 위장 파일·PDF 서명·권한·파일명 정리 |

Chrome 테스트는 실제 화면에서 새 학생 가입, 사업 등록, 참여 신청·승인, 회의비 양식·증빙, 교수 이미지 등록·서명, 학생 최종 제출, 담당자 심사·지급, 학생 지급 조회를 실행합니다. 반려 후 내용 수정·서명 무효화·재서명·재제출도 포함합니다. 모바일 390px에서 메뉴, 검색 빈 결과, API 오류 및 재시도, 페이지 가로 넘침을 검사합니다.

검증 중 발견한 파일명 정규식, 이력 INSERT 바인딩, 입력 라벨 접근성 문제는 수정 후 다시 검증했습니다. 서버 테스트의 실패 주입은 모킹 대신 SQLite 트리거를 사용합니다. 프런트 화면·스크린샷은 Chrome 실행 결과로 확인했습니다.

재현 명령은 README에 있습니다. 테스트 로그/JUnit XML은 `backend/target/surefire-reports/`, Chrome 보고서는 `frontend/playwright-report/`, 캡처는 `frontend/test-results/`에 생성되며 Git에는 포함하지 않습니다.

검증 화면: [학생 지급 완료·v2 및 과거 서명](screenshots/workflow-paid.png), [모바일 사업 목록](screenshots/mobile-programs.png).

## 중요한 가정과 후속 작업

- 한도는 유형별 신청 건당 최대 금액이며 사업 총예산/학생 누적 한도를 의미하지 않습니다.
- 원 단위 정수 금액, KST 날짜 경계, PNG/JPEG/PDF 증빙, PNG/JPEG 교수 서명을 사용합니다.
- 교수의 이미지 서명은 시스템 내부 확인이며 공인 전자서명/서명 인증 서비스가 아닙니다.
- 지급은 정보 등록과 상태 관리입니다. 실제 송금은 외부 절차로 진행합니다.
- 실제 JCloud VM의 주소·보안 그룹·HTTPS·볼륨 백업/복구를 확인하고 수업 시연용 데이터와 서명 이미지를 준비해야 합니다.
- 비밀번호 재설정, 이메일 알림, 토큰 갱신/강제 폐기, 참여 재신청, 지급 정정, DB 스키마 마이그레이션과 다중 서버 운영은 후속 범위입니다.

## 기능별 커밋 목록

보고서 기록 직전까지의 커밋입니다. 보고서 자체를 추가한 마지막 커밋은 `git log -1 --oneline`에서 확인할 수 있습니다.

```text
a54b37c feat: bootstrap SQLite schema and student JWT authentication
7b90453 feat: manage programs and approve student participation
dbe753a feat: define grant draft input and optimistic version contract
720bc2f feat: calculate and validate amounts for all six grant types
17199f4 feat: retain evidence access for historical application revisions
bd5390e feat: persist grant revisions signatures and payment records
1e5cb64 feat: enforce transactional grant submission and approval workflow
80cd69c feat: expose versioned grant review and payment REST APIs
8d4084b feat: store private files and immutable signature image references
7c094a2 feat: validate uploads and authorize evidence and signature access
6f4ef05 feat: serve authenticated downloads and professor signature profiles
03e6430 fix: sanitize uploaded filenames without invalid regular expressions
c15f69d fix: bind all application history fields correctly
db72b46 test: cover complete signed application and payment workflow
ec10c2a test: enforce application ownership and private file permissions
64b8caa test: verify signature refusal invalidation and image preservation
d03e85c test: preserve resubmission versions and enforce program end dates
7233c8a test: reject duplicate processing and roll back injected storage failures
e9230b6 feat: add authenticated frontend API and session management
c7dee26 feat: add searchable paginated list and loading error components
3114963 feat: build student registration and role based login screens
89c6843 feat: build program discovery cards and recruitment filters
9a83dba feat: let managers review student participation requests
09d7f25 feat: show program details participation status and grant limits
082f1b8 feat: add manager program editor and configurable support limits
7864762 feat: add authenticated file upload download and image components
db4c992 feat: support professor signature image registration and replacement
ffbe04b feat: add application signature request and payment list screens
10fdf65 feat: add six grant type forms with live amount calculations
21d3e4c feat: implement student draft editing and evidence attachment screen
c13c1bb feat: render applicant data and type specific grant details
41d1ee8 feat: display immutable submission snapshots and processing history
bb296ef feat: connect role specific signature review and payment actions
2dcb40d feat: show grant progress signature records and student payment status
91422cf feat: connect protected routes and role specific workspace navigation
0775baf style: add responsive black sidebar and white content workspace
8dac7ab test: verify server amount calculations and type specific validation
cab8ff8 test: exercise JWT filters registration privilege and REST validation
ff2b0d6 test: cover draft deletion immutable snapshots and failed edit rollback
3da673c test: prove concurrent approvals and payments succeed exactly once
f246db2 test: reject forged uploads and invalid signature ownership
c5c4fcb build: add official Maven wrapper for Java 21 development
920659a test: configure Chrome browser regression runner
dd1ae50 test: automate three role payment workflow and mobile error recovery
3e8b065 fix: separate accessible input names from field descriptions
1621494 fix: render workspace without external font downloads
264957d fix: list all eligible programs beyond the first discovery page
08eb1a2 fix: harden validation errors and disable unused default authentication
96fe43b build: add development verification and safe SQLite backup scripts
09c3aa2 deploy: add persistent single-instance Docker and Nginx setup
66f62a1 docs: explain local setup environment demo accounts and JCloud deployment
4933233 docs: describe transaction boundaries workflow assumptions and REST API
b185ac2 docs: add presentation walkthrough for grants signatures and payment
51c561e style: format Java sources for maintainable feature boundaries
2ad53ce fix: preserve Nginx security headers on cached frontend routes
01fe36b refactor: improve frontend readability role switching and resubmission coverage
```

## 화면 구성 보수

사용자 피드백에 따라 모든 공통 페이지 제목의 작은 주제 문구와 보조 설명을 없앴습니다. 로그인 홍보 영역·사업 목록 배너·장식용 영문 문구·번호를 제거하고, 제목·입력·목록·업무 상태가 바로 보이도록 정리했습니다. 사업 담당자·신청 번호 등 실제 데이터는 정보 영역이나 제목 옆으로 옮겼고 입력 조건·반려 사유·제출 확인 안내는 유지했습니다.

- 커밋: `237f572` — `fix: simplify page headings and remove promotional UI copy`
- 프런트엔드 빌드 성공. 기존 Chrome 업무 흐름·모바일 테스트 2개 통과 (4.8초).
- Chrome에서 로그인/회원가입 및 세 역할의 주요 화면 16개를 열어 확인. 콘솔 오류와 가로 넘침 0건, 공통 제목의 장식 문구 0건 확인.
- [수정한 로그인 화면](screenshots/login.png). 기존 모바일·지급 완료 캡처도 새 화면으로 교체했습니다.

## 확정된 로그인 시안 적용

사용자가 확정한 캠퍼스 사진 배경과 중앙 로그인 박스를 React/CSS로 적용했습니다. 제목은 녹색 헤더로, 권한 선택·입력 폼은 밝은 본문으로 나누고 두 영역 사이에 데스크톱 34px / 모바일 30px 여백을 두었습니다. 배경 사진은 로컬 자산으로 빌드에 포함하며 [출처](../frontend/src/assets/README.md)를 기록했습니다. 로그인 외 화면의 구성과 업무 API는 수정하지 않았습니다.

- `3012fd9 — feat: bundle university campus photograph for login background`
- `75c3bb4 — feat: apply approved centered campus login design`
- 프런트엔드 빌드 통과, 기존 Chrome 회귀 테스트 2개 통과 (4.6초).
- 데스크톱 1536×1024, 노트북 1440×900, 태블릿 820×1000, 모바일 390×844, 작은 모바일 320×740에서 배경 로딩·중앙 정렬·여백·가로 넘침 확인.
- 모바일 회원가입 폼 스크롤, 역할 선택, 잘못된 비밀번호 오류와 정상 로그인 확인. 콘솔 오류 0건.
- [적용된 실제 로그인 화면](screenshots/login.png).

## 모든 역할 화면의 정보 텍스트 가독성 점검

이전의 소폭 조정 후에도 신청자 정보와 목록·상세 데이터에 11~12px 글자가 남아 있어, 학생·교수·담당자의 모든 메뉴와 상세/편집 화면에서 실제 계산된 글자 크기를 조사했습니다. 전체 배율은 그대로 두고 정보값은 13~14px, 항목명·날짜·도움말은 12px로 구분했습니다. 신청자 정보값은 14px, 항목명은 12px이며 옅은 보조 문구의 대비도 보완했습니다.

- 변경 전후 비교: 페이지 제목 26px, 사업 카드 제목 19px 유지. 카드 폭 546px, 사이드바 폭 244px 및 기존 패딩 유지 (1440px 화면 기준).
- 카드 높이는 정보 문구의 줄 높이 변화로 약 4px 증가했으며, 전체 컨텐츠 확대나 배율 변경은 적용하지 않았습니다.
- 학생 6개, 교수 3개, 담당자 7개 화면을 1440/1024/390/320px에서 확인하고 6종 지원금 입력 화면도 확인: 총 88개 화면·크기 조합 통과.
- 본문 영역의 의미 있는 정보 텍스트에 12px 미만 크기가 남지 않았는지 검사. 신청자 정보·카드·페이지 제목의 겹침과 긴 학과/이메일 넘침, 품목 입력칸 잘림, 콘솔 오류 0건 확인.
- 긴 사업명이 모바일 폭을 밀어내던 최소 너비 문제와 표의 숨김 라벨이 화면 밖으로 나가던 문제를 수정했습니다. 넓은 표·품목 입력은 해당 영역 안에서만 가로 스크롤합니다.
- 프런트엔드 빌드 성공, 기존 Chrome 업무 흐름/모바일 테스트 2개 통과 (4.8초).
- [수정된 신청자 정보 — 검증용 학생 데이터](screenshots/applicant-info.png). 모바일 사업 목록과 지급 완료 캡처도 갱신했습니다.

## 지원 사업 선택 시 흰 화면 오류 수정

지원금 신청 탭의 미선택 상태에서 사업을 고르면 `Cannot read properties of undefined (reading 'map')` 예외로 화면이 비는 현상을 실제 Chrome에서 재현했습니다. 선택 전 `/auth/me` 응답이 조회 훅에 남아 있는 상태에서 사업 선택값이 먼저 바뀌어, 해당 사용자 정보를 사업 상세로 해석하고 `types.map`을 호출한 것이 원인입니다.

- 조회 상태를 URL·갱신 버전·재시도 키에 연결해, 요청이 바뀐 첫 렌더부터 이전 응답과 오류를 숨깁니다. 이전 요청의 늦은 응답도 반영하지 않습니다.
- 사업 미선택 시 상세 API를 호출하지 않고, 선택된 사업의 응답이 준비된 뒤에만 유형·교수 선택을 표시합니다. 조회 재시도 버튼이 임시저장을 실행하지 않도록 버튼 종류도 지정했습니다.
- 기존 전체 흐름은 사업 상세에서 `?program=...`으로 신청 화면에 들어가 사업이 미리 선택되어 있었으므로 이번 경로를 놓쳤습니다. `frontend/e2e/program-selection.spec.js`에 미선택→선택, 사업 변경/해제/재선택, 늦은 응답, 실패 후 재시도와 작성 내용 보존 검증 4개를 추가했습니다.
- 최종 프런트엔드 빌드 성공. 새 회귀 테스트 4개 + 기존 Chrome 시나리오 2개 = 6개 통과 (6.0초).
- 실제 백엔드에서도 지원금 6종 전환, 사업 해제·재선택, 임시저장 및 저장된 상세 화면 진입을 확인했습니다. 브라우저 예외 0건.
- 수정 커밋: `e17c61e`.

## 드롭다운 화살표 정렬 보수

상태 필터와 지원 사업·지원금 유형·담당 교수 선택란의 브라우저 기본 화살표를 공통 SVG 배경으로 교체했습니다. 오른쪽 12px 여백과 세로 중앙 정렬을 적용하고 텍스트에는 오른쪽 40px 공간을 확보했습니다.

- 실제 Chrome에서 학생·교수·담당자 화면을 1440px/390px로 점검: 20개 화면·크기 조합, 선택란 26곳 확인.
- 각 선택값 전환, 오른쪽 여백·세로 위치, 변경 전후 입력칸 너비·높이 동일 여부 확인. 브라우저 예외와 페이지 가로 넘침 0건.
- 상태 필터 및 모바일 신청서 캡처를 직접 확인했고 프런트엔드 빌드와 `git diff --check`를 통과했습니다. 점검은 모의 API로 수행하여 DB 데이터를 변경하지 않았습니다.

## 파비콘 적용

사이드바 브랜드와 같은 연녹색 배경·서류 모양의 SVG 파비콘을 추가했습니다. 기존 Lucide Layers 도형을 재사용했고 자산 설명에 라이선스를 기록했습니다. HTML에서 SVG를 참조하여 Vite가 배포용 해시 파일명으로 생성하도록 했습니다.

- 프런트엔드 빌드와 `git diff --check` 통과. 결과 HTML이 `/assets/favicon-7IZmJU27.svg`를 참조하고 해당 파일이 빌드에 포함되는 것을 확인했습니다.
- 실제 Chrome에서 프로덕션 미리보기를 열어 파비콘 HTTP 200, SVG 콘텐츠 형식, 정사각형 이미지 디코딩, 브라우저 예외 0건을 확인하고 아이콘 캡처를 직접 점검했습니다.
- JCloud 배포본에는 아직 반영하지 않았습니다. 사용자 서버에 변경 파일을 전송한 뒤 프런트엔드 컨테이너를 재빌드해야 합니다.

## 확정한 로그인 엠블럼 시안 적용

사용자가 확정한 흰색 반투명 전북대학교 영문 엠블럼을 로그인 제목의 오른쪽 배경에 적용했습니다. PC에서는 300px 크기와 오른쪽 -44px 위치를 사용하고 모바일·작은 모바일에서는 각각 258px·237px로 조정합니다. 엠블럼은 제목 영역 안에서만 표시하며 포인터 입력을 가로채지 않습니다. 학교 공식 원본 이미지는 로컬 자산으로 포함하고 출처를 기록했습니다.

추가 요청에 따라 로그인 박스의 1px 흰색 테두리를 제거하고 부드러운 그림자를 적용했습니다. 제목의 크기·두 줄 구성, 제목과 권한 선택 사이 여백 및 폼 내부 간격을 유지했습니다.

- 프런트엔드 빌드 및 `git diff --check` 통과. PC·태블릿·모바일 5개 크기(1536/1440/820/390/320px)와 작은 모바일 회원가입까지 6개 화면 확인.
- 실제 Chrome에서 엠블럼 로딩·위치·크기, 제목 두 줄 유지, 가로 넘침 없음, 세 역할 버튼 전환, 모의 로그인 오류 표시와 회원가입 폼 입력·스크롤을 확인했습니다. DB 쓰기 없이 점검했으며 브라우저 예외 0건입니다.
- 프로덕션 미리보기에서도 엠블럼·파비콘 HTTP 200, 카드 테두리 0px와 그림자를 확인했습니다. 배포용 엠블럼은 `/assets/jbnu-emblem-CXqIcd-U.png`로 생성되었습니다.
- [실제 적용된 로그인 화면](screenshots/login.png). JCloud 배포본은 변경 파일 전송 후 프런트엔드 컨테이너를 재빌드해야 반영됩니다.

## 사업 목록 화면과 페이지네이션

사업별 사진, 모집 마감일, 교수 서명 필요 여부와 학생의 참여 상태를 한 행에 표시합니다. 시연 사업 두 개의 예시 사진과 다른 사업에 쓰이는 캠퍼스 기본 이미지의 출처는 프런트엔드 자산 설명에 기록했습니다.

- Chrome에서 검색 결과 12건이 10건과 2건으로 나뉘고, 검색어 또는 모집 상태를 바꾸면 첫 페이지부터 표시되는 것을 확인했습니다. 행을 선택하면 해당 사업 상세로 이동합니다.
- 320~1360px의 일곱 화면 너비에서 가로 넘침 검사를 통과했습니다. 프런트엔드 빌드와 Chrome 자동화 테스트 7개가 모두 통과했습니다. 시험 데이터는 임시 SQLite에 생성했습니다.
