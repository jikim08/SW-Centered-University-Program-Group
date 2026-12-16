import { test, expect } from "@playwright/test";

const student = {
  id: 501,
  name: "선택확인학생",
  role: "STUDENT",
  email: "selection@test.ac.kr",
  student_number: "20260001",
  department: "컴퓨터공학부",
};
const programs = [
  {
    id: 101,
    title: "교수 서명이 필요한 사업",
    signature_required: 1,
    types: [{ type: "MEETING", max_amount: 300000 }],
  },
  {
    id: 102,
    title: "교수 서명이 필요 없는 사업",
    signature_required: 0,
    types: [{ type: "MATERIAL", max_amount: 1000000 }],
  },
];

function deferred() {
  let resolve;
  const promise = new Promise((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

async function openEditor(page, respondToProgram) {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() =>
    sessionStorage.setItem("token", "selection-test-token"),
  );
  await page.route("**/api/**", async (route) => {
    const { pathname } = new URL(route.request().url());
    if (pathname === "/api/auth/me") return route.fulfill({ json: student });
    if (pathname === "/api/programs/eligible")
      return route.fulfill({ json: programs });
    if (pathname === "/api/professors") {
      return route.fulfill({
        json: [{ id: 601, name: "담당교수", department: "컴퓨터공학부" }],
      });
    }
    const program = programs.find(
      (item) => pathname === `/api/programs/${item.id}`,
    );
    if (program) return respondToProgram(route, program);
    throw new Error(
      `예상하지 않은 API 요청: ${route.request().method()} ${pathname}`,
    );
  });
  await page.goto("/applications/new");
  await expect(page.locator(".applicant-strip")).toContainText(student.name);
  await expect(
    page.getByLabel("지원 사업", { exact: false }).locator("option"),
  ).toHaveCount(3);
  return errors;
}

const programSelect = (page) => page.getByLabel("지원 사업", { exact: false });
const typeSelect = (page) => page.getByLabel("지원금 유형", { exact: false });

test("사업 미선택 상태에서 선택해도 화면이 유지되고 상세 응답까지 기다린다", async ({
  page,
}) => {
  const gate = deferred();
  const errors = await openEditor(page, async (route, program) => {
    await gate.promise;
    await route.fulfill({ json: program });
  });
  try {
    await page
      .getByLabel("신청 제목", { exact: false })
      .fill("작성 중인 신청서");
    await programSelect(page).selectOption("101");
    await expect(
      page.getByRole("heading", { name: "새 지원금 신청", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText("불러오고 있습니다", { exact: true }),
    ).toBeVisible();
    await expect(typeSelect(page)).toHaveCount(0);
    gate.resolve();
    await expect(typeSelect(page)).toBeVisible();
    await expect(
      typeSelect(page).locator('option[value="MEETING"]'),
    ).toHaveCount(1);
    await expect(page.getByLabel("담당 교수", { exact: true })).toBeVisible();
    await expect(page.getByLabel("신청 제목", { exact: false })).toHaveValue(
      "작성 중인 신청서",
    );
    expect(errors).toEqual([]);
  } finally {
    gate.resolve();
  }
});

test("사업 변경과 선택 해제 시 이전 유형·교수 설정을 표시하지 않는다", async ({
  page,
}) => {
  const gate = deferred();
  const errors = await openEditor(page, async (route, program) => {
    if (program.id === 102) await gate.promise;
    await route.fulfill({ json: program });
  });
  try {
    await programSelect(page).selectOption("101");
    await typeSelect(page).selectOption("MEETING");
    await page.getByLabel("회의명", { exact: true }).fill("이전 사업의 회의");
    await programSelect(page).selectOption("102");
    await expect(typeSelect(page)).toHaveCount(0);
    await expect(page.getByLabel("회의명", { exact: true })).toHaveCount(0);
    await expect(page.getByLabel("담당 교수", { exact: true })).toHaveCount(0);
    gate.resolve();
    await expect(
      typeSelect(page).locator('option[value="MATERIAL"]'),
    ).toHaveCount(1);
    await expect(
      typeSelect(page).locator('option[value="MEETING"]'),
    ).toHaveCount(0);
    await typeSelect(page).selectOption("MATERIAL");
    await expect(
      page.getByRole("button", { name: "품목 추가", exact: true }),
    ).toBeVisible();
    await programSelect(page).selectOption("");
    await expect(typeSelect(page)).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "품목 추가", exact: true }),
    ).toHaveCount(0);
    await programSelect(page).selectOption("101");
    await expect(
      typeSelect(page).locator('option[value="MEETING"]'),
    ).toHaveCount(1);
    expect(errors).toEqual([]);
  } finally {
    gate.resolve();
  }
});

test("늦게 도착한 이전 사업 응답이 현재 선택한 사업을 덮어쓰지 않는다", async ({
  page,
}) => {
  const requested = deferred(),
    release = deferred(),
    completed = deferred();
  const errors = await openEditor(page, async (route, program) => {
    if (program.id === 101) {
      requested.resolve();
      await release.promise;
    }
    await route.fulfill({ json: program });
    if (program.id === 101) completed.resolve();
  });
  try {
    await programSelect(page).selectOption("101");
    await requested.promise;
    await programSelect(page).selectOption("102");
    await expect(
      typeSelect(page).locator('option[value="MATERIAL"]'),
    ).toHaveCount(1);
    const lateResponse = page.waitForResponse(
      (response) => new URL(response.url()).pathname === "/api/programs/101",
    );
    release.resolve();
    await completed.promise;
    await (await lateResponse).finished();
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        ),
    );
    await expect(programSelect(page)).toHaveValue("102");
    await expect(
      typeSelect(page).locator('option[value="MATERIAL"]'),
    ).toHaveCount(1);
    await expect(
      typeSelect(page).locator('option[value="MEETING"]'),
    ).toHaveCount(0);
    await expect(page.getByLabel("담당 교수", { exact: true })).toHaveCount(0);
    expect(errors).toEqual([]);
  } finally {
    release.resolve();
  }
});

test("상세 조회 실패 후 재시도하거나 다른 사업을 선택해도 작성 내용이 유지된다", async ({
  page,
}) => {
  let attempts = 0;
  const gate = deferred();
  const errors = await openEditor(page, async (route, program) => {
    if (program.id === 101 && ++attempts === 1) {
      return route.fulfill({
        status: 503,
        json: { message: "사업 정보를 일시적으로 조회할 수 없습니다." },
      });
    }
    if (program.id === 101) await gate.promise;
    await route.fulfill({ json: program });
  });
  try {
    await page
      .getByLabel("신청 제목", { exact: false })
      .fill("오류 후에도 보존할 제목");
    await programSelect(page).selectOption("101");
    await expect(page.getByRole("alert")).toContainText("일시적으로");
    await page.getByRole("button", { name: "다시 시도", exact: true }).click();
    await expect(page.getByRole("alert")).toHaveCount(0);
    await expect(
      page.getByText("불러오고 있습니다", { exact: true }),
    ).toBeVisible();
    gate.resolve();
    await expect(
      typeSelect(page).locator('option[value="MEETING"]'),
    ).toHaveCount(1);
    await programSelect(page).selectOption("102");
    await expect(
      typeSelect(page).locator('option[value="MATERIAL"]'),
    ).toHaveCount(1);
    await expect(page.getByLabel("신청 제목", { exact: false })).toHaveValue(
      "오류 후에도 보존할 제목",
    );
    expect(errors).toEqual([]);
  } finally {
    gate.resolve();
  }
});
