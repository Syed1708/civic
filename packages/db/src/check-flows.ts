import { PrismaClient } from "@prisma/client";
import { t as translate } from "@civic/i18n";

const prisma = new PrismaClient();
const BASE = "http://localhost:3000";
const TEST_IP = `198.51.100.${Math.floor(Math.random() * 240) + 10}`;
const TEST_CAPTCHA_TOKEN = "XXXX.DUMMY.TOKEN.XXXX";

const jar = new Map();
const cookieHeader = () => [...jar.entries()].map(([k, v]) => `${k}=${v}`).join("; ");
function absorb(res) {
  for (const raw of res.headers.getSetCookie?.() ?? []) {
    const [pair] = raw.split(";");
    const idx = pair.indexOf("=");
    if (idx > 0) jar.set(pair.slice(0, idx).trim(), pair.slice(idx + 1).trim());
  }
}
async function req(path, options = {}) {
  const res = await fetch(BASE + path, {
    ...options,
    redirect: "manual",
    headers: {
      "Content-Type": "application/json",
      ...(jar.size ? { cookie: cookieHeader() } : {}),
      origin: BASE,
      "x-forwarded-for": TEST_IP,
      "x-captcha-response": TEST_CAPTCHA_TOKEN,
      ...(options.headers ?? {}),
    },
  });
  absorb(res);
  return res;
}

const results = [];
const check = (name, ok, extra = "") =>
  results.push(`${ok ? "PASS" : "FAIL"}  ${name}${extra ? ` — ${extra}` : ""}`);

async function publishedQuestionData(mockTestId: string) {
  const links = await prisma.mockTestQuestion.findMany({
    where: { mockTestId },
    orderBy: { position: "asc" },
    include: { question: { include: { options: true } } },
  });
  const questions = links
    .map((link) => link.question)
    .filter((question) => question.status === "PUBLISHED");
  const correct = Object.fromEntries(
    questions.map((question) => [
      question.id,
      question.options.filter((option) => option.isCorrect).map((option) => option.id),
    ]),
  );
  const wrong = Object.fromEntries(
    questions.map((question) => {
      const option = question.options.find((item) => !item.isCorrect);
      return [question.id, option ? [option.id] : []];
    }),
  );
  return { questions, correct, wrong };
}

function round2(value: number) {
  return Math.round(value * 100) / 100;
}

function totalPoints(questions: { points: number }[]) {
  return round2(questions.reduce((sum, question) => sum + question.points, 0));
}

function passBoundary(
  questions: { id: string; points: number }[],
  correct: Record<string, string[]>,
  passRatio: number,
) {
  const maxPoints = totalPoints(questions);
  const threshold = passRatio * maxPoints;
  const chosen: { id: string; points: number }[] = [];
  let sum = 0;

  for (const question of questions) {
    if (sum + 1e-9 >= threshold) break;
    chosen.push(question);
    sum = round2(sum + question.points);
  }

  const failing = chosen.slice(0, -1);
  return {
    maxPoints,
    passAnswers: Object.fromEntries(chosen.map((question) => [question.id, correct[question.id]])),
    failAnswers: Object.fromEntries(
      failing.map((question) => [question.id, correct[question.id]]),
    ),
    passCount: chosen.length,
    failCount: failing.length,
    passPoints: totalPoints(chosen),
    failPoints: totalPoints(failing),
  };
}

async function main() {
  const email = `exam${Date.now()}@example.com`;
  const createdMockTestIds: string[] = [];
  let createdQuestionId: string | undefined;
  let createdReportId: string | undefined;
  let createdAnonReportId: string | undefined;
  let createdLeadId: string | undefined;
  let createdChangelogId: string | undefined;

  try {
    // Sign up a fresh learner (mark verified when email verification is enforced).
    const signUpRes = await req("/api/auth/sign-up/email", {
      method: "POST",
      body: JSON.stringify({
        name: "Exam Tester",
        email,
        password: "password1234",
        callbackURL: "/login?verified=1",
      }),
    });
    const signUpBody = await signUpRes.json().catch(() => ({}));
    if (signUpRes.ok && !signUpBody.token) {
      await prisma.user.update({ where: { email }, data: { emailVerified: true } });
      await req("/api/auth/sign-in/email", {
        method: "POST",
        body: JSON.stringify({ email, password: "password1234" }),
      });
    }

    const natExamType = await prisma.examType.findUnique({
      where: { code: "NAT" },
      include: { config: true },
    });
    const cspExamType = await prisma.examType.findUnique({
      where: { code: "CSP" },
      include: { config: true },
    });
    if (!natExamType?.config) throw new Error("NAT ExamConfig missing — run npm run db:seed.");
    if (!cspExamType?.config) throw new Error("CSP ExamConfig missing — run npm run db:seed.");
    const natConfig = natExamType.config;
    const cspConfig = cspExamType.config;

    // Promote to ADMIN to manage the catalog through the admin API.
    await prisma.user.update({ where: { email }, data: { role: "ADMIN" } });

    const admin = await req("/admin");
    check("admin reachable for ADMIN role", admin.status === 200, `status=${admin.status}`);
    const adminHtml = await admin.text();
    const hasAdminHeading =
      adminHtml.includes("প্রশ্ন") || adminHtml.includes("Questions") || adminHtml.includes("Questions".toLowerCase());
    check("admin lists questions", hasAdminHeading, `len=${adminHtml.length}`);

    const mockTestsPage = await req("/admin/mock-tests");
    check("admin mock tests page loads", mockTestsPage.status === 200, `status=${mockTestsPage.status}`);

    // Generate NAT and CSP catalogs through the admin API.
    const generateNat = await req("/api/admin/mock-tests/items", {
      method: "POST",
      body: JSON.stringify({ examTypeId: natExamType.id, count: 3 }),
    });
    const generateNatBody = await generateNat.json();
    const natIds: string[] = Array.isArray(generateNatBody.ids) ? generateNatBody.ids : [];
    createdMockTestIds.push(...natIds);
    check(
      "admin generates NAT mock tests",
      generateNat.status === 200 && natIds.length === 3,
      `status=${generateNat.status} ids=${natIds.length}`,
    );

    const generateCsp = await req("/api/admin/mock-tests/items", {
      method: "POST",
      body: JSON.stringify({ examTypeId: cspExamType.id, count: 2 }),
    });
    const generateCspBody = await generateCsp.json();
    const cspIds: string[] = Array.isArray(generateCspBody.ids) ? generateCspBody.ids : [];
    createdMockTestIds.push(...cspIds);
    check(
      "admin generates CSP mock tests",
      generateCsp.status === 200 && cspIds.length === 2,
      `status=${generateCsp.status} ids=${cspIds.length}`,
    );

    const natPrimary = natIds[0];
    const natRegen = natIds[1];
    const natInactive = natIds[2];
    const cspKeep = cspIds[1];
    const cspDelete = cspIds[0];

    const generatedNatCount = natPrimary
      ? await prisma.mockTestQuestion.count({ where: { mockTestId: natPrimary } })
      : 0;
    check(
      `generated NAT test has ${natConfig.questionCount} questions`,
      generatedNatCount === natConfig.questionCount,
      `count=${generatedNatCount}`,
    );

    const natPrimaryRow = natPrimary
      ? await prisma.mockTest.findUnique({ where: { id: natPrimary }, select: { order: true } })
      : null;
    const catalogPage = await req(`/admin/mock-tests/${natExamType.id}`);
    const catalogHtml = await catalogPage.text();
    check("mock test catalog page loads", catalogPage.status === 200, `status=${catalogPage.status}`);
    const primaryNumber = (natPrimaryRow?.order ?? 0) + 1;
    const catalogText = catalogHtml.replace(/<!--[\s\S]*?-->/g, "");
    check(
      "catalog page lists numbered tests",
      catalogPage.status === 200 && catalogText.includes(`#${primaryNumber}`),
      `number=${primaryNumber}`,
    );

    // Toggle NAT #3 inactive, regenerate NAT #2, reorder CSP, delete CSP #1.
    const toggle = await req(`/api/admin/mock-tests/items/${natInactive}`, {
      method: "PATCH",
      body: JSON.stringify({ isActive: false }),
    });
    check("admin can deactivate a mock test", toggle.status === 200, `status=${toggle.status}`);

    const regen = await req(`/api/admin/mock-tests/items/${natRegen}/regenerate`, {
      method: "POST",
    });
    const regenCount = await prisma.mockTestQuestion.count({ where: { mockTestId: natRegen } });
    check(
      "admin can regenerate a mock test",
      regen.status === 200 && regenCount === natConfig.questionCount,
      `status=${regen.status} count=${regenCount}`,
    );

    const reorder = await req("/api/admin/mock-tests/items/reorder", {
      method: "POST",
      body: JSON.stringify({ id: cspKeep, direction: "up" }),
    });
    const reorderBody = await reorder.json();
    check(
      "admin can reorder mock tests",
      reorder.status === 200 && reorderBody.moved === true,
      `status=${reorder.status} moved=${reorderBody.moved}`,
    );

    const del = await req(`/api/admin/mock-tests/items/${cspDelete}`, { method: "DELETE" });
    const cspRemaining = await prisma.mockTest.findMany({
      where: { examConfigId: cspConfig.id },
      orderBy: { order: "asc" },
      select: { id: true, order: true },
    });
    const cspKeepAfter = cspRemaining.find((row) => row.id === cspKeep) ?? null;
    const contiguous = cspRemaining.every((row, index) => row.order === index);
    check("admin can delete a mock test", del.status === 200, `status=${del.status}`);
    check(
      "deleting a mock test renumbers the rest",
      contiguous && Boolean(cspKeepAfter),
      `count=${cspRemaining.length} order=${cspKeepAfter?.order}`,
    );

    const patchConfig = await req(`/api/admin/mock-tests/${natExamType.id}`, {
      method: "PATCH",
      body: JSON.stringify({
        questionCount: natConfig.questionCount,
        durationMin: Math.round(natConfig.durationSec / 60),
        passPercent: Math.round(natConfig.passRatio * 100),
        isActive: natConfig.isActive,
      }),
    });
    check("admin can update mock test config", patchConfig.status === 200, `status=${patchConfig.status}`);

    // Demote to learner and grant a temporary Premium entitlement for the exam checks.
    const demoted = await prisma.user.update({ where: { email }, data: { role: "LEARNER" } });
    await prisma.entitlement.create({
      data: {
        userId: demoted.id,
        plan: "PREMIUM_LIFETIME",
        status: "active",
        provider: "manual",
        providerRef: "check-flows",
      },
    });

    const picker = await req("/exam");
    const pickerHtml = await picker.text();
    check("mock test picker loads", picker.status === 200, `status=${picker.status}`);
    check(
      "picker lists active mock tests",
      pickerHtml.includes(`/exam/start/${natPrimary}`) &&
        pickerHtml.includes(`/exam/start/${cspKeep}`),
    );
    check(
      "picker hides inactive and deleted mock tests",
      !pickerHtml.includes(`/exam/start/${natInactive}`) &&
        !pickerHtml.includes(`/exam/start/${cspDelete}`),
    );

    const startPage = await req(`/exam/start/${natPrimary}`);
    check("mock test starts", startPage.status === 200, `status=${startPage.status}`);
    const inactiveStart = await req(`/exam/start/${natInactive}`);
    check("inactive mock test is rejected", inactiveStart.status === 404, `status=${inactiveStart.status}`);
    const unknownStart = await req("/exam/start/UNKNOWN");
    check("unknown mock test is rejected", unknownStart.status === 404, `status=${unknownStart.status}`);

    const natData = await publishedQuestionData(natPrimary);
    const natQuestionCount = natConfig.questionCount;
    const natBoundary = passBoundary(
      natData.questions,
      natData.correct,
      natConfig.passRatio,
    );
    check(
      `NAT mock test exposes ${natQuestionCount} questions`,
      natData.questions.length === natQuestionCount,
      `count=${natData.questions.length}`,
    );

    const missingId = await req("/api/exam/submit", {
      method: "POST",
      body: JSON.stringify({ answers: natData.correct }),
    });
    check("submit requires a mock test", missingId.status === 400, `status=${missingId.status}`);

    const invalidId = await req("/api/exam/submit", {
      method: "POST",
      body: JSON.stringify({ mockTestId: "does-not-exist", answers: {} }),
    });
    check("submit rejects an invalid mock test", invalidId.status === 400, `status=${invalidId.status}`);

    const good = await req("/api/exam/submit", {
      method: "POST",
      body: JSON.stringify({ mockTestId: natPrimary, answers: natData.correct }),
    });
    const goodBody = await good.json();
    check("full mock test accepted", good.status === 200, good.status);
    check(
      `all-correct total is ${natBoundary.maxPoints}`,
      goodBody.total === natBoundary.maxPoints,
      `total=${goodBody.total}`,
    );
    check(
      `all-correct scores ${natQuestionCount}`,
      goodBody.correct === natQuestionCount,
      `correct=${goodBody.correct}`,
    );
    check(`${natQuestionCount}/${natQuestionCount} passes`, goodBody.passed === true);

    const bad = await req("/api/exam/submit", {
      method: "POST",
      body: JSON.stringify({ mockTestId: natPrimary, answers: natData.wrong }),
    });
    const badBody = await bad.json();
    check("all-wrong scores 0", badBody.correct === 0, `correct=${badBody.correct}`);
    check("all-wrong fails", badBody.passed === false);

    const rFail = await (await req("/api/exam/submit", {
      method: "POST",
      body: JSON.stringify({ mockTestId: natPrimary, answers: natBoundary.failAnswers }),
    })).json();
    check(
      `${natBoundary.failCount} questions (${natBoundary.failPoints}/${natBoundary.maxPoints} pts) fails at the boundary`,
      rFail.correct === natBoundary.failCount && rFail.passed === false,
      `correct=${rFail.correct}`,
    );

    const rPass = await (await req("/api/exam/submit", {
      method: "POST",
      body: JSON.stringify({ mockTestId: natPrimary, answers: natBoundary.passAnswers }),
    })).json();
    check(
      `${natBoundary.passCount} questions (${natBoundary.passPoints}/${natBoundary.maxPoints} pts) passes at the boundary`,
      rPass.correct === natBoundary.passCount && rPass.passed === true,
      `correct=${rPass.correct}`,
    );

    const retake = await req("/api/exam/submit", {
      method: "POST",
      body: JSON.stringify({ mockTestId: natPrimary, answers: natData.correct }),
    });
    const retakeBody = await retake.json();
    check(
      "mock test can be retaken",
      retake.status === 200 && retakeBody.passed === true,
      `status=${retake.status}`,
    );

    const natAttempt = await prisma.attempt.findFirst({
      where: { user: { email }, mockTestId: natPrimary },
      orderBy: { startedAt: "desc" },
    });
    const natSnapshot = (natAttempt?.config ?? {}) as {
      mockTestId?: string;
      mockTestNumber?: number;
      examTypeCode?: string;
      questionCount?: number;
      durationSec?: number;
      passRatio?: number;
    };
    check(
      "NAT attempt stores mock test and config snapshot",
      natAttempt?.examTypeId === natExamType.id &&
        natAttempt?.mockTestId === natPrimary &&
        natSnapshot.mockTestId === natPrimary &&
        natSnapshot.mockTestNumber === (natPrimaryRow?.order ?? 0) + 1 &&
        natSnapshot.examTypeCode === "NAT" &&
        natSnapshot.questionCount === natConfig.questionCount &&
        natSnapshot.durationSec === natConfig.durationSec &&
        natSnapshot.passRatio === natConfig.passRatio,
      JSON.stringify(natSnapshot),
    );

    // In-progress attempt persistence: start, resume, autosave and finish.
    const startRes = await req("/api/exam/start", {
      method: "POST",
      body: JSON.stringify({ mockTestId: natPrimary }),
    });
    const startBody = await startRes.json();
    check(
      "exam start creates a pending attempt",
      startRes.status === 200 &&
        typeof startBody.attemptId === "string" &&
        startBody.resumed === false,
      `status=${startRes.status}`,
    );

    const resumeRes = await req("/api/exam/start", {
      method: "POST",
      body: JSON.stringify({ mockTestId: natPrimary }),
    });
    const resumeBody = await resumeRes.json();
    check(
      "exam start resumes the open attempt",
      resumeRes.status === 200 &&
        resumeBody.attemptId === startBody.attemptId &&
        resumeBody.resumed === true,
      `status=${resumeRes.status}`,
    );

    const firstQuestionId = natData.questions[0]?.id;
    const pendingSession = {
      queue: natData.questions.slice(1).map((question) => question.id),
      skipped: [],
      order: natData.questions.map((question) => question.id),
      answers: firstQuestionId
        ? {
            [firstQuestionId]: {
              optionIds: natData.correct[firstQuestionId] ?? [],
              at: Date.now(),
            },
          }
        : {},
      skipCounts: {},
      startedAt: Date.now(),
      deadlineAt: Date.now() + 60_000,
      finishedAt: null,
    };
    const saveRes = startBody.attemptId
      ? await req(`/api/exam/${startBody.attemptId}`, {
          method: "PATCH",
          body: JSON.stringify({ session: pendingSession }),
        })
      : null;
    const savedRow = startBody.attemptId
      ? await prisma.attempt.findUnique({ where: { id: startBody.attemptId } })
      : null;
    const savedConfig = (savedRow?.config ?? {}) as { session?: { queue?: string[] } };
    check(
      "exam progress PATCH persists the session",
      saveRes?.status === 200 &&
        savedConfig.session?.queue?.length === pendingSession.queue.length,
      `status=${saveRes?.status}`,
    );

    const resumePage = await req(`/exam/start/${natPrimary}`);
    const resumePageHtml = await resumePage.text();
    check(
      "start page resumes an in-progress attempt",
      resumePage.status === 200 && resumePageHtml.includes(translate("bn", "exam.finish")),
      `status=${resumePage.status}`,
    );

    const finishRes = await req("/api/exam/submit", {
      method: "POST",
      body: JSON.stringify({
        mockTestId: natPrimary,
        attemptId: startBody.attemptId,
        answers: natData.correct,
      }),
    });
    const finishBody = await finishRes.json();
    check(
      "submitting finishes the started attempt",
      finishRes.status === 200 &&
        finishBody.attemptId === startBody.attemptId &&
        finishBody.passed === true,
      `status=${finishRes.status}`,
    );
    const finishedRow = startBody.attemptId
      ? await prisma.attempt.findUnique({ where: { id: startBody.attemptId } })
      : null;
    const finishedConfig = (finishedRow?.config ?? {}) as { session?: unknown };
    check(
      "finished attempt clears the saved session",
      Boolean(finishedRow?.finishedAt) && finishedConfig.session === undefined,
      `finishedAt=${finishedRow?.finishedAt ?? "null"}`,
    );

    const duplicateRes = await req("/api/exam/submit", {
      method: "POST",
      body: JSON.stringify({
        mockTestId: natPrimary,
        attemptId: startBody.attemptId,
        answers: natData.correct,
      }),
    });
    check(
      "resubmitting a finished attempt is rejected",
      duplicateRes.status === 409,
      `status=${duplicateRes.status}`,
    );

    // CSP mock test: its own config and fixed set.
    const cspData = await publishedQuestionData(cspKeep);
    const cspQuestionCount = cspConfig.questionCount;
    const cspBoundary = passBoundary(
      cspData.questions,
      cspData.correct,
      cspConfig.passRatio,
    );
    check(
      `CSP mock test exposes ${cspQuestionCount} questions`,
      cspData.questions.length === cspQuestionCount,
      `count=${cspData.questions.length}`,
    );

    const cspGood = await req("/api/exam/submit", {
      method: "POST",
      body: JSON.stringify({ mockTestId: cspKeep, answers: cspData.correct }),
    });
    const cspGoodBody = await cspGood.json();
    check("CSP mock test accepted", cspGood.status === 200, `status=${cspGood.status}`);
    check(
      `CSP all-correct scores ${cspQuestionCount}`,
      cspGoodBody.total === cspBoundary.maxPoints &&
        cspGoodBody.correct === cspQuestionCount,
      `total=${cspGoodBody.total} correct=${cspGoodBody.correct}`,
    );
    check(`CSP ${cspQuestionCount}/${cspQuestionCount} passes`, cspGoodBody.passed === true);

    const cspFail = await (await req("/api/exam/submit", {
      method: "POST",
      body: JSON.stringify({ mockTestId: cspKeep, answers: cspBoundary.failAnswers }),
    })).json();
    check(
      `CSP ${cspBoundary.failCount} questions (${cspBoundary.failPoints}/${cspBoundary.maxPoints} pts) fails at the boundary`,
      cspFail.correct === cspBoundary.failCount && cspFail.passed === false,
      `correct=${cspFail.correct}`,
    );

    const cspAttempt = await prisma.attempt.findFirst({
      where: { user: { email }, mockTestId: cspKeep },
      orderBy: { startedAt: "desc" },
    });
    const cspSnapshot = (cspAttempt?.config ?? {}) as {
      mockTestId?: string;
      mockTestNumber?: number;
      examTypeCode?: string;
      questionCount?: number;
      durationSec?: number;
      passRatio?: number;
    };
    check(
      "CSP attempt stores mock test and config snapshot",
      cspAttempt?.examTypeId === cspExamType.id &&
        cspAttempt?.mockTestId === cspKeep &&
        cspSnapshot.mockTestId === cspKeep &&
        cspSnapshot.mockTestNumber === (cspKeepAfter?.order ?? 0) + 1 &&
        cspSnapshot.examTypeCode === "CSP" &&
        cspSnapshot.questionCount === cspConfig.questionCount &&
        cspSnapshot.durationSec === cspConfig.durationSec &&
        cspSnapshot.passRatio === cspConfig.passRatio,
      JSON.stringify(cspSnapshot),
    );

    // Progress was recorded by those submissions.
    const progressCount = await prisma.progress.count({ where: { user: { email } } });
    check("progress rows written", progressCount > 0, `rows=${progressCount}`);

    // Dashboard reflects the attempts.
    const dash = await (await req("/dashboard")).text();
    const totalLabel = String(natBoundary.maxPoints).replace(".", "\\.");
    check("dashboard shows a score badge", new RegExp(`/(?:<!-- -->)?${totalLabel}`).test(dash));

    // Profile page and account password API.
    const profileRes = await req("/profile");
    const profileHtml = await profileRes.text();
    check(
      "profile page loads and shows the learner email",
      profileRes.status === 200 && profileHtml.includes(email),
      `status=${profileRes.status}`,
    );

    const setPwRes = await req("/api/account/password", {
      method: "POST",
      body: JSON.stringify({ newPassword: "another-password-123" }),
    });
    check(
      "set-password refuses when a password already exists",
      setPwRes.status === 409,
      `status=${setPwRes.status}`,
    );

    const anonProfile = await fetch(`${BASE}/profile`, { redirect: "manual" });
    check(
      "profile page requires authentication",
      anonProfile.status === 307 || anonProfile.status === 302 || anonProfile.status === 303,
      `status=${anonProfile.status}`,
    );

    const anonSetPw = await fetch(`${BASE}/api/account/password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ newPassword: "another-password-123" }),
    });
    check(
      "set-password requires authentication",
      anonSetPw.status === 401,
      `status=${anonSetPw.status}`,
    );

    // Settings persistence: examReminderDays + darkMode.
    const settingsPatch = await req("/api/settings", {
      method: "PATCH",
      body: JSON.stringify({
        uiLanguage: "bn",
        questionLanguage: "bn",
        showFrench: true,
        showTranslation: true,
        dailyGoal: 20,
        examDate: null,
        examReminderEnabled: true,
        examReminderDays: 5,
        streakReminderEnabled: true,
        darkMode: true,
      }),
    });
    const learnerUser = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });
    const settingsRow = learnerUser
      ? await prisma.userSettings.findUnique({ where: { userId: learnerUser.id } })
      : null;
    check(
      "settings PATCH persists examReminderDays and darkMode",
      settingsPatch.status === 200 &&
        settingsRow?.examReminderDays === 5 &&
        settingsRow?.darkMode === true,
      `status=${settingsPatch.status} days=${settingsRow?.examReminderDays} dark=${settingsRow?.darkMode}`,
    );
    const darkDash = await (await req("/dashboard")).text();
    check(
      "dark mode class is rendered on the page",
      /<html[^>]*class="[^"]*\bdark\b"/.test(darkDash),
    );

    const anonTheme = await fetch(`${BASE}/api/account/theme`, {
      method: "POST",
      headers: { "Content-Type": "application/json", origin: BASE },
      body: JSON.stringify({ darkMode: true }),
    });
    check(
      "theme toggle requires authentication",
      anonTheme.status === 401,
      `status=${anonTheme.status}`,
    );
    const themeToggle = await req("/api/account/theme", {
      method: "POST",
      body: JSON.stringify({ darkMode: false }),
    });
    const themeRow = learnerUser
      ? await prisma.userSettings.findUnique({ where: { userId: learnerUser.id } })
      : null;
    check(
      "header theme toggle persists darkMode",
      themeToggle.status === 200 && themeRow?.darkMode === false,
      `status=${themeToggle.status} dark=${themeRow?.darkMode}`,
    );

    // Email verification endpoints.
    const learnerVerified = await prisma.user.findUnique({
      where: { email },
      select: { emailVerified: true },
    });
    const sendVerify = await req("/api/auth/send-verification-email", {
      method: "POST",
      body: JSON.stringify({ email, callbackURL: "/profile?verified=1" }),
    });
    const sendVerifyBody = await sendVerify.json();
    check(
      "resend verification email respects the verification state",
      learnerVerified?.emailVerified
        ? sendVerify.status === 400
        : sendVerify.status === 200 && sendVerifyBody.status === true,
      `status=${sendVerify.status} verified=${learnerVerified?.emailVerified}`,
    );

    const badVerify = await fetch(
      `${BASE}/api/auth/verify-email?token=invalid-token&callbackURL=${encodeURIComponent("/profile?verified=1")}`,
      { redirect: "manual" },
    );
    const badVerifyLocation = badVerify.headers.get("location") ?? "";
    check(
      "invalid verification token redirects with an error",
      (badVerify.status === 307 || badVerify.status === 302 || badVerify.status === 303) &&
        badVerifyLocation.includes("/profile?verified=1") &&
        badVerifyLocation.includes("error="),
      `status=${badVerify.status} location=${badVerifyLocation}`,
    );

    // Back to admin for question editor checks.
    await prisma.user.update({ where: { email }, data: { role: "ADMIN" } });

    const newQ = await req("/admin/questions/new");
    check("question editor loads", newQ.status === 200, `status=${newQ.status}`);
    const editorHtml = await newQ.text();
    const siteSetting = await prisma.siteSetting.findUnique({
      where: { id: "default" },
      select: { defaultUiLanguage: true },
    });
    const lang = (siteSetting?.defaultUiLanguage ?? "bn") as "fr" | "bn" | "en" | "ar" | "ps";
    check(
      "editor offers another part",
      editorHtml.includes(translate(lang, "admin.addAnotherPart")),
      `len=${editorHtml.length}`,
    );
    check(
      "editor offers a content type",
      editorHtml.includes(translate(lang, "admin.contentType")),
      `len=${editorHtml.length}`,
    );

    // Create a question through the admin API.
    const submodule = await prisma.submodule.findFirst({ where: { code: "histoire" } });
    const created = await req("/api/admin/questions", {
      method: "POST",
      body: JSON.stringify({
        kind: "KNOWLEDGE",
        status: "PUBLISHED",
        submoduleId: submodule.id,
        text: { fr: "Test — quelle est la capitale de la France ?", bn: "পরীক্ষা প্রশ্ন", en: "Test question", ar: "سؤال اختبار", ps: "" },
        explanation: { fr: "Paris.", bn: "প্যারি।", en: "Paris.", ar: "باريس.", ps: "" },
        options: [
          { isCorrect: true, text: { fr: "Paris", bn: "প্যারি", en: "Paris", ar: "باريس", ps: "" } },
          { isCorrect: false, text: { fr: "Lyon", bn: "লিওঁ", en: "Lyon", ar: "ليون", ps: "" } },
          { isCorrect: false, text: { fr: "Nice", bn: "নিস", en: "Nice", ar: "نيس", ps: "" } },
          { isCorrect: false, text: { fr: "Lille", bn: "লিল", en: "Lille", ar: "ليل", ps: "" } },
        ],
      }),
    });
    const createdBody = await created.json();
    createdQuestionId = createdBody.id;
    check(
      "admin can create a question",
      created.status === 200 && Boolean(createdBody.id),
      JSON.stringify(createdBody).slice(0, 100),
    );

    // Validation rejects two correct answers.
    const invalid = await req("/api/admin/questions", {
      method: "POST",
      body: JSON.stringify({
        submoduleId: submodule.id,
        text: { fr: "Invalid" },
        options: [
          { isCorrect: true, text: { fr: "A" } },
          { isCorrect: true, text: { fr: "B" } },
          { isCorrect: false, text: { fr: "C" } },
          { isCorrect: false, text: { fr: "D" } },
        ],
      }),
    });
    check("admin rejects two correct answers", invalid.status === 422, `status=${invalid.status}`);

    // Three options are allowed: the editor supports 2+ answers.
    const threeOptions = await req("/api/admin/questions", {
      method: "POST",
      body: JSON.stringify({
        submoduleId: submodule.id,
        text: { fr: "Only three" },
        options: [
          { isCorrect: true, text: { fr: "A" } },
          { isCorrect: false, text: { fr: "B" } },
          { isCorrect: false, text: { fr: "C" } },
        ],
      }),
    });
    const threeOptionsBody = await threeOptions.json();
    check("admin accepts three options", threeOptions.status === 200, `status=${threeOptions.status}`);
    if (threeOptionsBody.id) {
      await prisma.question.delete({ where: { id: threeOptionsBody.id } });
    }

    // A learner cannot create questions.
    await prisma.user.update({ where: { email }, data: { role: "LEARNER" } });
    const forbidden = await req("/api/admin/questions", {
      method: "POST",
      body: JSON.stringify({ submoduleId: submodule.id, text: { fr: "x" }, options: [] }),
    });
    check("learner cannot create questions", forbidden.status === 403, `status=${forbidden.status}`);

    // Question reports: learner submits, duplicate rejected, admin resolves, anonymous allowed.
    const reportQuestion = await prisma.question.findFirst({
      where: { status: "PUBLISHED", kind: "KNOWLEDGE" },
      select: { id: true },
    });
    if (!reportQuestion) throw new Error("No published question found for report checks.");
    const reportMessage = "Please double-check this question and its explanation.";

    const reportCreate = await req("/api/reports", {
      method: "POST",
      body: JSON.stringify({
        questionId: reportQuestion.id,
        reason: "WRONG_ANSWER",
        message: reportMessage,
      }),
    });
    const reportCreateBody = await reportCreate.json();
    createdReportId = reportCreateBody.id;
    check(
      "learner can report a question",
      reportCreate.status === 201 && Boolean(reportCreateBody.id),
      `status=${reportCreate.status}`,
    );

    const reportDuplicate = await req("/api/reports", {
      method: "POST",
      body: JSON.stringify({
        questionId: reportQuestion.id,
        reason: "WRONG_ANSWER",
        message: reportMessage,
      }),
    });
    check(
      "duplicate open report is rejected",
      reportDuplicate.status === 409,
      `status=${reportDuplicate.status}`,
    );

    await prisma.user.update({ where: { email }, data: { role: "ADMIN" } });
    const reportsPage = await req("/admin/reports");
    const reportsHtml = await reportsPage.text();
    check(
      "admin reports page lists the report",
      reportsPage.status === 200 && reportsHtml.includes(reportMessage),
      `status=${reportsPage.status}`,
    );

    const resolveReport = await req(`/api/admin/reports/${createdReportId}`, {
      method: "PATCH",
      body: JSON.stringify({ action: "resolve" }),
    });
    const resolveReportBody = await resolveReport.json();
    check(
      "admin can resolve a report",
      resolveReport.status === 200 && resolveReportBody.status === "RESOLVED",
      `status=${resolveReport.status}`,
    );

    const resolvedRow = createdReportId
      ? await prisma.report.findUnique({
          where: { id: createdReportId },
          select: { status: true, resolvedBy: true, resolvedAt: true },
        })
      : null;
    check(
      "resolved report records resolver",
      resolvedRow?.status === "RESOLVED" &&
        Boolean(resolvedRow?.resolvedBy) &&
        Boolean(resolvedRow?.resolvedAt),
    );

    const reResolve = await req(`/api/admin/reports/${createdReportId}`, {
      method: "PATCH",
      body: JSON.stringify({ action: "dismiss" }),
    });
    check(
      "handled report cannot be updated again",
      reResolve.status === 400,
      `status=${reResolve.status}`,
    );

    await prisma.user.update({ where: { email }, data: { role: "LEARNER" } });
    const forbiddenResolve = await req(`/api/admin/reports/${createdReportId}`, {
      method: "PATCH",
      body: JSON.stringify({ action: "dismiss" }),
    });
    check(
      "learner cannot resolve reports",
      forbiddenResolve.status === 403,
      `status=${forbiddenResolve.status}`,
    );

    const anonReport = await fetch(`${BASE}/api/reports`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        origin: BASE,
        "x-forwarded-for": TEST_IP,
        "x-captcha-response": TEST_CAPTCHA_TOKEN,
      },
      body: JSON.stringify({
        questionId: reportQuestion.id,
        reason: "TYPO",
        message: "Anonymous report to check the typo flow.",
        captchaToken: TEST_CAPTCHA_TOKEN,
      }),
    });
    const anonReportBody = await anonReport.json();
    createdAnonReportId = anonReportBody.id;
    check(
      "anonymous visitor can report a question",
      anonReport.status === 201 && Boolean(anonReportBody.id),
      `status=${anonReport.status}`,
    );
    const anonRow = createdAnonReportId
      ? await prisma.report.findUnique({
          where: { id: createdAnonReportId },
          select: { userId: true, status: true },
        })
      : null;
    check(
      "anonymous report has no user id",
      anonRow?.userId === null && anonRow?.status === "OPEN",
    );

    // Rate limiting (DB-backed): the 6th anonymous report from one IP is throttled.
    const limitIp = `203.0.113.${Math.floor(Math.random() * 240) + 10}`;
    let limitStatus = 0;
    for (let attempt = 0; attempt < 6; attempt++) {
      const res = await fetch(`${BASE}/api/reports`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          origin: BASE,
          "x-forwarded-for": limitIp,
          "x-captcha-response": TEST_CAPTCHA_TOKEN,
        },
        body: JSON.stringify({
          questionId: "does-not-exist",
          reason: "OTHER",
          message: "Rate limit probe message",
          captchaToken: TEST_CAPTCHA_TOKEN,
        }),
      });
      if (res.status === 429) limitStatus = 429;
    }
    const limitRow = await prisma.rateLimit.findUnique({
      where: { key: `report:ip:${limitIp}` },
    });
    check(
      "anonymous report endpoint rate-limits repeated requests",
      limitStatus === 429,
      `status=${limitStatus}`,
    );
    check(
      "rate limit counters persist in the database",
      limitRow?.count === 5,
      `count=${limitRow?.count ?? "missing"}`,
    );

    // B2B licence: public sample exports and quote request lifecycle.
    const sampleJsonRes = await fetch(`${BASE}/api/organismes/echantillon?format=json`);
    const sampleJson = (await sampleJsonRes.json()) as Array<{
      sourceRef?: string | null;
      moduleCode?: string;
    }>;
    const sampleModules = new Set(sampleJson.map((item) => item.moduleCode ?? ""));
    const samplePaths = new Set(
      sampleJson
        .map((item) => (item.sourceRef ?? "").split(":")[1] ?? "")
        .filter(Boolean),
    );
    check(
      "sample JSON has 15 questions across 5 themes and 3 pathways",
      sampleJsonRes.status === 200 &&
        sampleJson.length === 15 &&
        sampleModules.size === 5 &&
        samplePaths.size === 3,
      `status=${sampleJsonRes.status} count=${sampleJson.length} modules=${sampleModules.size} paths=${samplePaths.size}`,
    );

    const sampleCsvRes = await fetch(`${BASE}/api/organismes/echantillon?format=csv`);
    const sampleCsv = await sampleCsvRes.text();
    const sampleCsvRows = (sampleCsv.match(/^examen-civique-2026:/gm) ?? []).length;
    check(
      "sample CSV downloads with 15 rows",
      sampleCsvRes.status === 200 &&
        (sampleCsvRes.headers.get("content-type") ?? "").includes("text/csv") &&
        sampleCsvRows === 15,
      `status=${sampleCsvRes.status} rows=${sampleCsvRows}`,
    );

    const sampleMoodleRes = await fetch(`${BASE}/api/organismes/echantillon?format=moodle`);
    const sampleMoodle = await sampleMoodleRes.text();
    const sampleMoodleQuestions = (sampleMoodle.match(/<question type="multichoice">/g) ?? [])
      .length;
    check(
      "sample Moodle XML contains 15 questions",
      sampleMoodleRes.status === 200 &&
        sampleMoodle.includes("<quiz>") &&
        sampleMoodleQuestions === 15,
      `status=${sampleMoodleRes.status} questions=${sampleMoodleQuestions}`,
    );

    const learnerExport = await req("/api/admin/questions/export?format=json");
    check(
      "learner cannot export the question bank",
      learnerExport.status === 403,
      `status=${learnerExport.status}`,
    );

    await prisma.user.update({ where: { email }, data: { role: "ADMIN" } });
    const adminExport = await req(
      "/api/admin/questions/export?format=csv&exam=naturalisation",
    );
    const adminExportCsv = await adminExport.text();
    check(
      "admin exports a pathway CSV",
      adminExport.status === 200 &&
        (adminExport.headers.get("content-type") ?? "").includes("text/csv") &&
        adminExportCsv.includes("examen-civique-2026:NAT:"),
      `status=${adminExport.status}`,
    );

    const leadPayload = {
      orgName: "Association Test",
      contactName: "Test Contact",
      email: "lead@example.com",
      phone: "+33123456789",
      learners: 25,
      message: "We need the official question bank for 25 learners.",
      captchaToken: TEST_CAPTCHA_TOKEN,
    };
    const leadCreate = await fetch(`${BASE}/api/organismes/demandes`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        origin: BASE,
        "x-forwarded-for": TEST_IP,
        "x-captcha-response": TEST_CAPTCHA_TOKEN,
      },
      body: JSON.stringify(leadPayload),
    });
    const leadCreateBody = await leadCreate.json();
    createdLeadId = leadCreateBody.id;
    check(
      "visitor can submit a B2B quote request",
      leadCreate.status === 201 && Boolean(leadCreateBody.id),
      `status=${leadCreate.status}`,
    );

    const leadInvalid = await fetch(`${BASE}/api/organismes/demandes`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        origin: BASE,
        "x-forwarded-for": TEST_IP,
        "x-captcha-response": TEST_CAPTCHA_TOKEN,
      },
      body: JSON.stringify({ ...leadPayload, message: "short" }),
    });
    check(
      "invalid B2B request is rejected",
      leadInvalid.status === 400,
      `status=${leadInvalid.status}`,
    );

    const leadsPage = await req("/admin/leads");
    const leadsHtml = await leadsPage.text();
    check(
      "admin leads page lists the new request",
      leadsPage.status === 200 && leadsHtml.includes("Association Test"),
      `status=${leadsPage.status}`,
    );

    const leadUpdate = await req(`/api/admin/leads/${createdLeadId}`, {
      method: "PATCH",
      body: JSON.stringify({ status: "CONTACTED" }),
    });
    const leadUpdateBody = await leadUpdate.json();
    check(
      "admin can update a lead status",
      leadUpdate.status === 200 && leadUpdateBody.status === "CONTACTED",
      `status=${leadUpdate.status}`,
    );
    const leadRow = createdLeadId
      ? await prisma.b2BLead.findUnique({
          where: { id: createdLeadId },
          select: { status: true },
        })
      : null;
    check("lead status persisted", leadRow?.status === "CONTACTED");

    await prisma.user.update({ where: { email }, data: { role: "LEARNER" } });
    const leadForbidden = await req(`/api/admin/leads/${createdLeadId}`, {
      method: "PATCH",
      body: JSON.stringify({ status: "WON" }),
    });
    check(
      "learner cannot update leads",
      leadForbidden.status === 403,
      `status=${leadForbidden.status}`,
    );

    // Changelog CRUD + public page; cron reminders guard.
    await prisma.user.update({ where: { email }, data: { role: "ADMIN" } });
    const changelogCreate = await req("/api/admin/changelog", {
      method: "POST",
      body: JSON.stringify({
        version: "test-1",
        titleFr: "Mise à jour de test",
        titleBn: "",
        titleEn: "Test update",
        titleAr: "",
        bodyFr: "Contenu de test pour le journal des modifications.",
        bodyBn: "",
        bodyEn: "Test body for the changelog.",
        bodyAr: "",
      }),
    });
    const changelogCreateBody = await changelogCreate.json();
    createdChangelogId = changelogCreateBody.id;
    check(
      "admin can create a changelog entry",
      changelogCreate.status === 200 && Boolean(changelogCreateBody.id),
      `status=${changelogCreate.status}`,
    );

    const publicChangelog = await fetch(`${BASE}/fr/changelog`);
    const publicChangelogHtml = await publicChangelog.text();
    check(
      "public changelog lists the entry",
      publicChangelog.status === 200 && publicChangelogHtml.includes("Mise à jour de test"),
      `status=${publicChangelog.status}`,
    );

    const changelogUpdate = await req(`/api/admin/changelog/${createdChangelogId}`, {
      method: "PATCH",
      body: JSON.stringify({
        version: "test-2",
        titleFr: "Mise à jour de test modifiée",
        titleBn: "",
        titleEn: "Test update",
        titleAr: "",
        bodyFr: "Contenu de test mis à jour.",
        bodyBn: "",
        bodyEn: "Updated test body.",
        bodyAr: "",
      }),
    });
    const changelogRow = createdChangelogId
      ? await prisma.changelog.findUnique({
          where: { id: createdChangelogId },
          select: { version: true, titleFr: true },
        })
      : null;
    check(
      "admin can update a changelog entry",
      changelogUpdate.status === 200 &&
        changelogRow?.version === "test-2" &&
        changelogRow?.titleFr === "Mise à jour de test modifiée",
      `status=${changelogUpdate.status}`,
    );

    const changelogDelete = await req(`/api/admin/changelog/${createdChangelogId}`, {
      method: "DELETE",
    });
    check(
      "admin can delete a changelog entry",
      changelogDelete.status === 200,
      `status=${changelogDelete.status}`,
    );
    createdChangelogId = undefined;

    await prisma.user.update({ where: { email }, data: { role: "LEARNER" } });
    const changelogForbidden = await req("/api/admin/changelog", {
      method: "POST",
      body: JSON.stringify({ version: "x", titleFr: "x", bodyFr: "x" }),
    });
    check(
      "learner cannot create changelog entries",
      changelogForbidden.status === 403,
      `status=${changelogForbidden.status}`,
    );

    const resetRequest = await req("/api/auth/request-password-reset", {
      method: "POST",
      body: JSON.stringify({
        email: `unknown-${Date.now()}@example.com`,
        redirectTo: "/reset-password",
      }),
    });
    const resetRequestBody = await resetRequest.json();
    check(
      "password reset request returns a generic response",
      resetRequest.status === 200 && resetRequestBody.status === true,
      `status=${resetRequest.status}`,
    );

    const cronWithoutAuth = await fetch(`${BASE}/api/cron/reminders`);
    check(
      "cron reminders endpoint is protected",
      cronWithoutAuth.status === 401 || cronWithoutAuth.status === 503,
      `status=${cronWithoutAuth.status}`,
    );
  } finally {
    // Clean up throwaway content, mock tests, and user.
    if (createdQuestionId) {
      await prisma.question.delete({ where: { id: createdQuestionId } }).catch(() => {});
    }
    if (createdChangelogId) {
      await prisma.changelog.delete({ where: { id: createdChangelogId } }).catch(() => {});
    }
    if (createdLeadId) {
      await prisma.b2BLead.delete({ where: { id: createdLeadId } }).catch(() => {});
    }
    const reportIds = [createdReportId, createdAnonReportId].filter(
      (id): id is string => Boolean(id),
    );
    if (reportIds.length > 0) {
      await prisma.report.deleteMany({ where: { id: { in: reportIds } } }).catch(() => {});
    }
    const user = await prisma.user.findUnique({ where: { email } });
    if (user) {
      await prisma.user.delete({ where: { id: user.id } }).catch(() => {});
    }
    if (createdMockTestIds.length > 0) {
      await prisma.mockTest
        .deleteMany({ where: { id: { in: createdMockTestIds } } })
        .catch(() => {});
    }
  }

  console.log(results.join("\n"));
  const failed = results.filter((r) => r.startsWith("FAIL")).length;
  console.log(`\n${results.length - failed}/${results.length} checks passed`);
  if (failed) process.exitCode = 1;
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
