# SW사업 신청·관리

전북대학교 SW중심대학 사업의 참여 신청과 지원금 서류를 관리하는 웹서비스입니다. 학생이 승인된 사업의 신청서를 작성하고, 교수와 담당자가 서명·심사를 처리합니다. 학생은 신청 상세에서 처리 이력과 지급 정보를 확인할 수 있습니다.

React + Vite · Spring Boot + Java 21 · SQLite · JWT

**JCloud 배포** [s.jedutools.io:23097](http://s.jedutools.io:23097/)

## 주요 기능

| 역할 | 할 수 있는 일 |
|---|---|
| 학생 | 사업 검색·참여 신청, 지원금 임시저장·수정, 증빙 첨부, 서명 요청, 최종 제출, 반려 후 재제출, 심사·지급 조회 |
| 교수 | 본인에게 배정된 서명 요청과 처리 이력 조회, 서명 이미지 등록·교체, 신청서 서명·거절 |
| 사업 담당자 | 담당 사업 등록·수정, 썸네일 등록·교체·삭제, 유형별 신청 한도·서명 필요 여부 설정, 참여 신청 심사, 제출본 승인·반려, 지급 예정·실제 지급 기록 |

- 사업 목록에서 모집 마감일과 교수 서명 필요 여부를 확인할 수 있습니다. 학생에게는 본인의 참여 상태도 표시됩니다. 검색과 상태 필터를 적용한 결과를 한 페이지에 10건씩 표시합니다.
- 사업 등록·수정에서 PNG·JPEG 이미지를 최대 5MB까지 첨부하고 미리 볼 수 있습니다. 등록한 이미지는 목록의 썸네일로 표시되며, 이미지가 없는 사업에는 기본 사진이 표시됩니다.
- 지원금은 회의비, 전문가활용비, 재료비, SW비, 출장비, 기타로 구분합니다. 품목별 합계와 출장비 합계는 화면에 표시하고 서버에서 다시 계산합니다.
- 사업 참여가 승인된 학생이 지원금을 신청할 수 있습니다. 모집 마감 후에는 신규 참여 신청을, 사업 종료 후에는 신규 제출과 재제출을 제한합니다. 종료 전에 제출한 신청서는 계속 심사하고 지급 정보를 기록할 수 있습니다.
- 서명은 교수·서명 시간·신청서 버전에 연결됩니다. 신청 내용을 수정하면 해당 버전의 서명이 무효화되고, 서명이 필요한 사업은 다시 서명받아야 합니다.
- 신청 상세의 **처리 이력**은 건수와 제목을 표시하며, 제목을 누르면 이력을 펼칠 수 있습니다. **제출 당시 신청서**에는 각 제출 시점의 내용과 적용 기준이 보존됩니다.

## 로컬 실행

Java 21, Node.js 22 이상, npm이 필요합니다. Maven은 `backend/mvnw`가 준비합니다. 최초 의존성 설치에는 인터넷 연결이 필요합니다.

프로젝트 루트에서 환경변수 파일을 준비합니다.

```bash
test -f .env || cp .env.example .env
openssl rand -hex 32
```

출력된 값을 `.env`의 `JWT_SECRET`에 넣습니다. 시연 계정을 생성하려면 `DEMO_SEED=true`와 `DEMO_PASSWORD`를 설정합니다. 공백이나 특수문자가 있는 값은 작은따옴표로 감쌉니다.

```bash
./scripts/dev.sh
```

- 화면은 <http://127.0.0.1:5173>에서 열 수 있습니다.
- 서버 상태는 <http://127.0.0.1:8080/api/health>에서 확인합니다.
- 개발 환경에서 Vite가 `/api` 요청을 백엔드로 전달합니다. 종료하려면 실행 터미널에서 `Ctrl+C`를 누릅니다.

프런트엔드와 백엔드를 별도로 실행할 수도 있습니다.

```bash
# 터미널 1 · 프로젝트 루트
set -a
source .env
set +a
cd backend
env -u DEBUG ./mvnw spring-boot:run
```

```bash
# 터미널 2 · 프로젝트 루트
npm ci --prefix frontend
npm run dev --prefix frontend
```

Windows에서는 Maven 명령에 `backend/mvnw.cmd`를 사용합니다.

## 환경변수

| 변수 | 기본값 | 용도 |
|---|---|---|
| `JWT_SECRET` | 필수 설정 | UTF-8 32바이트 이상 JWT 서명 키 |
| `SQLITE_PATH` | `./swportal.db` | 백엔드 실행 디렉터리 기준 DB 경로. Compose에서는 `/data/swportal.db` 사용 |
| `PORT` | `8080` | 백엔드 포트 |
| `DEMO_SEED` | `false` | 시연 계정과 예제 사업 생성 |
| `DEMO_PASSWORD` | 미설정 | 시연 계정 초기 비밀번호. 8~64자, BCrypt 입력 72바이트 이내 권장 |
| `API_PROXY_TARGET` | `http://127.0.0.1:8080` | Vite 개발 프록시 대상 |
| `HTTP_PORT` | `80` | Compose에서 서버에 공개할 프런트엔드 포트 |
| `E2E_BASE_URL` | `http://127.0.0.1:5173` | Chrome 테스트 대상 주소 |
| `E2E_DEMO_PASSWORD` | 미설정 | Chrome 전체 흐름 테스트용 시연 계정 비밀번호 |
| `RUN_E2E` | `false` | `scripts/check.sh`에서 Chrome 테스트 실행 여부 |

JWT는 발급 후 8시간 동안 유효하며 브라우저 탭의 `sessionStorage`에 저장됩니다. 실제 `.env`는 로컬과 배포 서버에서 각각 관리합니다.

## SQLite와 시연 계정

백엔드가 시작할 때 [SQLite 스키마](backend/src/main/resources/schema.sql)를 실행해 테이블과 인덱스를 생성합니다. 지정한 DB 파일이 없으면 새 DB가 생성됩니다. 별도의 실습 DB를 쓰려면 상위 디렉터리를 만든 뒤 `SQLITE_PATH`를 새 경로로 설정합니다.

| 역할 | 시연 계정 |
|---|---|
| 학생 | `student@sw.ac.kr` |
| 교수 | `professor@sw.ac.kr` |
| 사업 담당자 | `manager@sw.ac.kr` |

시연 계정 비밀번호는 **해당 계정을 처음 생성할 때** 설정한 `DEMO_PASSWORD`입니다. 로그인 화면에서 계정에 맞는 역할을 선택합니다. 일반 회원가입은 학생 계정을 생성합니다.

시연 DB에는 교수 서명이 필요한 산학협력 사업과 서명이 필요 없는 오픈소스 사업이 들어갑니다. 학생은 사업 참여를 신청하고 담당자의 승인을 받아야 지원금을 작성할 수 있습니다. 초기 계정과 사업을 생성한 뒤에는 `DEMO_SEED=false`로 실행해도 해당 데이터가 유지됩니다.

로컬 SQLite를 백업하려면 다음 명령을 실행합니다. 증빙과 서명 이미지도 DB에 함께 저장됩니다.

```bash
python3 scripts/backup-sqlite.py backend/swportal.db /tmp/swportal-backup.db
```

## 검증

```bash
# 프로젝트 루트 · 서버 테스트
(cd backend && env -u DEBUG ./mvnw test)

# 프런트엔드 빌드
npm ci --prefix frontend
npm run build --prefix frontend

# Chrome 설치 후 시연 계정을 생성한 개발 서버에서 실행
E2E_DEMO_PASSWORD='시연 계정 비밀번호' npm run test:e2e --prefix frontend
```

`./scripts/check.sh`는 서버 테스트와 프런트엔드 빌드를 실행합니다. 개발 서버를 실행한 상태에서 `RUN_E2E=true`와 `E2E_DEMO_PASSWORD`를 함께 설정하면 Chrome 테스트도 실행합니다. 브라우저 테스트는 학생과 사업을 생성하므로 별도의 개발 DB에서 실행합니다.

## JCloud 배포

Ubuntu VM에 Docker Engine과 Compose 플러그인을 준비합니다. SSH 접속 주소와 웹 접속 포트는 JCloud에서 지정한 값을 사용합니다. 프로젝트의 기본 Compose 설정은 VM의 TCP 80 포트에서 프런트엔드를 제공하며, Nginx가 `/api` 요청을 내부 백엔드로 전달합니다. [JCloud 안내](https://jcloud-devops.github.io/index.html) · [Docker 설치 안내](https://docs.docker.com/engine/install/ubuntu/)

### 처음 배포할 때

로컬 프로젝트 루트에서 실행합니다. SSH 키 경로, 접속 포트, 계정과 호스트를 본인의 값으로 바꿉니다.

```bash
jcloud_key="$HOME/경로/JCloud.pem"
jcloud_ssh_port=SSH_PORT
jcloud_target='ubuntu@SSH_HOST'

tar -czf /tmp/swportal-source.tar.gz \
  compose.yaml .env.example \
  backend/.dockerignore backend/.mvn backend/mvnw backend/pom.xml backend/Dockerfile backend/src \
  frontend/.dockerignore frontend/Dockerfile frontend/package.json frontend/package-lock.json \
  frontend/index.html frontend/vite.config.js frontend/nginx.conf frontend/src &&
scp -i "$jcloud_key" -P "$jcloud_ssh_port" \
  /tmp/swportal-source.tar.gz "${jcloud_target}:swportal-source.tar.gz"
```

VM에 SSH로 접속한 뒤 파일을 풉니다.

```bash
mkdir -p ~/swportal
cd ~/swportal
tar -xzf ~/swportal-source.tar.gz
test -f .env || cp .env.example .env
chmod 600 .env
```

VM의 `~/swportal/.env`에서 `JWT_SECRET`과 초기 시연 계정 설정을 지정합니다. 값 설정 후 같은 디렉터리에서 서버를 띄웁니다.

```bash
sudo docker compose config --quiet &&
sudo docker compose up -d --build
sudo docker compose ps
curl -fsS http://127.0.0.1/api/health
```

`HTTP_PORT`를 따로 설정했다면 상태 확인 주소에도 해당 포트를 넣습니다. 브라우저에서는 JCloud의 **웹 포트 전달 주소**로 접속합니다.

### 프런트엔드를 수정한 뒤 반영할 때

로컬 프로젝트 루트에서 프런트엔드 소스를 다시 전송합니다. 앞에서 지정한 SSH 접속 값을 사용합니다.

```bash
tar -czf /tmp/swportal-frontend.tar.gz \
  frontend/.dockerignore frontend/Dockerfile frontend/package.json frontend/package-lock.json \
  frontend/index.html frontend/vite.config.js frontend/nginx.conf frontend/src &&
scp -i "$jcloud_key" -P "$jcloud_ssh_port" \
  /tmp/swportal-frontend.tar.gz "${jcloud_target}:swportal-frontend.tar.gz"
```

VM에서 파일을 풀고 프런트엔드 컨테이너를 다시 빌드합니다. [Docker Compose 명령 안내](https://docs.docker.com/reference/cli/docker/compose/up/)

```bash
cd ~/swportal &&
tar -xzf ~/swportal-frontend.tar.gz &&
sudo docker compose up -d --build --no-deps frontend &&
sudo docker compose ps
```

컨테이너 상태를 확인한 뒤 웹 페이지를 새로고침합니다. 백엔드나 Compose 설정을 수정한 경우에는 전체 소스 압축 파일을 다시 전송하고 `sudo docker compose up -d --build`를 실행합니다.

SQLite 파일은 Compose의 `swportal-data` 볼륨에 저장됩니다. 배포 데이터를 보존해야 하는 서버에서는 `docker compose down -v`로 볼륨을 삭제하지 않도록 주의합니다.

## 관련 문서

- [설계 및 REST API](docs/architecture-and-api.md)
- [기능 확인 순서](docs/demo.md)
- [구현 범위 및 검증 결과](docs/verification-report.md)
- [화면 이미지 출처](frontend/src/assets/README.md)
