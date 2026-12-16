# SW지원 — SW중심대학 사업 참여 및 지원금 신청 관리

React + Vite / Spring Boot + Java 21 / SQLite / JWT로 구현한 웹서비스설계 기말 프로젝트입니다. 학생의 사업 참여, 지원금 신청, 교수 서명, 담당자 심사, 지급 정보 관리를 웹에서 처리합니다. 실제 송금 기능은 없습니다.

## 빠른 실행

필요 환경: **Java 21, Node.js 22 이상, npm, Git**. Maven은 `backend/mvnw`가 처음 실행될 때 내려받습니다. 최초 의존성 설치에는 인터넷이 필요합니다. Windows에서는 `backend/mvnw.cmd`를 사용하세요.

```bash
# 저장소 루트
cp .env.example .env
# .env의 JWT_SECRET을 아래 명령으로 생성한 값으로 교체
openssl rand -hex 32
# 시연 데이터가 필요하면 .env에 DEMO_SEED=true와 DEMO_PASSWORD를 설정
chmod +x scripts/dev.sh
./scripts/dev.sh
```

`.env`는 셸에서 읽으므로 공백·특수문자가 포함된 값은 작은따옴표로 감싸세요. 예: `DEMO_PASSWORD='본인이 정한 8자 이상 비밀번호'`. `.env`는 Git에서 제외됩니다. `.env.example`의 JWT 문자열은 예시이므로 실제 실행 전 교체하세요.

- 화면: <http://127.0.0.1:5173>
- API 상태: <http://127.0.0.1:8080/api/health>
- 종료: 실행 터미널에서 `Ctrl+C`
- Vite가 `/api`를 백엔드로 프록시하므로 개발 중 별도 CORS 설정은 필요 없습니다.

터미널을 나누어 실행할 수도 있습니다.

```bash
# 터미널 1: 루트 .env를 환경변수로 로드한 뒤 backend에서 실행
set -a; source .env; set +a
cd backend
env -u DEBUG ./mvnw spring-boot:run

# 터미널 2: 저장소 루트에서
npm ci --prefix frontend
npm run dev --prefix frontend
```

## 환경변수

| 변수 | 기본값 | 의미 |
|---|---|---|
| `JWT_SECRET` | 없음, 필수 | UTF-8 32바이트 이상 서명 키. 서버 재시작 후에도 같은 값을 유지 |
| `SQLITE_PATH` | `./swportal.db` | 백엔드 실행 디렉터리 기준 DB 경로. 상위 디렉터리는 미리 생성 |
| `PORT` | `8080` | 백엔드 포트 |
| `DEMO_SEED` | `false` | 초기 교수·담당자·학생 및 예제 사업 생성 여부 |
| `DEMO_PASSWORD` | 없음 | 초기 계정의 비밀번호, 8~64자 / BCrypt 입력 72바이트 이내 권장 |
| `API_PROXY_TARGET` | `http://127.0.0.1:8080` | Vite 개발 프록시 대상 |
| `HTTP_PORT` | `80` | Docker Compose 외부 접속 포트 |
| `E2E_DEMO_PASSWORD` | 없음 | Chrome 테스트에서 사용할 초기 교수·담당자·학생 비밀번호 |
| `E2E_BASE_URL` | `http://127.0.0.1:5173` | Chrome 테스트 대상 주소 |
| `RUN_E2E` | `false` | `scripts/check.sh`에서 브라우저 테스트도 실행할지 여부 |

JWT 유효기간은 8시간입니다. 토큰은 브라우저 탭의 `sessionStorage`에 저장하며, 로그아웃 시 삭제합니다. 자동 갱신·서버 측 토큰 폐기 기능은 현재 범위에 포함하지 않았습니다.

## SQLite 초기화와 시연 계정

서버 최초 실행 시 `backend/src/main/resources/schema.sql`로 테이블과 인덱스를 생성합니다. `CREATE TABLE IF NOT EXISTS`를 사용하므로 재시작해도 기존 데이터는 유지됩니다. 외래키는 **각 연결에서 활성화**, WAL·busy timeout을 적용하고 연결 풀을 1개로 제한했습니다.

초기 데이터를 만들 때만 다음 환경변수를 설정하고 서버를 실행하세요.

```bash
export DEMO_SEED=true
export DEMO_PASSWORD='원하는-초기-비밀번호'
# JWT_SECRET도 설정한 상태에서
cd backend
./mvnw spring-boot:run
```

| 역할 | 이메일 | 비밀번호 |
|---|---|---|
| 학생 | `student@sw.ac.kr` | 최초 실행 시의 `DEMO_PASSWORD` |
| 교수 | `professor@sw.ac.kr` | 최초 실행 시의 `DEMO_PASSWORD` |
| 사업 담당자 | `manager@sw.ac.kr` | 최초 실행 시의 `DEMO_PASSWORD` |

- 로그인 화면에서 계정에 맞는 역할을 선택합니다.
- 이미 존재하는 이메일의 비밀번호는 재시작이나 `DEMO_PASSWORD` 변경으로 덮어쓰지 않습니다.
- 교수 서명 필수 사업과 서명 없는 사업이 초기 생성됩니다. 초기 학생의 참여는 직접 신청·승인해야 합니다.
- 일반 회원가입은 학생만 생성합니다. 요청에 `role=MANAGER`를 넣어도 학생으로 가입됩니다.
- 초기 생성 후 `DEMO_SEED=false`로 변경해도 계정과 사업은 유지됩니다.

개발 DB를 새로 만들려면 **서버를 먼저 종료하고 기존 DB를 백업한 뒤**, 다른 `SQLITE_PATH`를 지정해서 다시 실행하세요. 운영 DB 초기화는 자동으로 수행하지 않습니다. 현재 스키마는 초기 버전이므로 향후 컬럼 변경에는 별도 마이그레이션이 필요합니다.

## 구현 범위

- 학생: 회원가입, 사업 검색·상태 필터·페이지 번호, 중복 없는 참여 신청, 참여 승인 후 지원금 작성, 임시저장·수정·삭제, 증빙 첨부, 서명 요청, 최종 제출, 반려 후 재제출, 심사·지급 조회.
- 교수: 배정된 요청·이력, 서명 이미지 등록·교체, 신청서별 서명·사유 있는 거절. 서명은 교수·시간·버전·이미지 참조를 보존하고 수정 시 무효화.
- 담당자: 본인 담당 사업 등록·수정, 유형별 한도·교수 서명 여부, 참여 승인·반려, 최종 제출본 승인·반려 및 수정 요청, 지급 예정·실제 지급 기록.
- 회의비·전문가활용비·재료비·SW비·출장비·기타 6종. 품목/수량/단가와 출장비 합계는 화면 표시 후 서버 재계산.
- 모집 마감은 신규 참여를, 사업 종료는 신규 제출·재제출을 차단. 종료 전에 제출한 건의 심사·지급은 계속 가능.
- 모든 주요 상태 변경과 이력·버전·지급 저장을 트랜잭션 처리. 소유권·배정 교수·담당 사업을 서버에서 확인.
- 서명·증빙은 DB BLOB에 저장하고 JWT 인증과 권한 검사를 거친 다운로드 API로만 제공.

유형별 기준은 **신청 건별 최대 금액**으로 해석했습니다. 사업 총예산이나 학생별 누적 한도, 실제 송금, 이메일 알림, 공인 전자서명, 비밀번호 재설정은 이번 구현 범위 밖입니다. 상세 업무 규칙은 [설계 및 API](docs/architecture-and-api.md)를 참고하세요.

## 검증

```bash
# 서버: 실제 SQLite를 사용하는 통합 테스트 + 금액 규칙 단위 테스트
cd backend
./mvnw test
# 배포용 실행 JAR
./mvnw package
java -jar target/swportal-1.0.0.jar  # JWT_SECRET 등 환경변수 필요

# 프런트엔드
cd ../frontend
npm ci
npm run build
# 로컬 서버 2개가 실행된 상태 + Google Chrome 설치 필요
E2E_DEMO_PASSWORD='초기-데모-계정-비밀번호' npm run test:e2e

# 루트에서 서버 테스트 + 프런트 빌드
./scripts/check.sh
# E2E도 포함 (서버는 별도로 실행해둡니다)
RUN_E2E=true E2E_DEMO_PASSWORD='초기-데모-계정-비밀번호' ./scripts/check.sh
```

브라우저 테스트는 자체 학생과 사업을 생성하므로 운영 환경에서 실행하지 마세요. 재현용으로 별도의 개발 DB를 권장합니다. Chrome 테스트 결과는 `frontend/playwright-report/`, 실패 시 trace와 캡처는 `frontend/test-results/`에 생성됩니다. 실측 결과와 AI 구현 범위는 [검증 기록](docs/verification-report.md), 발표 순서는 [시연 안내](docs/demo.md)를 참고하세요.

SQLite 온라인 백업은 증빙·서명까지 포함합니다.

```bash
python3 scripts/backup-sqlite.py backend/swportal.db /tmp/swportal-backup.db
# 기존 파일을 덮어쓰지 않으며 백업 후 integrity_check를 검사합니다.
```

## JCloud 배포 절차

실제 JCloud 계정·VM에는 접속하지 않았습니다. 아래는 Ubuntu VM에 배포하는 절차이며, 제공한 Compose 설정은 문법 검사까지 확인했습니다.

1. [JCloud 공식 안내](https://jcloud-devops.github.io/index.html)를 참고해 Ubuntu VM, 네트워크, 외부 접속 주소를 준비합니다. 보안 그룹의 SSH는 본인 IP로 제한하고 서비스용 80/443을 허용합니다. 수업에서 지정한 접속·포트 전달 규칙을 우선하세요.
2. VM에 Git과 [Docker Engine / Compose 플러그인](https://docs.docker.com/engine/install/ubuntu/)을 설치합니다. Docker 안에서 빌드하므로 VM에 Java·Node를 별도로 설치할 필요는 없습니다.
3. 저장소를 복제하고 루트 `.env`를 생성합니다. `JWT_SECRET`은 `openssl rand -hex 32`로 생성한 새 값, 초기 생성에만 `DEMO_SEED=true`와 강한 `DEMO_PASSWORD`를 설정합니다. 파일 권한을 `chmod 600 .env`로 제한합니다.
4. 저장소 루트에서 실행합니다.

```bash
docker compose --env-file .env config --quiet
docker compose --env-file .env up -d --build
docker compose ps
curl --fail http://127.0.0.1/api/health
docker compose logs --tail=100 backend
```

5. `http://VM주소`에서 세 역할의 로그인과 시연 흐름을 확인합니다. Nginx는 React 경로 새로고침을 지원하고 `/api`만 내부 백엔드로 전달합니다. 백엔드 8080 포트는 외부에 노출하지 않습니다.
6. 초기 계정을 만든 뒤 `.env`의 `DEMO_SEED=false`로 바꾸고 `docker compose up -d`로 적용합니다. 계정은 유지됩니다. 실제 개인정보를 다루기 전에는 학교에서 제공하는 TLS 종단 또는 도메인·인증서가 적용된 역방향 프록시로 HTTPS를 구성하세요.
7. 업데이트는 `git pull` 후 `docker compose up -d --build`입니다. DB·증빙·서명은 `swportal-data` 볼륨의 `/data/swportal.db`에 유지됩니다. `docker compose down -v`는 해당 데이터를 삭제하므로 사용하지 마세요.

컨테이너 DB의 일관된 백업 예시:

```bash
# 서버 중지 후 DB와 WAL 파일을 함께 백업
mkdir -p backups
docker compose stop backend
docker run --rm -v swportal-data:/data:ro -v "$PWD/backups:/backup" alpine:3.21 \
  tar czf /backup/swportal-data.tgz -C /data .
docker compose start backend
```

SQLite 단일 파일 쓰기와 연결 풀 1개를 사용하므로 **백엔드는 단일 인스턴스로 배포**합니다. 고가용성·여러 인스턴스·대규모 운영은 PostgreSQL 등으로 전환하는 후속 범위입니다.
