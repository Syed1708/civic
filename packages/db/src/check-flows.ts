import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const BASE = "http://localhost:3000";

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
      ...(options.headers ?? {}),
    },
  });
  absorb(res);
  return res;
}

const results = [];
const check = (name, ok, extra = "") =>
  results.push(`${ok ? "PASS" : "FAIL"}  ${name}${extra ? ` — ${extra}` : ""}`);

async function main() {
  // Sign up a fresh learner.
  const email = `exam${Date.now()}@example.com`;
  await req("/api/auth/sign-up/email", {
    method: "POST",
    body: JSON.stringify({ name: "Exam Tester", email, password: "password1234" }),
  });

  // Pull a real set of 40 questions straight from the database.
  const rows = await prisma.question.findMany({
    where: { status: "PUBLISHED" },
    take: 40,
    include: { options: true },
  });
  const questionIds = rows.map((r) => r.id);
  const correctAnswers = Object.fromEntries(
    rows.map((r) => {
      const id = r.options.find((o) => o.isCorrect)?.id;
      return [r.id, id ? [id] : []];
    }),
  );

  // All correct -> 40/40 pass.
  const good = await req("/api/exam/submit", {
    method: "POST",
    body: JSON.stringify({ questionIds, answers: correctAnswers }),
  });
  const goodBody = await good.json();
  check("full exam accepted", good.status === 200, good.status);
  check("all-correct total is 40", goodBody.total === 40, `total=${goodBody.total}`);
  check("all-correct scores 40", goodBody.correct === 40, `correct=${goodBody.correct}`);
  check("40/40 passes", goodBody.passed === true);

  // All wrong -> 0/40 fail.
  const wrongAnswers = Object.fromEntries(
    rows.map((r) => {
      const id = r.options.find((o) => !o.isCorrect)?.id;
      return [r.id, id ? [id] : []];
    }),
  );
  const bad = await req("/api/exam/submit", {
    method: "POST",
    body: JSON.stringify({ questionIds, answers: wrongAnswers }),
  });
  const badBody = await bad.json();
  check("all-wrong scores 0", badBody.correct === 0, `correct=${badBody.correct}`);
  check("all-wrong fails", badBody.passed === false);

  // 31 correct + 9 wrong must fail; 32 correct must pass.
  const ids31 = questionIds.slice(0, 31);
  const a31 = Object.fromEntries(ids31.map((id) => [id, correctAnswers[id]]));
  const r31 = await (await req("/api/exam/submit", {
    method: "POST",
    body: JSON.stringify({ questionIds, answers: a31 }),
  })).json();
  check("31/40 fails at the boundary", r31.correct === 31 && r31.passed === false, `correct=${r31.correct}`);

  const ids32 = questionIds.slice(0, 32);
  const a32 = Object.fromEntries(ids32.map((id) => [id, correctAnswers[id]]));
  const r32 = await (await req("/api/exam/submit", {
    method: "POST",
    body: JSON.stringify({ questionIds, answers: a32 }),
  })).json();
  check("32/40 passes at the boundary", r32.correct === 32 && r32.passed === true, `correct=${r32.correct}`);

  // Progress was recorded by those submissions.
  const progressCount = await prisma.progress.count({
    where: { user: { email } },
  });
  check("progress rows written", progressCount > 0, `rows=${progressCount}`);

  // Dashboard reflects the attempts.
  const dash = await (await req("/dashboard")).text();
  check("dashboard shows a score badge", /\d+\/40/.test(dash));

  // Admin gate: promote then reach the panel.
  await prisma.user.update({ where: { email }, data: { role: "ADMIN" } });
  const admin = await req("/admin");
  check("admin reachable for ADMIN role", admin.status === 200, `status=${admin.status}`);
  const adminHtml = await admin.text();
  const hasAdminHeading =
    adminHtml.includes("প্রশ্ন") || adminHtml.includes("Questions") || adminHtml.includes("Questions".toLowerCase());
  check("admin lists questions", hasAdminHeading, `len=${adminHtml.length}`);

  const newQ = await req("/admin/questions/new");
  check("question editor loads", newQ.status === 200, `status=${newQ.status}`);
  const editorHtml = await newQ.text();
  check(
    "editor offers another part",
    editorHtml.includes("Ajouter une autre partie"),
    `len=${editorHtml.length}`,
  );
  check(
    "editor offers a content type",
    editorHtml.includes("Type de contenu"),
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
  check("admin can create a question", created.status === 200 && Boolean(createdBody.id), JSON.stringify(createdBody).slice(0, 100));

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

  // Clean up the throwaway question and user.
  if (createdBody.id) await prisma.question.delete({ where: { id: createdBody.id } });
  const user = await prisma.user.findUnique({ where: { email } });
  if (user) await prisma.user.delete({ where: { id: user.id } });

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
