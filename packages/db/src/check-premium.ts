import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const BASE = "http://localhost:3000";

type ReqFn = (path: string, options?: RequestInit) => Promise<Response>;

function makeClient(): ReqFn {
  const jar = new Map<string, string>();
  const cookieHeader = () =>
    [...jar.entries()].map(([key, value]) => `${key}=${value}`).join("; ");

  return async (requestPath, options = {}) => {
    const response = await fetch(BASE + requestPath, {
      ...options,
      redirect: "manual",
      headers: {
        "Content-Type": "application/json",
        ...(jar.size ? { cookie: cookieHeader() } : {}),
        origin: BASE,
        ...(options.headers ?? {}),
      },
    });
    for (const raw of response.headers.getSetCookie?.() ?? []) {
      const [pair] = raw.split(";");
      const index = pair.indexOf("=");
      if (index > 0) {
        jar.set(pair.slice(0, index).trim(), pair.slice(index + 1).trim());
      }
    }
    return response;
  };
}

const results: string[] = [];
const check = (name: string, ok: boolean, extra = "") =>
  results.push(`${ok ? "PASS" : "FAIL"}  ${name}${extra ? ` — ${extra}` : ""}`);

async function signUp(req: ReqFn, name: string, email: string) {
  return req("/api/auth/sign-up/email", {
    method: "POST",
    body: JSON.stringify({ name, email, password: "password1234" }),
  });
}

async function signIn(req: ReqFn, email: string) {
  return req("/api/auth/sign-in/email", {
    method: "POST",
    body: JSON.stringify({ email, password: "password1234" }),
  });
}

async function sessionUser(req: ReqFn) {
  const response = await req("/api/auth/get-session");
  const data = (await response.json().catch(() => null)) as
    | { user?: { id?: string; email?: string } }
    | null;
  return data?.user ?? null;
}

async function main() {
  const stamp = Date.now();
  const learnerEmail = `premlearner${stamp}@example.com`;
  const adminEmail = `premadmin${stamp}@example.com`;

  try {
    const learner = makeClient();
    const signUpRes = await signUp(learner, "Premium Tester", learnerEmail);
    check("learner sign-up", signUpRes.ok, `status=${signUpRes.status}`);

    const learnerRow = await prisma.user.findUnique({ where: { email: learnerEmail } });
    if (!learnerRow) throw new Error("learner row missing after sign-up");

    const freeQuestion = await prisma.question.findFirst({
      where: {
        status: "PUBLISHED",
        submodules: { some: { submodule: { module: { code: "valeurs" } } } },
      },
      include: { options: true },
    });
    const premiumQuestion = await prisma.question.findFirst({
      where: {
        status: "PUBLISHED",
        submodules: { some: { submodule: { module: { code: "institutions" } } } },
      },
      include: { options: true },
    });
    if (!freeQuestion || !premiumQuestion) throw new Error("seed questions missing");

    const correctFree = freeQuestion.options.find((o) => o.isCorrect);
    const correctPremium = premiumQuestion.options.find((o) => o.isCorrect);

    const freeAnswer = await learner("/api/practice/answer", {
      method: "POST",
      body: JSON.stringify({
        questionId: freeQuestion.id,
        optionIds: correctFree ? [correctFree.id] : [],
        elapsedMs: 1000,
      }),
    });
    check("free learner can answer valeurs question", freeAnswer.status === 200, `status=${freeAnswer.status}`);

    const premiumAnswerBefore = await learner("/api/practice/answer", {
      method: "POST",
      body: JSON.stringify({
        questionId: premiumQuestion.id,
        optionIds: correctPremium ? [correctPremium.id] : [],
        elapsedMs: 1000,
      }),
    });
    const beforeBody = (await premiumAnswerBefore.json().catch(() => ({}))) as { error?: string };
    check(
      "free learner blocked from premium question API",
      premiumAnswerBefore.status === 403 && beforeBody.error === "premium_required",
      `status=${premiumAnswerBefore.status} error=${beforeBody.error ?? "none"}`,
    );

    const freeModulePage = await learner("/modules/valeurs");
    const freeModuleHtml = await freeModulePage.text();
    check(
      "free module detail is open",
      freeModulePage.status === 200 && freeModuleHtml.includes("/practice/valeurs"),
      `status=${freeModulePage.status}`,
    );

    const premiumModulePage = await learner("/modules/institutions");
    const premiumModuleHtml = await premiumModulePage.text();
    check(
      "premium module detail is locked",
      premiumModulePage.status === 200 && !premiumModuleHtml.includes("/practice/institutions"),
      `status=${premiumModulePage.status}`,
    );

    const activeMock = await prisma.mockTest.findFirst({
      where: { isActive: true, examConfig: { isActive: true } },
      select: { id: true },
    });
    if (activeMock) {
      const examSubmit = await learner("/api/exam/submit", {
        method: "POST",
        body: JSON.stringify({ mockTestId: activeMock.id, answers: {} }),
      });
      const examBody = (await examSubmit.json().catch(() => ({}))) as { error?: string };
      check(
        "free learner blocked from exam submit API",
        examSubmit.status === 403 && examBody.error === "premium_required",
        `status=${examSubmit.status} error=${examBody.error ?? "none"}`,
      );
    }

    const requestOne = await learner("/api/access-requests", {
      method: "POST",
      body: JSON.stringify({
        message: "Je n'ai pas les moyens de payer cet acces, merci de m'aider.",
      }),
    });
    const requestOneBody = (await requestOne.json().catch(() => ({}))) as { id?: string; error?: string };
    check(
      "learner can submit free-access request",
      requestOne.ok && Boolean(requestOneBody.id),
      `status=${requestOne.status}`,
    );

    const duplicate = await learner("/api/access-requests", {
      method: "POST",
      body: JSON.stringify({
        message: "Deuxieme demande identique pour verifier le blocage.",
      }),
    });
    check("duplicate pending request is rejected", !duplicate.ok, `status=${duplicate.status}`);

    // Admin account + approval.
    const admin = makeClient();
    const adminSignUp = await signUp(admin, "Premium Admin", adminEmail);
    check("admin sign-up", adminSignUp.ok, `status=${adminSignUp.status}`);
    await prisma.user.update({ where: { email: adminEmail }, data: { role: "ADMIN" } });
    await signIn(admin, adminEmail);

    if (requestOneBody.id) {
      const patch = await admin(`/api/admin/access-requests/${requestOneBody.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          action: "approve",
          durationDays: 90,
          note: "Accorde pour 90 jours.",
        }),
      });
      check("admin can approve access request", patch.status === 200, `status=${patch.status}`);

      const entitlement = await prisma.entitlement.findFirst({
        where: {
          userId: learnerRow.id,
          status: "active",
          provider: "manual",
          providerRef: requestOneBody.id,
        },
      });
      check(
        "approval grants manual entitlement",
        Boolean(entitlement?.currentPeriodEnd && entitlement.currentPeriodEnd > new Date()),
      );

      const premiumAnswerAfter = await learner("/api/practice/answer", {
        method: "POST",
        body: JSON.stringify({
          questionId: premiumQuestion.id,
          optionIds: correctPremium ? [correctPremium.id] : [],
          elapsedMs: 1000,
        }),
      });
      check(
        "approved learner can answer premium question",
        premiumAnswerAfter.status === 200,
        `status=${premiumAnswerAfter.status}`,
      );

      const requestTwo = await learner("/api/access-requests", {
        method: "POST",
        body: JSON.stringify({
          message: "Nouvelle demande apres approbation pour tester le refus.",
        }),
      });
      const requestTwoBody = (await requestTwo.json().catch(() => ({}))) as { id?: string };
      if (requestTwoBody.id) {
        const deny = await admin(`/api/admin/access-requests/${requestTwoBody.id}`, {
          method: "PATCH",
          body: JSON.stringify({ action: "deny", note: "Refus de test." }),
        });
        check("admin can deny access request", deny.status === 200, `status=${deny.status}`);
      } else {
        check("admin can deny access request", false, `status=${requestTwo.status}`);
      }
    }

    // One-device rule: a new learner login invalidates the previous session.
    const secondDevice = makeClient();
    const secondSignIn = await signIn(secondDevice, learnerEmail);
    check("learner second-device sign-in", secondSignIn.ok, `status=${secondSignIn.status}`);
    const oldSession = await sessionUser(learner);
    const newSession = await sessionUser(secondDevice);
    check(
      "new learner login revokes previous session",
      !oldSession && Boolean(newSession?.email),
      `old=${oldSession ? "active" : "none"} new=${newSession ? "active" : "none"}`,
    );

    // Admin sessions stay multi-device.
    const adminDeviceTwo = makeClient();
    const adminSecond = await signIn(adminDeviceTwo, adminEmail);
    const adminSessionOne = await sessionUser(admin);
    const adminSessionTwo = await sessionUser(adminDeviceTwo);
    check(
      "admin login keeps other admin sessions active",
      adminSecond.ok && Boolean(adminSessionOne) && Boolean(adminSessionTwo),
      `first=${adminSessionOne ? "active" : "none"} second=${adminSessionTwo ? "active" : "none"}`,
    );

    // Stripe guard: invalid consent must never reach Stripe.
    const checkout = await secondDevice("/api/billing/checkout", {
      method: "POST",
      body: JSON.stringify({ acceptTerms: false, waiveWithdrawal: false }),
    });
    const checkoutBody = (await checkout.json().catch(() => ({}))) as { error?: string };
    check(
      "checkout rejects missing consent or unavailable Stripe",
      checkout.status === 422 ||
        (checkout.status === 503 && checkoutBody.error === "stripe_unavailable"),
      `status=${checkout.status} error=${checkoutBody.error ?? "none"}`,
    );
  } finally {
    await prisma.user.deleteMany({ where: { email: { in: [learnerEmail, adminEmail] } } });
    await prisma.$disconnect();
  }

  for (const line of results) console.log(line);
  const failures = results.filter((line) => line.startsWith("FAIL"));
  console.log(failures.length === 0 ? "\nRESULT: PASS" : `\nRESULT: FAIL (${failures.length})`);
  if (failures.length > 0) process.exitCode = 1;
}

main().catch(async (error) => {
  console.error(error);
  process.exitCode = 1;
  await prisma.$disconnect();
});
