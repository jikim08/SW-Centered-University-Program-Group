import { test, expect } from "@playwright/test";
const password = process.env.E2E_DEMO_PASSWORD;
const futureDate = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul" }).format(d);
};
const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j5xkAAAAASUVORK5CYII=",
  "base64",
);
async function login(page, role, email) {
  await page.goto("/");
  await page.getByRole("button", { name: role, exact: true }).click();
  await page.getByLabel("이메일", { exact: false }).fill(email);
  await page.getByLabel("비밀번호", { exact: false }).fill(password);
  await page.getByRole("button", { name: "로그인", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "사업 목록", exact: true }),
  ).toBeVisible();
}
async function confirm(page) {
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "확인", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
}
async function openApplication(page, title, menu = "지원금 신청 확인") {
  await page.getByRole("link", { name: menu, exact: true }).click();
  await page.getByRole("link", { name: title, exact: true }).click();
  await expect(
    page.getByRole("heading", { name: title, exact: true }),
  ).toBeVisible();
}

test("사업 썸네일을 등록·교체·삭제하고 학생 목록에서 확인", async ({ browser }) => {
  test.skip(!password, "E2E_DEMO_PASSWORD 환경변수를 설정하세요.");
  const manager = await browser.newPage();
  const student = await browser.newPage();
  const title = `썸네일 확인 사업 ${Date.now()}`;

  await login(manager, "사업 담당자", "manager@sw.ac.kr");
  await manager.getByRole("link", { name: "사업 등록", exact: true }).click();
  await manager.getByLabel("사업명").fill(title);
  await manager.getByLabel("사업 설명").fill("사업 썸네일 확인용 사업");
  await manager.getByLabel("모집 마감일").fill(futureDate(10));
  await manager.getByLabel("사업 종료일").fill(futureDate(30));
  const uploadThumbnail = manager.getByLabel("썸네일 이미지", { exact: true });
  await uploadThumbnail.setInputFiles("src/assets/favicon.png");
  const preview = manager.getByRole("img", { name: "썸네일 미리보기" });
  await expect(preview).toBeVisible();
  const saveProgram = manager.getByRole("button", { name: "사업 저장", exact: true });
  await saveProgram.click();
  const programHeading = manager.getByRole("heading", { name: title, exact: true });
  await expect(programHeading).toBeVisible();

  await login(student, "학생", "student@sw.ac.kr");
  const photo = student.getByRole("link")
    .filter({ has: student.getByRole("heading", { name: title, exact: true }) })
    .locator("img");
  await expect(photo).toHaveAttribute("src", /^blob:/);
  await expect.poll(() => photo.evaluate((img) => img.naturalWidth)).toBe(64);

  const editProgram = manager.getByRole("link", { name: "사업 수정", exact: true });
  await editProgram.click();
  await expect(preview).toBeVisible();
  await uploadThumbnail.setInputFiles("src/assets/program-open-source.jpg");
  await saveProgram.click();
  await expect(programHeading).toBeVisible();
  await student.reload();
  await expect(photo).toHaveAttribute("src", /^blob:/);
  await expect.poll(() => photo.evaluate((img) => img.naturalWidth)).toBe(640);

  await editProgram.click();
  await manager.getByRole("button", { name: "썸네일 삭제", exact: true }).click();
  await expect(preview).toBeHidden();
  await saveProgram.click();
  await expect(programHeading).toBeVisible();
  await student.reload();
  await expect(photo).toHaveAttribute("src", /jbnu-campus/);
  await manager.close();
  await student.close();
});

test("학생 가입부터 참여 승인, 교수 서명, 최종 제출, 심사와 지급 완료", async ({
  browser,
}) => {
  test.skip(!password, "E2E_DEMO_PASSWORD 환경변수를 설정하세요.");
  const managerContext = await browser.newContext(),
    studentContext = await browser.newContext(),
    professorContext = await browser.newContext();
  const manager = await managerContext.newPage(),
    student = await studentContext.newPage(),
    professor = await professorContext.newPage();
  const errors = [];
  for (const p of [manager, student, professor])
    p.on("pageerror", (e) => errors.push(e.message));
  const key = Date.now(),
    program = `브라우저 시연 사업 ${key}`,
    title = `회의비 신청 ${key}`,
    studentName = `시연학생${key}`;
  await login(manager, "사업 담당자", "manager@sw.ac.kr");
  await manager.getByRole("link", { name: "사업 등록", exact: true }).click();
  await manager.getByLabel("사업명", { exact: false }).fill(program);
  await manager
    .getByLabel("사업 설명", { exact: false })
    .fill("실제 브라우저에서 전체 업무 흐름 검증");
  await manager
    .getByLabel("모집 마감일", { exact: false })
    .fill(futureDate(30));
  await manager
    .getByLabel("사업 종료일", { exact: false })
    .fill(futureDate(90));
  await manager.getByRole("button", { name: "사업 저장", exact: true }).click();
  await expect(
    manager.getByRole("heading", { name: program, exact: true }),
  ).toBeVisible();
  const programPath = new URL(manager.url()).pathname;
  await student.goto("/");
  await student
    .getByRole("button", { name: "학생 회원가입", exact: true })
    .click();
  await student.getByLabel("이름", { exact: false }).fill(studentName);
  await student.getByLabel("학번", { exact: false }).fill(`e2e${key}`);
  await student.getByLabel("학과", { exact: false }).fill("소프트웨어공학과");
  await student
    .getByLabel("이메일", { exact: false })
    .fill(`e2e${key}@sw.ac.kr`);
  await student
    .getByLabel("비밀번호", { exact: false })
    .fill("StudentPass2026!");
  await student.getByRole("button", { name: "회원가입", exact: true }).click();
  await expect(
    student.getByRole("heading", { name: "사업 목록", exact: true }),
  ).toBeVisible();
  await student.goto(programPath);
  await student
    .getByRole("button", { name: "사업 참여 신청", exact: true })
    .click();
  await expect(
    student.getByText("참여 승인 대기", { exact: true }),
  ).toBeVisible();
  await manager.reload();
  await manager.getByRole("button", { name: "참여 심사" }).click();
  await manager
    .getByRole("dialog")
    .getByRole("button", { name: "참여 승인", exact: true })
    .click();
  await expect(manager.getByRole("dialog")).toHaveCount(0);
  await student.reload();
  await student
    .getByRole("link", { name: "지원금 신청하기", exact: false })
    .click();
  await student
    .getByLabel("지원금 유형", { exact: false })
    .selectOption("MEETING");
  const professorOption = student.getByRole("option", { name: /이교수/ });
  await expect(professorOption).toHaveCount(1);
  await student
    .getByLabel("담당 교수", { exact: true })
    .selectOption({ label: "이교수 · 컴퓨터공학부" });
  await student.getByLabel("신청 제목", { exact: false }).fill(title);
  await student
    .getByLabel("사용 목적과 내용", { exact: true })
    .fill("프로젝트 요구사항과 구현 일정 논의");
  await student.getByLabel("신청 금액 (원)", { exact: true }).fill("60000");
  await student.getByLabel("회의명", { exact: true }).fill("팀 프로젝트 기획");
  await student.getByLabel("회의 장소", { exact: true }).fill("공학관 301호");
  await student.getByLabel("참석 인원", { exact: true }).fill("2");
  await student
    .getByLabel("참석자 명단", { exact: false })
    .fill("김학생,이학생");
  await student
    .getByLabel("회의 내용", { exact: true })
    .fill("기능과 일정 확정");
  await student.getByLabel("증빙자료 업로드").setInputFiles({
    name: "receipt.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("%PDF-1.4 browser test"),
  });
  await expect(student.getByText("receipt.pdf", { exact: true })).toBeVisible();
  await student
    .getByRole("button", { name: "임시저장", exact: true })
    .last()
    .click();
  await expect(
    student.getByRole("heading", { name: title, exact: true }),
  ).toBeVisible();
  const appPath = new URL(student.url()).pathname;
  await expect(
    student.getByRole("button", { name: "최종 제출", exact: true }),
  ).toBeDisabled();
  await student
    .getByRole("button", { name: "교수 서명 요청", exact: true })
    .click();
  await confirm(student);
  await login(professor, "교수", "professor@sw.ac.kr");
  await professor
    .getByRole("link", { name: "서명 요청 목록", exact: true })
    .click();
  await professor.getByLabel("서명 이미지 업로드").setInputFiles({
    name: "signature.png",
    mimeType: "image/png",
    buffer: png,
  });
  await expect(professor.getByAltText("등록된 교수 서명")).toBeVisible();
  await professor.getByRole("link", { name: title, exact: true }).click();
  await professor
    .getByRole("button", { name: "이 신청서에 서명", exact: true })
    .click();
  await confirm(professor);
  await expect(
    professor.getByText("유효한 서명", { exact: true }),
  ).toBeVisible();
  await student.reload();
  await student.getByRole("button", { name: "최종 제출", exact: true }).click();
  await confirm(student);
  await expect(
    student.locator(".page-head").getByText("심사 대기", { exact: true }),
  ).toBeVisible();
  await openApplication(manager, title);
  await manager.getByRole("button", { name: "신청 반려", exact: true }).click();
  await manager
    .getByRole("dialog")
    .getByRole("textbox", { name: "반려 사유", exact: true })
    .fill("회의 내용 보완 필요");
  await manager
    .getByRole("dialog")
    .getByRole("textbox", { name: "수정 요청", exact: true })
    .fill("결정사항을 구체적으로 작성해주세요.");
  await confirm(manager);
  await student.reload();
  await expect(
    student.locator(".page-head").getByText("반려", { exact: true }),
  ).toBeVisible();
  await student.getByRole("link", { name: "신청서 수정", exact: true }).click();
  await student
    .getByLabel("회의 내용", { exact: true })
    .fill("기능·일정 확정, 학생별 역할 분담과 시연 계획 결정");
  await student
    .getByRole("button", { name: "임시저장", exact: true })
    .last()
    .click();
  await expect(
    student.getByText("수정으로 무효화됨", { exact: true }),
  ).toBeVisible();
  await expect(
    student.getByRole("button", { name: "최종 제출", exact: true }),
  ).toBeDisabled();
  await student
    .getByRole("button", { name: "교수 서명 요청", exact: true })
    .click();
  await confirm(student);
  await professor.reload();
  await professor
    .getByRole("button", { name: "이 신청서에 서명", exact: true })
    .click();
  await confirm(professor);
  await student.reload();
  await student.getByRole("button", { name: "최종 제출", exact: true }).click();
  await confirm(student);
  await manager.reload();
  await manager.getByRole("button", { name: "신청 승인", exact: true }).click();
  await confirm(manager);
  await manager
    .getByRole("button", { name: "지급 예정 등록", exact: true })
    .click();
  await manager
    .getByRole("dialog")
    .getByLabel("지급 예정일", { exact: false })
    .fill(futureDate(5));
  await manager
    .getByRole("dialog")
    .getByLabel("지급 예정 금액 (원)", { exact: false })
    .fill("55000");
  await confirm(manager);
  await manager
    .getByRole("button", { name: "지급 완료 처리", exact: true })
    .click();
  await manager
    .getByRole("dialog")
    .getByLabel("실제 지급 금액 (원)", { exact: false })
    .fill("55000");
  await confirm(manager);
  await expect(
    manager.locator(".page-head").getByText("지급 완료", { exact: true }),
  ).toBeVisible();
  await student.goto(appPath);
  await expect(
    student.locator(".page-head").getByText("지급 완료", { exact: true }),
  ).toBeVisible();
  await expect(
    student.getByText("실제 지급 금액", { exact: true }),
  ).toBeVisible();
  await expect(
    student.getByText("55,000원", { exact: true }).last(),
  ).toBeVisible();
  const history = student.locator(".history-panel");
  const historyToggle = history.locator("summary");
  const timeline = history.locator(".timeline");
  await expect(historyToggle).toContainText(/처리 이력\s*\d+건/);
  await expect(timeline).toBeHidden();
  await historyToggle.press("Space");
  await expect(timeline.getByText("담당자 반려", { exact: true })).toBeVisible();
  await expect(timeline.getByText("지급 완료", { exact: true })).toBeVisible();
  await historyToggle.click();
  await expect(timeline).toBeHidden();
  await student.screenshot({
    path: "test-results/workflow-paid.png",
    fullPage: true,
  });
  expect(errors).toEqual([]);
  await managerContext.close();
  await studentContext.close();
  await professorContext.close();
});
test("모바일 로그인과 빈 목록·오류·검색 상태", async ({ page }) => {
  test.skip(!password, "E2E_DEMO_PASSWORD 환경변수를 설정하세요.");
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page, "학생", "student@sw.ac.kr");
  await expect(page.getByRole("navigation", { name: "주 메뉴" })).toBeVisible();
  await page
    .getByRole("textbox", { name: "검색어" })
    .fill("존재하지않는사업명");
  await page.getByRole("button", { name: "검색", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "조건에 맞는 사업이 없습니다" }),
  ).toBeVisible();
  await page.route("**/api/programs?**", (route) =>
    route.fulfill({
      status: 500,
      contentType: "application/json",
      body: JSON.stringify({ message: "검증용 연결 실패" }),
    }),
  );
  await page.reload();
  await expect(page.getByRole("alert")).toContainText("검증용 연결 실패");
  await page.unroute("**/api/programs?**");
  await page.getByRole("button", { name: "다시 시도" }).click();
  await expect(
    page
      .getByRole("list", { name: "사업 검색 결과" })
      .getByRole("listitem")
      .first(),
  ).toBeVisible();
  const width = await page.evaluate(() => ({
    document: document.documentElement.scrollWidth,
    viewport: innerWidth,
  }));
  expect(width.document).toBeLessThanOrEqual(width.viewport);
  await page.screenshot({
    path: "test-results/mobile-programs.png",
    fullPage: true,
  });
});

test("사업 목록을 10건씩 표시하고 필터 변경 시 첫 페이지로 이동", async ({
  page,
  request,
}) => {
  test.skip(!password, "E2E_DEMO_PASSWORD 환경변수를 설정하세요.");
  const response = await request.post("/api/auth/login", {
    data: { email: "manager@sw.ac.kr", password, role: "MANAGER" },
  });
  expect(response.ok()).toBe(true);
  const { token } = await response.json();
  const batch = `페이지 확인 ${Date.now()}`;
  for (let number = 1; number <= 12; number++) {
    const created = await request.post("/api/programs", {
      headers: { Authorization: `Bearer ${token}` },
      data: {
        title: `${batch} - ${number}`,
        description: "사업 목록 페이지 검증용 사업",
        recruitment_end: futureDate(number === 12 ? -1 : 30),
        end_date: futureDate(60),
        signature_required: false,
        types: [{ type: "MEETING", max_amount: 300000 }],
      },
    });
    expect(created.ok()).toBe(true);
  }

  await login(page, "학생", "student@sw.ac.kr");
  const search = page.getByRole("textbox", { name: "검색어" });
  const searchButton = page.getByRole("button", { name: "검색", exact: true });
  const statusFilter = page.getByRole("combobox", { name: "상태 필터" });
  const entries = page
    .getByRole("list", { name: "사업 검색 결과" })
    .getByRole("listitem");
  const secondPage = page.getByRole("button", { name: "2", exact: true });

  await search.fill(batch);
  await searchButton.click();
  await expect(page.getByText("총 12건", { exact: true })).toBeVisible();
  await expect(entries).toHaveCount(10);
  await expect(
    page.getByRole("button", { name: "1", exact: true }),
  ).toHaveAttribute("aria-current", "page");

  await secondPage.click();
  await expect(entries).toHaveCount(2);
  await expect(secondPage).toHaveAttribute("aria-current", "page");
  await expect(entries.first()).toContainText(`${batch} - 2`);

  await statusFilter.selectOption("CLOSED");
  await expect(entries).toHaveCount(1);
  await expect(entries.first()).toContainText("모집 마감");
  await expect(secondPage).toHaveCount(0);

  await statusFilter.selectOption("");
  await expect(entries).toHaveCount(10);
  await secondPage.click();
  await expect(entries).toHaveCount(2);
  const title = `${batch} - 12`;
  await search.fill(title);
  await searchButton.click();
  await expect(entries).toHaveCount(1);
  await entries.first().getByRole("link").click();
  await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
});
