import express, { NextFunction, Request, Response } from "express";
import cors from "cors";
import helmet from "helmet";
import { z } from "zod";

import { config } from "./config";
import { all, get, run } from "./db";
import {
  bootstrapUser,
  contributeGoal,
  createBankAccount,
  createCategory,
  createCreditCard,
  createCreditCardPurchase,
  createDebt,
  createFixedExpenseRule,
  createGoal,
  createIncome,
  createInstallmentPlan,
  createPerson,
  createVariableExpense,
  deleteBudget,
  deleteBankAccount,
  deleteCategory,
  deleteCreditCard,
  deletePerson,
  deleteIncome,
  getAlerts,
  getBootstrap,
  getCalendar,
  getDashboard,
  getReports,
  listModuleData,
  payCardStatement,
  payFixedOccurrence,
  payInstallmentOccurrence,
  receiveIncome,
  recordDebtPayment,
  saveOnboarding,
  savePreferences,
  upsertBudget,
  updateCategory,
  updateCreditCard,
  updateDebt,
  updateDebtPayment,
  updateFixedOccurrence,
  updateFixedExpenseRule,
  updateGoalContribution,
  updateIncome,
  updateInstallmentOccurrence,
  updateInstallmentPlan,
  updatePerson,
  updateVariableExpense
} from "./domain";
import { createId, createOpaqueToken, hashPassword, hashToken, verifyPassword } from "./security";

type RequestUser = {
  id: string;
  email: string;
  name: string;
};

type AppRequest = Request & {
  user?: RequestUser;
};

class HttpError extends Error {
  statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

const registerSchema = z.object({
  name: z.string().trim().min(2),
  email: z.string().trim().email(),
  password: z.string().min(8)
});

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(8)
});

const forgotPasswordSchema = z.object({
  email: z.string().trim().email()
});

const resetPasswordSchema = z.object({
  token: z.string().min(20),
  password: z.string().min(8)
});

const onboardingSchema = z.object({
  householdName: z.string().trim().min(2).optional(),
  currency: z.string().trim().min(3).max(3).optional(),
  locale: z.string().trim().min(2).optional(),
  firstPersonName: z.string().trim().min(2).optional()
});

const createCategorySchema = z.object({
  type: z.enum(["income", "expense"]).default("expense"),
  name: z.string().trim().min(1),
  color: z.string().trim().min(1).optional(),
  icon: z.string().trim().min(1).optional()
});

const updateCategorySchema = z
  .object({
    name: z.string().trim().min(1).optional(),
    color: z.string().trim().min(1).optional(),
    icon: z.string().trim().optional()
  })
  .refine((payload) => payload.name !== undefined || payload.color !== undefined || payload.icon !== undefined, {
    message: "Nenhum campo para atualizar."
  });

const createPersonSchema = z.object({
  name: z.string().trim().min(1),
  relationship: z.string().trim().optional(),
  color: z.string().trim().optional(),
  avatarDataUrl: z.string().trim().optional()
});

const updatePersonSchema = z
  .object({
    name: z.string().trim().min(1).optional(),
    relationship: z.string().trim().optional(),
    color: z.string().trim().optional(),
    avatarDataUrl: z.string().trim().nullable().optional()
  })
  .refine(
    (payload) =>
      payload.name !== undefined ||
      payload.relationship !== undefined ||
      payload.color !== undefined ||
      payload.avatarDataUrl !== undefined,
    { message: "Nenhum campo para atualizar." }
  );

function asyncHandler(handler: (request: AppRequest, response: Response) => Promise<void> | void) {
  return async (request: AppRequest, response: Response, next: NextFunction) => {
    try {
      await handler(request, response);
    } catch (error) {
      next(error);
    }
  };
}

function parseCookies(headerValue?: string) {
  const cookies = new Map<string, string>();

  if (!headerValue) {
    return cookies;
  }

  for (const item of headerValue.split(";")) {
    const [key, ...value] = item.trim().split("=");

    if (key && value.length > 0) {
      cookies.set(key, decodeURIComponent(value.join("=")));
    }
  }

  return cookies;
}

function setSessionCookie(response: Response, token: string) {
  response.cookie(config.sessionCookieName, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: false,
    maxAge: config.sessionTtlDays * 24 * 60 * 60 * 1000,
    path: "/"
  });
}

function clearSessionCookie(response: Response) {
  response.clearCookie(config.sessionCookieName, {
    httpOnly: true,
    sameSite: "lax",
    secure: false,
    path: "/"
  });
}

function requireUser(request: AppRequest) {
  if (!request.user) {
    throw new HttpError(401, "Sessao invalida.");
  }

  return request.user;
}

function normalizePersonId(value: unknown) {
  const text = String(value ?? "").trim();
  return text.length > 0 ? text : undefined;
}

function parseBody<T>(schema: z.ZodSchema<T>, payload: unknown) {
  const result = schema.safeParse(payload);

  if (!result.success) {
    throw new HttpError(400, result.error.issues[0]?.message ?? "Payload invalido.");
  }

  return result.data;
}

function getPersonFilter(request: Request) {
  return normalizePersonId(request.query.personId);
}

function createSession(userId: string) {
  const token = createOpaqueToken();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + config.sessionTtlDays * 24 * 60 * 60 * 1000).toISOString();

  run(
    "INSERT INTO sessions (id, user_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?)",
    createId(),
    userId,
    hashToken(token),
    expiresAt,
    now.toISOString()
  );

  return token;
}

function sanitizeSessionUser(userId: string) {
  const user = get<RequestUser>("SELECT id, email, name FROM users WHERE id = ?", userId);

  if (!user) {
    throw new HttpError(404, "Usuario nao encontrado.");
  }

  return user;
}

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: config.frontendOrigin,
      credentials: true
    })
  );
  app.use(helmet());
  app.use(express.json({ limit: "1mb" }));

  app.use(
    (request: AppRequest, response: Response, next: NextFunction) => {
      const cookies = parseCookies(request.headers.cookie);
      const sessionToken = cookies.get(config.sessionCookieName);

      if (!sessionToken) {
        return next();
      }

      const session = get<{ user_id: string; expires_at: string }>(
        "SELECT user_id, expires_at FROM sessions WHERE token_hash = ?",
        hashToken(sessionToken)
      );

      if (!session || session.expires_at < new Date().toISOString()) {
        clearSessionCookie(response);
        return next();
      }

      request.user = sanitizeSessionUser(session.user_id);
      next();
    }
  );

  app.get("/health", (_request, response) => {
    response.json({ status: "ok" });
  });

  app.post(
    "/api/auth/register",
    asyncHandler((request, response) => {
      const payload = parseBody(registerSchema, request.body);
      const existingUser = get<{ id: string }>("SELECT id FROM users WHERE email = ?", payload.email.toLowerCase());

      if (existingUser) {
        throw new HttpError(409, "Esse email ja esta em uso.");
      }

      const userId = createId();
      const now = new Date().toISOString();

      run(
        "INSERT INTO users (id, email, password_hash, name, created_at) VALUES (?, ?, ?, ?, ?)",
        userId,
        payload.email.toLowerCase(),
        hashPassword(payload.password),
        payload.name.trim(),
        now
      );

      bootstrapUser({
        id: userId,
        email: payload.email.toLowerCase(),
        name: payload.name.trim(),
        created_at: now
      });

      const token = createSession(userId);
      setSessionCookie(response, token);

      response.status(201).json({
        user: sanitizeSessionUser(userId),
        bootstrap: getBootstrap(userId)
      });
    })
  );

  app.post(
    "/api/auth/login",
    asyncHandler((request, response) => {
      const payload = parseBody(loginSchema, request.body);
      const user = get<{ id: string; password_hash: string; email: string; name: string }>(
        "SELECT id, password_hash, email, name FROM users WHERE email = ?",
        payload.email.toLowerCase()
      );

      if (!user || !verifyPassword(payload.password, user.password_hash)) {
        throw new HttpError(401, "Credenciais invalidas.");
      }

      const token = createSession(user.id);
      setSessionCookie(response, token);

      response.json({
        user: sanitizeSessionUser(user.id),
        bootstrap: getBootstrap(user.id)
      });
    })
  );

  app.post(
    "/api/auth/logout",
    asyncHandler((request, response) => {
      const cookies = parseCookies(request.headers.cookie);
      const sessionToken = cookies.get(config.sessionCookieName);

      if (sessionToken) {
        run("DELETE FROM sessions WHERE token_hash = ?", hashToken(sessionToken));
      }

      clearSessionCookie(response);
      response.status(204).send();
    })
  );

  app.post(
    "/api/auth/forgot-password",
    asyncHandler((request, response) => {
      const payload = parseBody(forgotPasswordSchema, request.body);
      const user = get<{ id: string }>("SELECT id FROM users WHERE email = ?", payload.email.toLowerCase());

      if (!user) {
        response.json({ ok: true });
        return;
      }

      const rawToken = createOpaqueToken();
      const expiresAt = new Date(Date.now() + config.passwordResetTtlMinutes * 60 * 1000).toISOString();

      run(
        "INSERT INTO password_reset_tokens (id, user_id, token_hash, expires_at, used_at, created_at) VALUES (?, ?, ?, ?, NULL, ?)",
        createId(),
        user.id,
        hashToken(rawToken),
        expiresAt,
        new Date().toISOString()
      );

      response.json({
        ok: true,
        reset: {
          token: rawToken,
          expiresAt
        }
      });
    })
  );

  app.post(
    "/api/auth/reset-password",
    asyncHandler((request, response) => {
      const payload = parseBody(resetPasswordSchema, request.body);
      const token = get<{ id: string; user_id: string; expires_at: string; used_at: string | null }>(
        "SELECT id, user_id, expires_at, used_at FROM password_reset_tokens WHERE token_hash = ?",
        hashToken(payload.token)
      );

      if (!token || token.used_at || token.expires_at < new Date().toISOString()) {
        throw new HttpError(400, "Token de recuperacao invalido ou expirado.");
      }

      run("UPDATE users SET password_hash = ? WHERE id = ?", hashPassword(payload.password), token.user_id);
      run("UPDATE password_reset_tokens SET used_at = ? WHERE id = ?", new Date().toISOString(), token.id);

      const sessionToken = createSession(token.user_id);
      setSessionCookie(response, sessionToken);

      response.json({
        user: sanitizeSessionUser(token.user_id),
        bootstrap: getBootstrap(token.user_id)
      });
    })
  );

  app.get(
    "/api/auth/session",
    asyncHandler((request, response) => {
      if (!request.user) {
        response.json({
          user: null,
          bootstrap: null
        });
        return;
      }

      response.json({
        user: request.user,
        bootstrap: getBootstrap(request.user.id)
      });
    })
  );

  app.use(
    "/api",
    (request: AppRequest, _response: Response, next: NextFunction) => {
      if (!request.user) {
        throw new HttpError(401, "Sessao invalida.");
      }

      next();
    }
  );

  app.get(
    "/api/app/bootstrap",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      response.json(getBootstrap(user.id));
    })
  );

  app.post(
    "/api/onboarding",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      const payload = parseBody(onboardingSchema, request.body);

      saveOnboarding(user.id, payload);
      response.json(getBootstrap(user.id));
    })
  );

  app.patch(
    "/api/preferences",
    asyncHandler((request, response) => {
      const user = requireUser(request);

      response.json(
        savePreferences(user.id, {
          currency: request.body.currency,
          locale: request.body.locale,
          householdName: request.body.householdName,
          weekStartsOn: typeof request.body.weekStartsOn === "number" ? request.body.weekStartsOn : undefined
        })
      );
    })
  );

  app.get(
    "/api/dashboard",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      response.json(getDashboard(user.id, getPersonFilter(request)));
    })
  );

  app.get(
    "/api/alerts",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      response.json(getAlerts(user.id, getPersonFilter(request)));
    })
  );

  app.get(
    "/api/calendar",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      const month = String(request.query.month ?? new Date().toISOString().slice(0, 7));
      response.json(getCalendar(user.id, month, getPersonFilter(request)));
    })
  );

  app.get(
    "/api/reports",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      const month = String(request.query.month ?? new Date().toISOString().slice(0, 7));
      const year = String(request.query.year ?? new Date().toISOString().slice(0, 4));
      response.json(getReports(user.id, month, year, getPersonFilter(request)));
    })
  );

  app.get(
    "/api/finance",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      response.json(listModuleData(user.id, getPersonFilter(request)));
    })
  );

  app.get(
    "/api/people",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      response.json(listModuleData(user.id).people);
    })
  );

  app.post(
    "/api/people",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      const payload = parseBody(createPersonSchema, request.body);
      response.status(201).json(
        createPerson(user.id, {
          name: payload.name,
          relationship: payload.relationship,
          color: payload.color,
          avatarDataUrl: payload.avatarDataUrl
        })
      );
    })
  );

  app.patch(
    "/api/people/:personId",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      const payload = parseBody(updatePersonSchema, request.body);
      response.json(updatePerson(user.id, String(request.params.personId), payload));
    })
  );

  app.delete(
    "/api/people/:personId",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      response.json(deletePerson(user.id, String(request.params.personId)));
    })
  );

  app.post(
    "/api/categories",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      const payload = parseBody(createCategorySchema, request.body);
      response.status(201).json(
        createCategory(user.id, {
          ...payload,
          type: payload.type ?? "expense"
        })
      );
    })
  );

  app.patch(
    "/api/categories/:categoryId",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      const payload = parseBody(updateCategorySchema, request.body);
      response.json(updateCategory(user.id, String(request.params.categoryId), payload));
    })
  );

  app.delete(
    "/api/categories/:categoryId",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      response.json(deleteCategory(user.id, String(request.params.categoryId)));
    })
  );

  app.get(
    "/api/budgets",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      response.json(listModuleData(user.id, getPersonFilter(request)).budgets);
    })
  );

  app.post(
    "/api/budgets",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      response.status(201).json(
        upsertBudget(user.id, {
          categoryId: String(request.body.categoryId),
          periodMonth: String(request.body.periodMonth),
          amount: request.body.amount,
          alertThreshold: typeof request.body.alertThreshold === "number" ? request.body.alertThreshold : undefined
        })
      );
    })
  );

  app.delete(
    "/api/budgets/:budgetId",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      response.json(deleteBudget(user.id, String(request.params.budgetId)));
    })
  );

  app.get(
    "/api/incomes",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      response.json(listModuleData(user.id, getPersonFilter(request)).incomes);
    })
  );

  app.post(
    "/api/incomes",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      response.status(201).json(
        createIncome(user.id, {
          categoryId: request.body.categoryId,
          personId: request.body.personId,
          origin: request.body.origin,
          bankAccountLabel: request.body.bankAccountLabel,
          notes: request.body.notes,
          amount: request.body.amount,
          expectedDate: String(request.body.expectedDate),
          receivedDate: request.body.receivedDate
        })
      );
    })
  );

  app.patch(
    "/api/incomes/:incomeId",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      response.json(updateIncome(user.id, String(request.params.incomeId), request.body ?? {}));
    })
  );

  app.post(
    "/api/incomes/:incomeId/update",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      response.json(updateIncome(user.id, String(request.params.incomeId), request.body ?? {}));
    })
  );

  app.delete(
    "/api/incomes/:incomeId",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      response.json(deleteIncome(user.id, String(request.params.incomeId)));
    })
  );

  app.post(
    "/api/incomes/:incomeId/receive",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      response.json(receiveIncome(user.id, String(request.params.incomeId), request.body.receivedDate));
    })
  );

  app.get(
    "/api/fixed-expenses",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      const data = listModuleData(user.id, getPersonFilter(request));
      response.json({ rules: data.fixedRules, occurrences: data.fixedOccurrences });
    })
  );

  app.post(
    "/api/fixed-expenses/rules",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      response.status(201).json(
        createFixedExpenseRule(user.id, {
          categoryId: String(request.body.categoryId),
          personId: request.body.personId,
          title: String(request.body.title),
          amount: request.body.amount,
          recurrence: request.body.recurrence,
          startDate: String(request.body.startDate),
          endDate: request.body.endDate,
          paymentMethod: String(request.body.paymentMethod ?? "bank_transfer"),
          notes: request.body.notes
        })
      );
    })
  );

  app.patch(
    "/api/fixed-expenses/rules/:ruleId",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      response.json(updateFixedExpenseRule(user.id, String(request.params.ruleId), request.body));
    })
  );

  app.post(
    "/api/fixed-expenses/occurrences/:occurrenceId/pay",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      response.json(payFixedOccurrence(user.id, String(request.params.occurrenceId), request.body.paidDate));
    })
  );

  app.patch(
    "/api/fixed-expenses/occurrences/:occurrenceId",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      response.json(updateFixedOccurrence(user.id, String(request.params.occurrenceId), request.body));
    })
  );

  app.post(
    "/api/fixed-expenses/occurrences/:occurrenceId/update",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      response.json(updateFixedOccurrence(user.id, String(request.params.occurrenceId), request.body));
    })
  );

  app.get(
    "/api/variable-expenses",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      response.json(listModuleData(user.id, getPersonFilter(request)).variableExpenses);
    })
  );

  app.post(
    "/api/variable-expenses",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      response.status(201).json(
        createVariableExpense(user.id, {
          categoryId: String(request.body.categoryId),
          personId: request.body.personId,
          title: String(request.body.title),
          amount: request.body.amount,
          spentDate: String(request.body.spentDate),
          paymentMethod: String(request.body.paymentMethod),
          notes: request.body.notes,
          tags: Array.isArray(request.body.tags) ? request.body.tags : [],
          creditCardId: request.body.creditCardId,
          installmentCount: typeof request.body.installmentCount === "number" ? request.body.installmentCount : 1
        })
      );
    })
  );

  app.patch(
    "/api/variable-expenses/:expenseId",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      response.json(updateVariableExpense(user.id, String(request.params.expenseId), request.body));
    })
  );

  app.post(
    "/api/variable-expenses/:expenseId/update",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      response.json(updateVariableExpense(user.id, String(request.params.expenseId), request.body));
    })
  );

  app.get(
    "/api/installments",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      response.json(listModuleData(user.id, getPersonFilter(request)).installmentPlans);
    })
  );

  app.post(
    "/api/installments",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      response.status(201).json(
        createInstallmentPlan(user.id, {
          categoryId: String(request.body.categoryId),
          personId: request.body.personId,
          title: String(request.body.title),
          totalAmount: request.body.totalAmount,
          installmentCount: Number(request.body.installmentCount),
          firstDueDate: String(request.body.firstDueDate),
          notes: request.body.notes
        })
      );
    })
  );

  app.patch(
    "/api/installments/:planId",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      response.json(updateInstallmentPlan(user.id, String(request.params.planId), request.body));
    })
  );

  app.post(
    "/api/installments/:planId/update",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      response.json(updateInstallmentPlan(user.id, String(request.params.planId), request.body));
    })
  );

  app.post(
    "/api/installments/occurrences/:occurrenceId/pay",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      response.json(payInstallmentOccurrence(user.id, String(request.params.occurrenceId), request.body.paidDate));
    })
  );

  app.patch(
    "/api/installments/occurrences/:occurrenceId",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      response.json(updateInstallmentOccurrence(user.id, String(request.params.occurrenceId), request.body));
    })
  );

  app.post(
    "/api/installments/occurrences/:occurrenceId/update",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      response.json(updateInstallmentOccurrence(user.id, String(request.params.occurrenceId), request.body));
    })
  );

  app.get(
    "/api/cards",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      response.json(listModuleData(user.id, getPersonFilter(request)).cards);
    })
  );

  app.post(
    "/api/cards",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      response.status(201).json(
        createCreditCard(user.id, {
          name: String(request.body.name),
          issuer: request.body.issuer,
          brand: request.body.brand,
          limit: request.body.limit,
          closingDay: Number(request.body.closingDay),
          dueDay: Number(request.body.dueDay),
          lastFour: request.body.lastFour,
          color: request.body.color
        })
      );
    })
  );

  app.post(
    "/api/cards/purchases",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      response.status(201).json(
        createCreditCardPurchase(user.id, {
          cardId: String(request.body.cardId),
          categoryId: request.body.categoryId,
          personId: request.body.personId,
          title: String(request.body.title),
          merchant: request.body.merchant,
          totalAmount: request.body.totalAmount,
          installmentCount: Number(request.body.installmentCount ?? 1),
          purchaseDate: String(request.body.purchaseDate),
          notes: request.body.notes
        })
      );
    })
  );

  app.post(
    "/api/cards/:cardId/pay-statement",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      response.json(
        payCardStatement(
          user.id,
          String(request.params.cardId),
          String(request.body.dueDate),
          request.body.paidDate,
          request.body.amountPaid
        )
      );
    })
  );

  app.patch(
    "/api/cards/:cardId",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      response.json(
        updateCreditCard(user.id, String(request.params.cardId), {
          name: request.body.name,
          issuer: request.body.issuer,
          brand: request.body.brand,
          limit: request.body.limit,
          closingDay: request.body.closingDay === undefined ? undefined : Number(request.body.closingDay),
          dueDay: request.body.dueDay === undefined ? undefined : Number(request.body.dueDay),
          lastFour: request.body.lastFour,
          color: request.body.color
        })
      );
    })
  );

  app.delete(
    "/api/cards/:cardId",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      response.json(deleteCreditCard(user.id, String(request.params.cardId)));
    })
  );

  app.post(
    "/api/bank-accounts",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      response.status(201).json(
        createBankAccount(user.id, {
          bankCode: request.body.bankCode,
          bankName: String(request.body.bankName ?? request.body.bankCode ?? ""),
          agency: request.body.agency,
          accountNumber: request.body.accountNumber,
          initialBalance: request.body.initialBalance,
          initialBalanceDate: request.body.initialBalanceDate
        })
      );
    })
  );

  app.delete(
    "/api/bank-accounts/:accountId",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      response.json(deleteBankAccount(user.id, String(request.params.accountId)));
    })
  );

  app.get(
    "/api/debts",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      response.json(listModuleData(user.id, getPersonFilter(request)).debts);
    })
  );

  app.post(
    "/api/debts",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      response.status(201).json(
        createDebt(user.id, {
          personId: request.body.personId,
          creditor: String(request.body.creditor),
          originalAmount: request.body.originalAmount,
          currentBalance: request.body.currentBalance,
          interestRate: request.body.interestRate,
          dueDate: String(request.body.dueDate),
          priority: request.body.priority,
          status: request.body.status,
          notes: request.body.notes
        })
      );
    })
  );

  app.patch(
    "/api/debts/:debtId",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      response.json(updateDebt(user.id, String(request.params.debtId), request.body));
    })
  );

  app.post(
    "/api/debts/:debtId/update",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      response.json(updateDebt(user.id, String(request.params.debtId), request.body));
    })
  );

  app.post(
    "/api/debts/:debtId/payments",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      response.status(201).json(
        recordDebtPayment(user.id, String(request.params.debtId), {
          amount: request.body.amount,
          paidDate: request.body.paidDate,
          status: request.body.status,
          notes: request.body.notes
        })
      );
    })
  );

  app.patch(
    "/api/debts/:debtId/payments/:paymentId",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      response.json(
        updateDebtPayment(user.id, String(request.params.debtId), String(request.params.paymentId), {
          amount: request.body.amount,
          paidDate: request.body.paidDate,
          status: request.body.status,
          notes: request.body.notes
        })
      );
    })
  );

  app.post(
    "/api/debts/:debtId/payments/:paymentId/update",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      response.json(
        updateDebtPayment(user.id, String(request.params.debtId), String(request.params.paymentId), {
          amount: request.body.amount,
          paidDate: request.body.paidDate,
          status: request.body.status,
          notes: request.body.notes
        })
      );
    })
  );

  app.get(
    "/api/goals",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      response.json(listModuleData(user.id).goals);
    })
  );

  app.post(
    "/api/goals",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      response.status(201).json(
        createGoal(user.id, {
          name: String(request.body.name),
          targetAmount: request.body.targetAmount,
          dueDate: String(request.body.dueDate),
          notes: request.body.notes
        })
      );
    })
  );

  app.post(
    "/api/goals/:goalId/contributions",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      response.status(201).json(
        contributeGoal(user.id, String(request.params.goalId), {
          amount: request.body.amount,
          contributedDate: request.body.contributedDate,
          bankAccountLabel: request.body.bankAccountLabel,
          notes: request.body.notes
        })
      );
    })
  );

  app.patch(
    "/api/goals/:goalId/contributions/:contributionId",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      response.json(
        updateGoalContribution(user.id, String(request.params.goalId), String(request.params.contributionId), {
          amount: request.body.amount,
          contributedDate: request.body.contributedDate,
          bankAccountLabel: request.body.bankAccountLabel,
          notes: request.body.notes
        })
      );
    })
  );

  app.post(
    "/api/goals/:goalId/contributions/:contributionId/update",
    asyncHandler((request, response) => {
      const user = requireUser(request);
      response.json(
        updateGoalContribution(user.id, String(request.params.goalId), String(request.params.contributionId), {
          amount: request.body.amount,
          contributedDate: request.body.contributedDate,
          bankAccountLabel: request.body.bankAccountLabel,
          notes: request.body.notes
        })
      );
    })
  );

  app.use((error: unknown, _request: Request, response: Response, _next: NextFunction) => {
    if (error instanceof HttpError) {
      response.status(error.statusCode).json({ error: error.message });
      return;
    }

    if (error instanceof Error) {
      response.status(400).json({ error: error.message });
      return;
    }

    response.status(500).json({ error: "Erro interno." });
  });

  return app;
}
