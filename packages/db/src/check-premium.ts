import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const BASE = "http://localhost:3000";
const TEST_NET = Math.floor(Math.random() * 200) + 10;
let clientIpCounter = 0;

type ReqFn = (path: string, options?: RequestInit) => Promise<Response>;

function makeClient(): ReqFn {
  const jar = new Map<string, string>();
  const clientIp = `198.51.${TEST_NET}.${(clientIpCounter++ % 240) + 10}`;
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
        "x-forwarded-for": clientIp,
        "x-captcha-response": "XXXX.DUMMY.TOKEN.XXXX",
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
  const response = await req("/api/auth/sign-up/email", {
    method: "POST",
    body: JSON.stringify({
      name,
      email,
      password: "password1234",
      callbackURL: "/login?verified=1",
    }),
  });
  if (response.ok) {
    const data = (await response.clone().json().catch(() => null)) as
      | { token?: string | null }
      | null;
    if (data && data.token === null) {
      await prisma.user.update({ where: { email }, data: { emailVerified: true } });
      await req("/api/auth/sign-in/email", {
        method: "POST",
        body: JSON.stringify({ email, password: "password1234" }),
      });
    }
  }
  return response;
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
  const otherEmail = `premother${stamp}@example.com`;
  let approvedEntitlementId: string | undefined;

  try {
    const learner = makeClient();
    const signUpRes = await signUp(learner, "Premium Tester", learnerEmail);
    check("learner sign-up", signUpRes.ok, `status=${signUpRes.status}`);

    const learnerRow = await prisma.user.findUnique({ where: { email: learnerEmail } });
    if (!learnerRow) throw new Error("learner row missing after sign-up");

    const loginAfterSignup = await prisma.user.findUnique({
      where: { id: learnerRow.id },
      select: {
        lastLoginAt: true,
        loginCount: true,
        _count: { select: { loginEvents: true } },
      },
    });
    check(
      "sign-up records login history and last login",
      Boolean(loginAfterSignup?.lastLoginAt) &&
        (loginAfterSignup?.loginCount ?? 0) >= 1 &&
        (loginAfterSignup?._count.loginEvents ?? 0) >= 1,
      `count=${loginAfterSignup?.loginCount ?? 0} events=${loginAfterSignup?._count.loginEvents ?? 0}`,
    );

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
      approvedEntitlementId = entitlement?.id;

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

    const loginAfterSecond = await prisma.user.findUnique({
      where: { id: learnerRow.id },
      select: { loginCount: true, _count: { select: { loginEvents: true } } },
    });
    check(
      "second login increments login count and history",
      (loginAfterSecond?.loginCount ?? 0) >= 2 &&
        (loginAfterSecond?._count.loginEvents ?? 0) >= 2,
      `count=${loginAfterSecond?.loginCount ?? 0} events=${loginAfterSecond?._count.loginEvents ?? 0}`,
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

    const adminRow = await prisma.user.findUnique({
      where: { email: adminEmail },
      select: { id: true },
    });

    // Admin tracking pages and invoice access.
    const adminDetailPage = await admin(`/admin/users/${learnerRow.id}`);
    const adminDetailHtml = await adminDetailPage.text();
    check(
      "admin can open learner detail page",
      adminDetailPage.status === 200 && adminDetailHtml.includes(learnerRow.email),
      `status=${adminDetailPage.status}`,
    );

    const adminUsersPage = await admin("/admin/users");
    const adminUsersHtml = await adminUsersPage.text();
    check(
      "admin users list links to learner detail",
      adminUsersPage.status === 200 && adminUsersHtml.includes(`/admin/users/${learnerRow.id}`),
      `status=${adminUsersPage.status}`,
    );

    const adminPaymentsPage = await admin("/admin/payments");
    check(
      "admin can open premium users page",
      adminPaymentsPage.status === 200,
      `status=${adminPaymentsPage.status}`,
    );

    const adminPaymentsLedger = await admin("/admin/payments?view=payments");
    check(
      "admin can open payment ledger tab",
      adminPaymentsLedger.status === 200,
      `status=${adminPaymentsLedger.status}`,
    );

    const adminDashboard = await admin("/admin");
    const adminDashboardHtml = await adminDashboard.text();
    check(
      "admin dashboard links to payments",
      adminDashboard.status === 200 && adminDashboardHtml.includes("/admin/payments"),
      `status=${adminDashboard.status}`,
    );

    const learnerAdminDetail = await secondDevice(`/admin/users/${learnerRow.id}`);
    check(
      "learner is redirected away from admin detail",
      [302, 303, 307, 308].includes(learnerAdminDetail.status),
      `status=${learnerAdminDetail.status}`,
    );

    const learnerInvoicesPage = await secondDevice("/invoices");
    check(
      "learner can open invoices page",
      learnerInvoicesPage.status === 200,
      `status=${learnerInvoicesPage.status}`,
    );

    const learnerForbiddenRevoke = await secondDevice(
      `/api/admin/users/${learnerRow.id}/sessions/revoke`,
      { method: "POST" },
    );
    check(
      "learner cannot use admin session revoke API",
      learnerForbiddenRevoke.status === 403,
      `status=${learnerForbiddenRevoke.status}`,
    );

    const revokeSessions = await admin(`/api/admin/users/${learnerRow.id}/sessions/revoke`, {
      method: "POST",
    });
    const revokeBody = (await revokeSessions.json().catch(() => ({}))) as {
      revoked?: number;
      error?: string;
    };
    check(
      "admin can revoke all learner sessions",
      revokeSessions.status === 200 && (revokeBody.revoked ?? 0) >= 1,
      `status=${revokeSessions.status} revoked=${revokeBody.revoked ?? 0}`,
    );

    const sessionAfterRevoke = await sessionUser(secondDevice);
    check(
      "revoked learner session is signed out",
      !sessionAfterRevoke,
      `session=${sessionAfterRevoke ? "active" : "none"}`,
    );

    if (adminRow) {
      const selfRevoke = await admin(`/api/admin/users/${adminRow.id}/sessions/revoke`, {
        method: "POST",
      });
      check(
        "admin cannot revoke own sessions",
        selfRevoke.status === 400,
        `status=${selfRevoke.status}`,
      );
    } else {
      check("admin cannot revoke own sessions", false, "admin row missing");
    }

    const thirdSignIn = await signIn(secondDevice, learnerEmail);
    const thirdSession = await sessionUser(secondDevice);
    check(
      "learner can sign in again after admin revocation",
      thirdSignIn.ok && Boolean(thirdSession?.email),
      `status=${thirdSignIn.status}`,
    );

    const loginAfterThird = await prisma.user.findUnique({
      where: { id: learnerRow.id },
      select: { loginCount: true, _count: { select: { loginEvents: true } } },
    });
    check(
      "login after revocation increases login history",
      (loginAfterThird?.loginCount ?? 0) >= 3 &&
        (loginAfterThird?._count.loginEvents ?? 0) >= 3,
      `count=${loginAfterThird?.loginCount ?? 0} events=${loginAfterThird?._count.loginEvents ?? 0}`,
    );

    // Invoice access (fake stored invoice, no Stripe network call needed).
    const fakePayment = await prisma.payment.create({
      data: {
        id: `testpay-${stamp}`,
        userId: learnerRow.id,
        provider: "stripe",
        providerRef: `cs_test_${stamp}`,
        providerPaymentRef: `pi_test_${stamp}`,
        amountCents: 699,
        currency: "EUR",
        status: "paid",
        plan: "PREMIUM_QUARTERLY",
        customerEmail: learnerEmail,
        invoiceId: `in_test_${stamp}`,
        invoiceNumber: `TEST-${stamp}`,
        invoiceHostedUrl: "https://example.com/invoice",
        invoicePdfUrl: "https://example.com/invoice.pdf",
        invoiceStatus: "paid",
      },
    });

    const invoicesWithPayment = await secondDevice("/invoices");
    const invoicesHtml = await invoicesWithPayment.text();
    check(
      "learner invoices page lists paid invoice",
      invoicesWithPayment.status === 200 && invoicesHtml.includes(`TEST-${stamp}`),
      `status=${invoicesWithPayment.status}`,
    );

    const invoiceView = await secondDevice(`/api/billing/invoices/${fakePayment.id}`);
    check(
      "learner can open own invoice",
      invoiceView.status === 303 &&
        invoiceView.headers.get("location") === "https://example.com/invoice",
      `status=${invoiceView.status} location=${invoiceView.headers.get("location")}`,
    );

    const invoicePdf = await secondDevice(
      `/api/billing/invoices/${fakePayment.id}?format=pdf`,
    );
    check(
      "learner can download own invoice PDF",
      invoicePdf.status === 303 &&
        invoicePdf.headers.get("location") === "https://example.com/invoice.pdf",
      `status=${invoicePdf.status} location=${invoicePdf.headers.get("location")}`,
    );

    const adminInvoice = await admin(`/api/billing/invoices/${fakePayment.id}`);
    check(
      "admin can open a learner invoice",
      adminInvoice.status === 303 &&
        adminInvoice.headers.get("location") === "https://example.com/invoice",
      `status=${adminInvoice.status}`,
    );

    const anonymousInvoice = await makeClient()(`/api/billing/invoices/${fakePayment.id}`);
    check(
      "anonymous invoice access is rejected",
      anonymousInvoice.status === 401,
      `status=${anonymousInvoice.status}`,
    );

    const otherLearner = makeClient();
    const otherSignUp = await signUp(otherLearner, "Other Learner", otherEmail);
    const otherInvoice = await otherLearner(`/api/billing/invoices/${fakePayment.id}`);
    check(
      "another learner cannot access someone else's invoice",
      otherSignUp.ok && otherInvoice.status === 403,
      `signup=${otherSignUp.status} status=${otherInvoice.status}`,
    );

    if (approvedEntitlementId) {
      const learnerEntitlementRevoke = await secondDevice(
        `/api/admin/entitlements/${approvedEntitlementId}/revoke`,
        { method: "POST" },
      );
      check(
        "learner cannot use admin entitlement revoke API",
        learnerEntitlementRevoke.status === 403,
        `status=${learnerEntitlementRevoke.status}`,
      );

      const revokeEntitlement = await admin(
        `/api/admin/entitlements/${approvedEntitlementId}/revoke`,
        { method: "POST" },
      );
      check(
        "admin can revoke a learner entitlement",
        revokeEntitlement.status === 200,
        `status=${revokeEntitlement.status}`,
      );

      const revokedEntitlement = await prisma.entitlement.findUnique({
        where: { id: approvedEntitlementId },
        select: { status: true },
      });
      check(
        "revoked entitlement is marked revoked",
        revokedEntitlement?.status === "revoked",
        `status=${revokedEntitlement?.status}`,
      );
    } else {
      check("admin can revoke a learner entitlement", false, "entitlement id missing");
    }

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

    // Account management: sign-out-all and self-service deletion.
    const anonRevoke = await makeClient()("/api/auth/revoke-sessions", {
      method: "POST",
      body: JSON.stringify({}),
    });
    check(
      "revoke-sessions requires authentication",
      anonRevoke.status === 401,
      `status=${anonRevoke.status}`,
    );

    const deleteClient = makeClient();
    const deleteEmail = `premdelete${stamp}@example.com`;
    const deleteSignUp = await signUp(deleteClient, "Delete Me", deleteEmail);
    const deleteRes = await deleteClient("/api/auth/delete-user", {
      method: "POST",
      body: JSON.stringify({ password: "password1234" }),
    });
    check(
      "learner can delete their own account",
      deleteSignUp.ok && deleteRes.status === 200,
      `signup=${deleteSignUp.status} delete=${deleteRes.status}`,
    );
    const deletedRow = await prisma.user.findUnique({ where: { email: deleteEmail } });
    check("deleted account is removed from the database", deletedRow === null);
    const deletedSession = await deleteClient("/api/auth/get-session");
    const deletedSessionBody = (await deletedSession.json().catch(() => null)) as
      | { user?: unknown }
      | null;
    check("session is cleared after account deletion", !deletedSessionBody?.user);

    const revokeOther = await otherLearner("/api/auth/revoke-sessions", {
      method: "POST",
      body: JSON.stringify({}),
    });
    check(
      "learner can sign out all devices",
      revokeOther.status === 200,
      `status=${revokeOther.status}`,
    );
    const afterRevoke = await otherLearner("/api/auth/get-session");
    const afterRevokeBody = (await afterRevoke.json().catch(() => null)) as
      | { user?: unknown }
      | null;
    check("sign out all devices clears the session", !afterRevokeBody?.user);
  } finally {
    await prisma.user.deleteMany({
      where: {
        email: { in: [learnerEmail, adminEmail, otherEmail, `premdelete${stamp}@example.com`] },
      },
    });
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
