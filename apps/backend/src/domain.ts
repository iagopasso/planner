import { createId } from "./security";
import { all, get, run, transaction } from "./db";

type MoneyInput = number | string;
type Maybe<T> = T | null | undefined;

type UserRow = {
  id: string;
  email: string;
  name: string;
  created_at: string;
};

type PreferencesRow = {
  currency: string;
  locale: string;
  household_name: string | null;
  onboarding_completed: number;
  week_starts_on: number;
};

type CategoryRow = {
  id: string;
  type: "income" | "expense";
  name: string;
  color: string;
  icon: string | null;
};

type PersonRow = {
  id: string;
  name: string;
  relationship: string | null;
  color: string | null;
  avatar_data_url: string | null;
  is_default: number;
};

type IncomeRow = {
  id: string;
  category_id: string | null;
  person_id: string | null;
  origin: string | null;
  bank_account_label: string | null;
  notes: string | null;
  amount_cents: number;
  expected_date: string;
  received_date: string | null;
};

type FixedRuleRow = {
  id: string;
  category_id: string;
  person_id: string | null;
  title: string;
  amount_cents: number;
  recurrence: "weekly" | "biweekly" | "monthly" | "annual";
  start_date: string;
  end_date: string | null;
  is_paused: number;
  payment_method: string;
  notes: string | null;
  closed_at: string | null;
};

type FixedOccurrenceRow = {
  id: string;
  rule_id: string;
  category_id: string;
  person_id: string | null;
  title: string;
  amount_cents: number;
  due_date: string;
  paid_date: string | null;
  payment_method: string;
  notes: string | null;
};

type VariableExpenseRow = {
  id: string;
  category_id: string;
  person_id: string | null;
  title: string;
  amount_cents: number;
  spent_date: string;
  payment_method: string;
  notes: string | null;
  tags_json: string | null;
  credit_card_id: string | null;
};

type InstallmentPlanRow = {
  id: string;
  category_id: string;
  person_id: string | null;
  title: string;
  total_amount_cents: number;
  installment_count: number;
  first_due_date: string;
  notes: string | null;
};

type InstallmentOccurrenceRow = {
  id: string;
  plan_id: string;
  sequence_number: number;
  amount_cents: number;
  due_date: string;
  paid_date: string | null;
};

type CreditCardRow = {
  id: string;
  name: string;
  issuer: string | null;
  brand: string | null;
  limit_cents: number;
  closing_day: number;
  due_day: number;
  last_four: string | null;
  color: string | null;
};

type BankAccountRow = {
  id: string;
  bank_code: string | null;
  bank_name: string;
  agency: string | null;
  account_number: string | null;
  initial_balance_cents: number;
  initial_balance_date: string;
};

type CreditCardPurchaseRow = {
  id: string;
  card_id: string;
  category_id: string | null;
  person_id: string | null;
  title: string;
  merchant: string | null;
  total_amount_cents: number;
  installment_count: number;
  purchase_date: string;
  notes: string | null;
};

type CreditCardInstallmentRow = {
  id: string;
  purchase_id: string;
  card_id: string;
  sequence_number: number;
  amount_cents: number;
  statement_month: string;
  due_date: string;
  paid_at: string | null;
};

type DebtRow = {
  id: string;
  person_id: string | null;
  creditor: string;
  original_amount_cents: number;
  current_balance_cents: number;
  interest_rate: number | null;
  due_date: string;
  priority: "low" | "medium" | "high" | "critical";
  status: "active" | "negotiated" | "settled";
  notes: string | null;
};

type DebtPaymentRow = {
  id: string;
  debt_id: string;
  amount_cents: number;
  paid_date: string;
  status: "pending" | "overdue" | "paid";
  notes: string | null;
};

type GoalRow = {
  id: string;
  name: string;
  target_amount_cents: number;
  due_date: string;
  notes: string | null;
};

type GoalContributionRow = {
  id: string;
  goal_id: string;
  amount_cents: number;
  contributed_date: string;
  bank_account_label: string | null;
  notes: string | null;
};

type BudgetRow = {
  id: string;
  category_id: string;
  period_month: string;
  amount_cents: number;
  alert_threshold: number;
};

const DEFAULT_INCOME_CATEGORIES = [
  ["Salario", "#0f9d58", "wallet"],
  ["Freelance", "#0b7dff", "sparkles"],
  ["Investimentos", "#1b8f78", "chart"],
  ["Reembolsos", "#38a169", "arrow-down"],
  ["Outras entradas", "#2e7d32", "plus"]
];

const DEFAULT_EXPENSE_CATEGORIES = [
  ["Moradia", "#1f5f8b", "home"],
  ["Alimentacao", "#d97706", "utensils"],
  ["Transporte", "#2563eb", "car"],
  ["Saude", "#ef4444", "heart"],
  ["Educacao", "#7c3aed", "book"],
  ["Lazer", "#0891b2", "party"],
  ["Assinaturas", "#475569", "play"],
  ["Contas", "#b45309", "bolt"],
  ["Familia", "#0f766e", "users"],
  ["Dividas", "#dc2626", "alert"],
  ["Reserva", "#059669", "shield"],
  ["Outras despesas", "#64748b", "dots"]
];

function nowIso() {
  return new Date().toISOString();
}

function todayDate() {
  return nowIso().slice(0, 10);
}

function parseDate(value: string) {
  return new Date(`${value}T00:00:00.000Z`);
}

function isoDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

function startOfMonth(value: string) {
  return `${value.slice(0, 7)}-01`;
}

function monthKey(value: string) {
  return value.slice(0, 7);
}

function addDays(value: string, days: number) {
  const date = parseDate(value);
  date.setUTCDate(date.getUTCDate() + days);
  return isoDate(date);
}

function addMonths(value: string, months: number) {
  const date = parseDate(value);
  const day = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + months);
  const lastDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  date.setUTCDate(Math.min(day, lastDay));
  return isoDate(date);
}

function addYears(value: string, years: number) {
  const date = parseDate(value);
  date.setUTCFullYear(date.getUTCFullYear() + years);
  return isoDate(date);
}

function compareDate(a: string, b: string) {
  return a.localeCompare(b);
}

function isPastDue(dueDate: string, settledDate: Maybe<string>) {
  return !settledDate && compareDate(dueDate, todayDate()) < 0;
}

function amountToCents(value: MoneyInput) {
  const normalized = typeof value === "number" ? value : Number(String(value).replace(/\./g, "").replace(",", "."));

  if (!Number.isFinite(normalized)) {
    throw new Error("Valor monetario invalido.");
  }

  return Math.round(normalized * 100);
}

function normalizeText(value: Maybe<string>) {
  const trimmed = String(value ?? "").trim();
  return trimmed.length > 0 ? trimmed : null;
}

function normalizeLastFour(value: Maybe<string>) {
  const digits = String(value ?? "").replace(/\D/g, "");
  if (!digits) {
    return null;
  }

  if (digits.length < 4) {
    throw new Error("Final do cartao deve ter 4 digitos.");
  }

  return digits.slice(-4);
}

function sumBy<T>(items: T[], getter: (item: T) => number) {
  return items.reduce((total, item) => total + getter(item), 0);
}

function monthsUntil(dueDate: string) {
  const now = parseDate(todayDate());
  const target = parseDate(dueDate);
  const difference = (target.getUTCFullYear() - now.getUTCFullYear()) * 12 + target.getUTCMonth() - now.getUTCMonth();
  return Math.max(difference + 1, 1);
}

function nextRecurrence(value: string, recurrence: FixedRuleRow["recurrence"]) {
  switch (recurrence) {
    case "weekly":
      return addDays(value, 7);
    case "biweekly":
      return addDays(value, 14);
    case "monthly":
      return addMonths(value, 1);
    case "annual":
      return addYears(value, 1);
  }
}

function ensureDefaultData(userId: string, userName: string) {
  const now = nowIso();
  const existingCategories = get<{ count: number }>("SELECT COUNT(*) AS count FROM categories WHERE user_id = ?", userId);
  const existingPeople = get<{ count: number }>("SELECT COUNT(*) AS count FROM people WHERE user_id = ?", userId);

  if (!existingCategories || existingCategories.count === 0) {
    for (const [name, color, icon] of DEFAULT_INCOME_CATEGORIES) {
      run(
        "INSERT INTO categories (id, user_id, type, name, color, icon, created_at) VALUES (?, ?, 'income', ?, ?, ?, ?)",
        createId(),
        userId,
        name,
        color,
        icon,
        now
      );
    }

    for (const [name, color, icon] of DEFAULT_EXPENSE_CATEGORIES) {
      run(
        "INSERT INTO categories (id, user_id, type, name, color, icon, created_at) VALUES (?, ?, 'expense', ?, ?, ?, ?)",
        createId(),
        userId,
        name,
        color,
        icon,
        now
      );
    }
  }

  if (!existingPeople || existingPeople.count === 0) {
    run(
      "INSERT INTO people (id, user_id, name, relationship, color, is_default, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)",
      createId(),
      userId,
      userName,
      "principal",
      "#0b7dff",
      now
    );
  }
}

export function bootstrapUser(user: UserRow) {
  transaction(() => {
    const now = nowIso();
    run(
      "INSERT OR IGNORE INTO user_preferences (user_id, currency, locale, household_name, onboarding_completed, week_starts_on, created_at, updated_at) VALUES (?, 'BRL', 'pt-BR', ?, 0, 1, ?, ?)",
      user.id,
      user.name,
      now,
      now
    );
    ensureDefaultData(user.id, user.name);
  });
}

export function ensureRecurringOccurrences(userId: string, horizonMonths = 12) {
  const rules = all<FixedRuleRow>(
    "SELECT id, category_id, person_id, title, amount_cents, recurrence, start_date, end_date, is_paused, payment_method, notes, closed_at FROM fixed_expense_rules WHERE user_id = ? ORDER BY start_date ASC",
    userId
  );
  const horizonDate = addMonths(todayDate(), horizonMonths);
  const now = nowIso();

  for (const rule of rules) {
    if (rule.is_paused || rule.closed_at) {
      continue;
    }

    const existingDates = new Set(
      all<{ due_date: string }>(
        "SELECT due_date FROM fixed_expense_occurrences WHERE user_id = ? AND rule_id = ?",
        userId,
        rule.id
      ).map((row) => row.due_date)
    );

    let dueDate = rule.start_date;
    const endBoundary = rule.end_date && compareDate(rule.end_date, horizonDate) < 0 ? rule.end_date : horizonDate;

    while (compareDate(dueDate, endBoundary) <= 0) {
      if (!existingDates.has(dueDate)) {
        run(
          `INSERT INTO fixed_expense_occurrences
            (id, user_id, rule_id, category_id, person_id, title, amount_cents, due_date, paid_date, payment_method, notes, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?, ?)`,
          createId(),
          userId,
          rule.id,
          rule.category_id,
          rule.person_id,
          rule.title,
          rule.amount_cents,
          dueDate,
          rule.payment_method,
          rule.notes,
          now,
          now
        );
      }

      dueDate = nextRecurrence(dueDate, rule.recurrence);
    }
  }
}

function distributeInstallments(totalCents: number, count: number) {
  const base = Math.floor(totalCents / count);
  let remainder = totalCents - base * count;

  return Array.from({ length: count }, (_, index) => {
    const extra = remainder > 0 ? 1 : 0;
    remainder -= extra;
    return {
      sequenceNumber: index + 1,
      amountCents: base + extra
    };
  });
}

function computeCardFirstDueDate(purchaseDate: string, closingDay: number, dueDay: number) {
  const purchase = parseDate(purchaseDate);
  const purchaseYear = purchase.getUTCFullYear();
  const purchaseMonth = purchase.getUTCMonth();
  const closeCandidate = new Date(Date.UTC(purchaseYear, purchaseMonth, Math.min(closingDay, 28)));
  const closingDate = purchase.getUTCDate() <= closingDay ? closeCandidate : new Date(Date.UTC(purchaseYear, purchaseMonth + 1, Math.min(closingDay, 28)));
  let dueDate = new Date(Date.UTC(closingDate.getUTCFullYear(), closingDate.getUTCMonth(), Math.min(dueDay, 28)));

  if (dueDate <= closingDate) {
    dueDate = new Date(Date.UTC(dueDate.getUTCFullYear(), dueDate.getUTCMonth() + 1, dueDate.getUTCDate()));
  }

  return isoDate(dueDate);
}

function getStatus(dueDate: string, settledDate: Maybe<string>, pendingLabel: string, doneLabel: string) {
  if (settledDate) {
    return doneLabel;
  }

  return compareDate(dueDate, todayDate()) < 0 ? "overdue" : pendingLabel;
}

export function getBootstrap(userId: string) {
  ensureRecurringOccurrences(userId);

  const user = get<UserRow>("SELECT id, email, name, created_at FROM users WHERE id = ?", userId);
  const preferences = get<PreferencesRow>(
    "SELECT currency, locale, household_name, onboarding_completed, week_starts_on FROM user_preferences WHERE user_id = ?",
    userId
  );
  const categories = all<CategoryRow>(
    "SELECT id, type, name, color, icon FROM categories WHERE user_id = ? ORDER BY type ASC, name ASC",
    userId
  );
  const people = all<PersonRow>(
    "SELECT id, name, relationship, color, avatar_data_url, is_default FROM people WHERE user_id = ? AND archived_at IS NULL ORDER BY is_default DESC, name ASC",
    userId
  );
  const cards = all<CreditCardRow>(
    "SELECT id, name, issuer, brand, limit_cents, closing_day, due_day, last_four, color FROM credit_cards WHERE user_id = ? ORDER BY name ASC",
    userId
  );
  const bankAccounts = all<BankAccountRow>(
    "SELECT id, bank_code, bank_name, agency, account_number, initial_balance_cents, initial_balance_date FROM bank_accounts WHERE user_id = ? ORDER BY bank_name ASC, created_at DESC",
    userId
  );
  const budgets = all<BudgetRow>(
    "SELECT id, category_id, period_month, amount_cents, alert_threshold FROM budgets WHERE user_id = ? ORDER BY period_month DESC",
    userId
  );

  return {
    user,
    preferences: preferences
      ? {
          currency: preferences.currency,
          locale: preferences.locale,
          householdName: preferences.household_name,
          onboardingCompleted: Boolean(preferences.onboarding_completed),
          weekStartsOn: preferences.week_starts_on
        }
      : null,
    categories: categories.map((category) => ({
      id: category.id,
      type: category.type,
      name: category.name,
      color: category.color,
      icon: category.icon
    })),
    people: people.map((person) => ({
      id: person.id,
      name: person.name,
      relationship: person.relationship,
      color: person.color,
      avatarDataUrl: person.avatar_data_url,
      isDefault: Boolean(person.is_default)
    })),
    cards: cards.map((card) => ({
      id: card.id,
      name: card.name,
      issuer: card.issuer,
      brand: card.brand,
      limitCents: card.limit_cents,
      closingDay: card.closing_day,
      dueDay: card.due_day,
      lastFour: card.last_four,
      color: card.color
    })),
    bankAccounts: bankAccounts.map((account) => ({
      id: account.id,
      bankCode: account.bank_code,
      bankName: account.bank_name,
      agency: account.agency,
      accountNumber: account.account_number,
      initialBalanceCents: account.initial_balance_cents,
      initialBalanceDate: account.initial_balance_date
    })),
    budgets: budgets.map((budget) => ({
      id: budget.id,
      categoryId: budget.category_id,
      periodMonth: budget.period_month,
      amountCents: budget.amount_cents,
      alertThreshold: budget.alert_threshold
    }))
  };
}

function loadState(userId: string, personId?: string) {
  ensureRecurringOccurrences(userId);

  const categories = all<CategoryRow>(
    "SELECT id, type, name, color, icon FROM categories WHERE user_id = ? ORDER BY type ASC, name ASC",
    userId
  );
  const people = all<PersonRow>(
    "SELECT id, name, relationship, color, avatar_data_url, is_default FROM people WHERE user_id = ? AND archived_at IS NULL ORDER BY is_default DESC, name ASC",
    userId
  );
  const budgets = all<BudgetRow>(
    "SELECT id, category_id, period_month, amount_cents, alert_threshold FROM budgets WHERE user_id = ?",
    userId
  );
  const incomes = all<IncomeRow>(
    `SELECT id, category_id, person_id, origin, bank_account_label, notes, amount_cents, expected_date, received_date
     FROM incomes WHERE user_id = ? ${personId ? "AND person_id = ?" : ""} ORDER BY expected_date DESC, created_at DESC`,
    ...(personId ? [userId, personId] : [userId])
  );
  const fixedRules = all<FixedRuleRow>(
    `SELECT id, category_id, person_id, title, amount_cents, recurrence, start_date, end_date, is_paused, payment_method, notes, closed_at
     FROM fixed_expense_rules WHERE user_id = ? ${personId ? "AND (person_id = ? OR person_id IS NULL)" : ""} ORDER BY created_at DESC`,
    ...(personId ? [userId, personId] : [userId])
  );
  const fixedOccurrences = all<FixedOccurrenceRow>(
    `SELECT id, rule_id, category_id, person_id, title, amount_cents, due_date, paid_date, payment_method, notes
     FROM fixed_expense_occurrences WHERE user_id = ? ${personId ? "AND (person_id = ? OR person_id IS NULL)" : ""} ORDER BY due_date ASC`,
    ...(personId ? [userId, personId] : [userId])
  );
  const variableExpenses = all<VariableExpenseRow>(
    `SELECT id, category_id, person_id, title, amount_cents, spent_date, payment_method, notes, tags_json, credit_card_id
     FROM variable_expenses WHERE user_id = ? ${personId ? "AND (person_id = ? OR person_id IS NULL)" : ""} ORDER BY spent_date DESC, created_at DESC`,
    ...(personId ? [userId, personId] : [userId])
  );
  const installmentPlans = all<InstallmentPlanRow>(
    `SELECT id, category_id, person_id, title, total_amount_cents, installment_count, first_due_date, notes
     FROM installment_plans WHERE user_id = ? ${personId ? "AND (person_id = ? OR person_id IS NULL)" : ""} ORDER BY created_at DESC`,
    ...(personId ? [userId, personId] : [userId])
  );
  const installmentOccurrences = all<InstallmentOccurrenceRow>(
    `SELECT id, plan_id, sequence_number, amount_cents, due_date, paid_date
     FROM installment_occurrences WHERE user_id = ? ORDER BY due_date ASC`,
    userId
  );
  const creditCards = all<CreditCardRow>(
    "SELECT id, name, issuer, brand, limit_cents, closing_day, due_day, last_four, color FROM credit_cards WHERE user_id = ? ORDER BY name ASC",
    userId
  );
  const bankAccounts = all<BankAccountRow>(
    "SELECT id, bank_code, bank_name, agency, account_number, initial_balance_cents, initial_balance_date FROM bank_accounts WHERE user_id = ? ORDER BY bank_name ASC, created_at DESC",
    userId
  );
  const cardPurchases = all<CreditCardPurchaseRow>(
    `SELECT id, card_id, category_id, person_id, title, merchant, total_amount_cents, installment_count, purchase_date, notes
     FROM credit_card_purchases WHERE user_id = ? ${personId ? "AND (person_id = ? OR person_id IS NULL)" : ""} ORDER BY purchase_date DESC, created_at DESC`,
    ...(personId ? [userId, personId] : [userId])
  );
  const cardInstallments = all<CreditCardInstallmentRow>(
    "SELECT id, purchase_id, card_id, sequence_number, amount_cents, statement_month, due_date, paid_at FROM credit_card_installments WHERE user_id = ? ORDER BY due_date ASC",
    userId
  );
  const debts = all<DebtRow>(
    `SELECT id, person_id, creditor, original_amount_cents, current_balance_cents, interest_rate, due_date, priority, status, notes
     FROM debts WHERE user_id = ? ${personId ? "AND (person_id = ? OR person_id IS NULL)" : ""} ORDER BY due_date ASC`,
    ...(personId ? [userId, personId] : [userId])
  );
  const debtPayments = all<DebtPaymentRow>(
    "SELECT id, debt_id, amount_cents, paid_date, status, notes FROM debt_payments WHERE user_id = ? ORDER BY paid_date DESC, created_at DESC",
    userId
  );
  const goals = all<GoalRow>(
    "SELECT id, name, target_amount_cents, due_date, notes FROM goals WHERE user_id = ? ORDER BY due_date ASC",
    userId
  );
  const goalContributions = all<GoalContributionRow>(
    "SELECT id, goal_id, amount_cents, contributed_date, bank_account_label, notes FROM goal_contributions WHERE user_id = ? ORDER BY contributed_date DESC, created_at DESC",
    userId
  );

  return {
    categories,
    categoryMap: new Map(categories.map((category) => [category.id, category])),
    people,
    personMap: new Map(people.map((person) => [person.id, person])),
    budgets,
    incomes,
    fixedRules,
    fixedOccurrences,
    variableExpenses,
    installmentPlans,
    installmentOccurrences,
    creditCards,
    bankAccounts,
    cardPurchases,
    cardInstallments,
    debts,
    debtPayments,
    goals,
    goalContributions
  };
}

function enrichState(userId: string, personId?: string) {
  const state = loadState(userId, personId);
  const today = todayDate();

  const incomes = state.incomes.map((income) => ({
    id: income.id,
    amountCents: income.amount_cents,
    expectedDate: income.expected_date,
    receivedDate: income.received_date,
    status: getStatus(income.expected_date, income.received_date, "predicted", "received"),
    categoryId: income.category_id,
    categoryName: income.category_id ? state.categoryMap.get(income.category_id)?.name ?? null : null,
    personId: income.person_id,
    personName: income.person_id ? state.personMap.get(income.person_id)?.name ?? null : null,
    origin: income.origin,
    bankAccountLabel: income.bank_account_label,
    notes: income.notes
  }));

  const fixedOccurrences = state.fixedOccurrences.map((occurrence) => ({
    id: occurrence.id,
    ruleId: occurrence.rule_id,
    title: occurrence.title,
    amountCents: occurrence.amount_cents,
    dueDate: occurrence.due_date,
    paidDate: occurrence.paid_date,
    paymentMethod: occurrence.payment_method,
    status: getStatus(occurrence.due_date, occurrence.paid_date, "pending", "paid"),
    categoryId: occurrence.category_id,
    categoryName: state.categoryMap.get(occurrence.category_id)?.name ?? null,
    personId: occurrence.person_id,
    personName: occurrence.person_id ? state.personMap.get(occurrence.person_id)?.name ?? null : null,
    notes: occurrence.notes
  }));

  const fixedRules = state.fixedRules.map((rule) => {
    const occurrences = fixedOccurrences.filter((occurrence) => occurrence.ruleId === rule.id);
    const remainingBalance = sumBy(
      occurrences.filter((occurrence) => !occurrence.paidDate),
      (occurrence) => occurrence.amountCents
    );

    return {
      id: rule.id,
      title: rule.title,
      amountCents: rule.amount_cents,
      recurrence: rule.recurrence,
      startDate: rule.start_date,
      endDate: rule.end_date,
      isPaused: Boolean(rule.is_paused),
      paymentMethod: rule.payment_method,
      notes: rule.notes,
      categoryId: rule.category_id,
      categoryName: state.categoryMap.get(rule.category_id)?.name ?? null,
      personId: rule.person_id,
      personName: rule.person_id ? state.personMap.get(rule.person_id)?.name ?? null : null,
      closedAt: rule.closed_at,
      occurrenceCount: occurrences.length,
      remainingBalanceCents: remainingBalance,
      nextDueDate: occurrences.find((occurrence) => !occurrence.paidDate)?.dueDate ?? null
    };
  });

  const variableExpenses = state.variableExpenses.map((expense) => ({
    id: expense.id,
    title: expense.title,
    amountCents: expense.amount_cents,
    spentDate: expense.spent_date,
    paymentMethod: expense.payment_method,
    categoryId: expense.category_id,
    categoryName: state.categoryMap.get(expense.category_id)?.name ?? null,
    personId: expense.person_id,
    personName: expense.person_id ? state.personMap.get(expense.person_id)?.name ?? null : null,
    notes: expense.notes,
    tags: expense.tags_json ? JSON.parse(expense.tags_json) : [],
    creditCardId: expense.credit_card_id,
    settledInCash: !expense.credit_card_id
  }));

  const installmentOccurrences = state.installmentOccurrences.map((occurrence) => ({
    id: occurrence.id,
    planId: occurrence.plan_id,
    sequenceNumber: occurrence.sequence_number,
    amountCents: occurrence.amount_cents,
    dueDate: occurrence.due_date,
    paidDate: occurrence.paid_date,
    status: getStatus(occurrence.due_date, occurrence.paid_date, "pending", "paid")
  }));

  const installmentPlans = state.installmentPlans.map((plan) => {
    const occurrences = installmentOccurrences.filter((occurrence) => occurrence.planId === plan.id);
    const paidAmountCents = sumBy(
      occurrences.filter((occurrence) => occurrence.paidDate),
      (occurrence) => occurrence.amountCents
    );

    return {
      id: plan.id,
      title: plan.title,
      totalAmountCents: plan.total_amount_cents,
      installmentCount: plan.installment_count,
      firstDueDate: plan.first_due_date,
      notes: plan.notes,
      categoryId: plan.category_id,
      categoryName: state.categoryMap.get(plan.category_id)?.name ?? null,
      personId: plan.person_id,
      personName: plan.person_id ? state.personMap.get(plan.person_id)?.name ?? null : null,
      installmentAmountCents: occurrences[0]?.amountCents ?? 0,
      paidAmountCents,
      remainingBalanceCents: Math.max(plan.total_amount_cents - paidAmountCents, 0),
      monthlyImpactCents: sumBy(
        occurrences.filter((occurrence) => monthKey(occurrence.dueDate) === monthKey(today)),
        (occurrence) => occurrence.amountCents
      ),
      occurrences
    };
  });

  const cardInstallments = state.cardInstallments.map((installment) => ({
    id: installment.id,
    purchaseId: installment.purchase_id,
    cardId: installment.card_id,
    sequenceNumber: installment.sequence_number,
    amountCents: installment.amount_cents,
    statementMonth: installment.statement_month,
    dueDate: installment.due_date,
    paidAt: installment.paid_at,
    status: getStatus(installment.due_date, installment.paid_at, "pending", "paid")
  }));

  const cards = state.creditCards.map((card) => {
    const purchases = state.cardPurchases
      .filter((purchase) => purchase.card_id === card.id)
      .map((purchase) => {
        const installments = cardInstallments.filter((installment) => installment.purchaseId === purchase.id);
        const paidAmountCents = sumBy(
          installments.filter((installment) => installment.paidAt),
          (installment) => installment.amountCents
        );

        return {
          id: purchase.id,
          title: purchase.title,
          merchant: purchase.merchant,
          totalAmountCents: purchase.total_amount_cents,
          installmentCount: purchase.installment_count,
          purchaseDate: purchase.purchase_date,
          notes: purchase.notes,
          categoryId: purchase.category_id,
          categoryName: purchase.category_id ? state.categoryMap.get(purchase.category_id)?.name ?? null : null,
          personId: purchase.person_id,
          personName: purchase.person_id ? state.personMap.get(purchase.person_id)?.name ?? null : null,
          remainingAmountCents: Math.max(purchase.total_amount_cents - paidAmountCents, 0),
          installments
        };
      });

    const pendingInstallments = cardInstallments.filter((installment) => installment.cardId === card.id && !installment.paidAt);
    const nextStatementDueDate = pendingInstallments[0]?.dueDate ?? null;
    const nextStatementAmountCents = nextStatementDueDate
      ? sumBy(
          pendingInstallments.filter((installment) => installment.dueDate === nextStatementDueDate),
          (installment) => installment.amountCents
        )
      : 0;
    const outstandingAmountCents = sumBy(pendingInstallments, (installment) => installment.amountCents);

    return {
      id: card.id,
      name: card.name,
      issuer: card.issuer,
      brand: card.brand,
      limitCents: card.limit_cents,
      closingDay: card.closing_day,
      dueDay: card.due_day,
      lastFour: card.last_four,
      color: card.color,
      currentSpendCents: outstandingAmountCents,
      availableLimitCents: Math.max(card.limit_cents - outstandingAmountCents, 0),
      nextStatementDueDate,
      nextStatementAmountCents,
      purchases,
      installments: cardInstallments.filter((installment) => installment.cardId === card.id)
    };
  });

  const bankAccounts = state.bankAccounts.map((account) => ({
    id: account.id,
    bankCode: account.bank_code,
    bankName: account.bank_name,
    agency: account.agency,
    accountNumber: account.account_number,
    initialBalanceCents: account.initial_balance_cents,
    initialBalanceDate: account.initial_balance_date
  }));

  const debts = state.debts.map((debt) => {
    const payments = state.debtPayments.filter((payment) => payment.debt_id === debt.id);
    const paidAmountCents = sumBy(
      payments.filter((payment) => (payment.status ?? "paid") === "paid"),
      (payment) => payment.amount_cents
    );

    return {
      id: debt.id,
      creditor: debt.creditor,
      originalAmountCents: debt.original_amount_cents,
      currentBalanceCents: debt.current_balance_cents,
      interestRate: debt.interest_rate,
      dueDate: debt.due_date,
      priority: debt.priority,
      status:
        debt.current_balance_cents <= 0
          ? "settled"
          : compareDate(debt.due_date, today) < 0 && debt.status !== "settled"
            ? "overdue"
            : debt.status,
      notes: debt.notes,
      personId: debt.person_id,
      personName: debt.person_id ? state.personMap.get(debt.person_id)?.name ?? null : null,
      paidAmountCents,
      payments: payments.map((payment) => ({
        id: payment.id,
        amountCents: payment.amount_cents,
        paidDate: payment.paid_date,
        status: payment.status ?? "paid",
        notes: payment.notes
      }))
    };
  });

  const goals = state.goals.map((goal) => {
    const contributions = state.goalContributions.filter((contribution) => contribution.goal_id === goal.id);
    const accumulatedAmountCents = sumBy(contributions, (contribution) => contribution.amount_cents);
    const remainingAmountCents = Math.max(goal.target_amount_cents - accumulatedAmountCents, 0);
    const lastContributionDate = contributions[0]?.contributed_date ?? null;

    return {
      id: goal.id,
      name: goal.name,
      targetAmountCents: goal.target_amount_cents,
      dueDate: goal.due_date,
      notes: goal.notes,
      accumulatedAmountCents,
      remainingAmountCents,
      progress: goal.target_amount_cents > 0 ? accumulatedAmountCents / goal.target_amount_cents : 0,
      monthlySuggestionCents: Math.ceil(remainingAmountCents / monthsUntil(goal.due_date)),
      lastContributionDate,
      contributions: contributions.map((contribution) => ({
        id: contribution.id,
        amountCents: contribution.amount_cents,
        contributedDate: contribution.contributed_date,
        bankAccountLabel: contribution.bank_account_label,
        notes: contribution.notes
      }))
    };
  });

  const monthlyBudgetUsage = state.budgets.map((budget) => {
    const category = state.categoryMap.get(budget.category_id);
    const variableSpend = sumBy(
      variableExpenses.filter(
        (expense) => expense.categoryId === budget.category_id && monthKey(expense.spentDate) === budget.period_month
      ),
      (expense) => expense.amountCents
    );
    const fixedSpend = sumBy(
      fixedOccurrences.filter(
        (occurrence) => occurrence.categoryId === budget.category_id && monthKey(occurrence.dueDate) === budget.period_month
      ),
      (occurrence) => occurrence.amountCents
    );
    const installmentSpend = sumBy(
      installmentPlans.flatMap((plan) =>
        plan.categoryId === budget.category_id
          ? plan.occurrences.filter((occurrence) => monthKey(occurrence.dueDate) === budget.period_month)
          : []
      ),
      (occurrence) => occurrence.amountCents
    );
    const consumedCents = variableSpend + fixedSpend + installmentSpend;

    return {
      id: budget.id,
      categoryId: budget.category_id,
      categoryName: category?.name ?? "Categoria",
      periodMonth: budget.period_month,
      amountCents: budget.amount_cents,
      alertThreshold: budget.alert_threshold,
      consumedCents,
      remainingCents: budget.amount_cents - consumedCents,
      ratio: budget.amount_cents > 0 ? consumedCents / budget.amount_cents : 0
    };
  });

  return {
    today,
    categories: state.categories,
    people: state.people,
    budgets: monthlyBudgetUsage,
    incomes,
    fixedRules,
    fixedOccurrences,
    variableExpenses,
    installmentPlans,
    cards,
    bankAccounts,
    debts,
    goals
  };
}

function buildDashboardFromState(state: ReturnType<typeof enrichState>) {
  const currentMonth = monthKey(state.today);
  const incomesThisMonth = state.incomes.filter((income) => monthKey(income.expectedDate) === currentMonth);
  const fixedThisMonth = state.fixedOccurrences.filter((occurrence) => monthKey(occurrence.dueDate) === currentMonth);
  const installmentsThisMonth = state.installmentPlans.flatMap((plan) =>
    plan.occurrences.filter((occurrence) => monthKey(occurrence.dueDate) === currentMonth)
  );
  const cardThisMonth = state.cards.flatMap((card) =>
    card.installments.filter((installment) => monthKey(installment.dueDate) === currentMonth)
  );
  const directCashExpensesThisMonth = state.variableExpenses.filter((expense) => monthKey(expense.spentDate) === currentMonth);
  const debtPaymentsThisMonth = state.debts.flatMap((debt) =>
    debt.payments.filter((payment) => monthKey(payment.paidDate) === currentMonth)
  );

  const realizedIncome = sumBy(
    state.incomes.filter((income) => income.receivedDate),
    (income) => income.amountCents
  );
  const realizedExpense =
    sumBy(
      state.variableExpenses.filter((expense) => expense.settledInCash),
      (expense) => expense.amountCents
    ) +
    sumBy(
      state.fixedOccurrences.filter((occurrence) => occurrence.paidDate),
      (occurrence) => occurrence.amountCents
    ) +
    sumBy(
      state.installmentPlans.flatMap((plan) => plan.occurrences.filter((occurrence) => occurrence.paidDate)),
      (occurrence) => occurrence.amountCents
    ) +
    sumBy(
      state.cards.flatMap((card) => card.installments.filter((installment) => installment.paidAt)),
      (installment) => installment.amountCents
    ) +
    sumBy(
      state.debts.flatMap((debt) => debt.payments),
      (payment) => payment.amountCents
    );

  const predictedIncome = sumBy(incomesThisMonth, (income) => income.amountCents);
  const predictedExpense =
    sumBy(fixedThisMonth, (occurrence) => occurrence.amountCents) +
    sumBy(installmentsThisMonth, (occurrence) => occurrence.amountCents) +
    sumBy(cardThisMonth, (installment) => installment.amountCents) +
    sumBy(directCashExpensesThisMonth.filter((expense) => expense.settledInCash), (expense) => expense.amountCents) +
    sumBy(debtPaymentsThisMonth, (payment) => payment.amountCents);

  return {
    currentBalanceCents: realizedIncome - realizedExpense,
    predictedBalanceCents: predictedIncome - predictedExpense,
    incomeReceivedCents: sumBy(incomesThisMonth.filter((income) => income.receivedDate), (income) => income.amountCents),
    incomePredictedCents: predictedIncome,
    expensesPaidCents:
      sumBy(fixedThisMonth.filter((occurrence) => occurrence.paidDate), (occurrence) => occurrence.amountCents) +
      sumBy(installmentsThisMonth.filter((occurrence) => occurrence.paidDate), (occurrence) => occurrence.amountCents) +
      sumBy(cardThisMonth.filter((installment) => installment.paidAt), (installment) => installment.amountCents) +
      sumBy(directCashExpensesThisMonth.filter((expense) => expense.settledInCash), (expense) => expense.amountCents) +
      sumBy(debtPaymentsThisMonth, (payment) => payment.amountCents),
    expensesPredictedCents: predictedExpense,
    dueSoon: state.fixedOccurrences.filter(
      (occurrence) => !occurrence.paidDate && compareDate(occurrence.dueDate, addDays(state.today, 7)) <= 0 && compareDate(occurrence.dueDate, state.today) >= 0
    ).length,
    overdueCount:
      state.fixedOccurrences.filter((occurrence) => occurrence.status === "overdue").length +
      state.installmentPlans.flatMap((plan) => plan.occurrences).filter((occurrence) => occurrence.status === "overdue").length +
      state.cards.flatMap((card) => card.installments).filter((installment) => installment.status === "overdue").length,
    installmentCommittedCents: sumBy(
      state.installmentPlans.flatMap((plan) => plan.occurrences.filter((occurrence) => !occurrence.paidDate)),
      (occurrence) => occurrence.amountCents
    ),
    debtTotalCents: sumBy(state.debts.filter((debt) => debt.status !== "settled"), (debt) => debt.currentBalanceCents),
    goalsProgress: state.goals.map((goal) => ({
      id: goal.id,
      name: goal.name,
      progress: goal.progress,
      remainingAmountCents: goal.remainingAmountCents,
      monthlySuggestionCents: goal.monthlySuggestionCents
    })),
    topAlerts: buildAlertsFromState(state).slice(0, 6)
  };
}

function buildAlertsFromState(state: ReturnType<typeof enrichState>) {
  const alerts: Array<{
    id: string;
    level: "info" | "warning" | "danger";
    title: string;
    description: string;
    scope: string;
    amountCents?: number;
  }> = [];

  for (const occurrence of state.fixedOccurrences) {
    if (occurrence.status === "overdue") {
      alerts.push({
        id: `fixed-${occurrence.id}`,
        level: "danger",
        title: "Conta fixa atrasada",
        description: `${occurrence.title} venceu em ${occurrence.dueDate}.`,
        scope: "fixed-expenses",
        amountCents: occurrence.amountCents
      });
    } else if (!occurrence.paidDate && compareDate(occurrence.dueDate, state.today) === 0) {
      alerts.push({
        id: `fixed-today-${occurrence.id}`,
        level: "warning",
        title: "Conta vence hoje",
        description: `${occurrence.title} vence hoje.`,
        scope: "fixed-expenses",
        amountCents: occurrence.amountCents
      });
    }
  }

  for (const budget of state.budgets) {
    if (budget.ratio >= 1) {
      alerts.push({
        id: `budget-over-${budget.id}`,
        level: "danger",
        title: "Limite estourado",
        description: `${budget.categoryName} ultrapassou o limite de ${budget.periodMonth}.`,
        scope: "budgets",
        amountCents: budget.remainingCents
      });
    } else if (budget.ratio >= budget.alertThreshold / 100) {
      alerts.push({
        id: `budget-near-${budget.id}`,
        level: "warning",
        title: "Categoria perto do limite",
        description: `${budget.categoryName} ja consumiu ${Math.round(budget.ratio * 100)}% do orcamento.`,
        scope: "budgets",
        amountCents: budget.consumedCents
      });
    }
  }

  for (const card of state.cards) {
    const usageRatio = card.limitCents > 0 ? card.currentSpendCents / card.limitCents : 0;

    if (usageRatio >= 0.9) {
      alerts.push({
        id: `card-high-${card.id}`,
        level: "danger",
        title: "Cartao perto do limite",
        description: `${card.name} esta usando ${Math.round(usageRatio * 100)}% do limite.`,
        scope: "cards",
        amountCents: card.currentSpendCents
      });
    } else if (card.nextStatementDueDate && compareDate(card.nextStatementDueDate, addDays(state.today, 5)) <= 0) {
      alerts.push({
        id: `card-due-${card.id}`,
        level: "warning",
        title: "Fatura vence em breve",
        description: `${card.name} vence em ${card.nextStatementDueDate}.`,
        scope: "cards",
        amountCents: card.nextStatementAmountCents
      });
    }
  }

  for (const debt of state.debts) {
    if (debt.status === "overdue" || debt.priority === "critical") {
      alerts.push({
        id: `debt-${debt.id}`,
        level: debt.status === "overdue" ? "danger" : "warning",
        title: "Divida critica",
        description: `${debt.creditor} tem saldo aberto de ${debt.currentBalanceCents / 100}.`,
        scope: "debts",
        amountCents: debt.currentBalanceCents
      });
    }
  }

  for (const goal of state.goals) {
    if (!goal.lastContributionDate || compareDate(goal.lastContributionDate, addDays(state.today, -30)) < 0) {
      alerts.push({
        id: `goal-${goal.id}`,
        level: "info",
        title: "Meta sem aporte recente",
        description: `${goal.name} precisa de aportes para manter o prazo.`,
        scope: "goals",
        amountCents: goal.monthlySuggestionCents
      });
    }
  }

  return alerts.sort((a, b) => {
    const levelWeight = { danger: 0, warning: 1, info: 2 };
    return levelWeight[a.level] - levelWeight[b.level];
  });
}

function buildCalendarFromState(state: ReturnType<typeof enrichState>, month: string) {
  const monthStart = `${month}-01`;
  const nextMonth = addMonths(monthStart, 1);
  const events: Array<{
    id: string;
    date: string;
    type: string;
    title: string;
    amountCents: number;
    status: string;
  }> = [];

  for (const income of state.incomes) {
    if (monthKey(income.expectedDate) === month) {
      events.push({
        id: `income-${income.id}`,
        date: income.expectedDate,
        type: "income",
        title: income.origin || income.categoryName || "Receita",
        amountCents: income.amountCents,
        status: income.status
      });
    }
  }

  for (const occurrence of state.fixedOccurrences) {
    if (monthKey(occurrence.dueDate) === month) {
      events.push({
        id: `fixed-${occurrence.id}`,
        date: occurrence.dueDate,
        type: "fixed-expense",
        title: occurrence.title,
        amountCents: occurrence.amountCents,
        status: occurrence.status
      });
    }
  }

  for (const plan of state.installmentPlans) {
    for (const occurrence of plan.occurrences) {
      if (monthKey(occurrence.dueDate) === month) {
        events.push({
          id: `installment-${occurrence.id}`,
          date: occurrence.dueDate,
          type: "installment",
          title: `${plan.title} ${occurrence.sequenceNumber}/${plan.installmentCount}`,
          amountCents: occurrence.amountCents,
          status: occurrence.status
        });
      }
    }
  }

  for (const card of state.cards) {
    if (card.nextStatementDueDate && monthKey(card.nextStatementDueDate) === month) {
      events.push({
        id: `statement-${card.id}-${card.nextStatementDueDate}`,
        date: card.nextStatementDueDate,
        type: "statement",
        title: `Fatura ${card.name}`,
        amountCents: card.nextStatementAmountCents,
        status: compareDate(card.nextStatementDueDate, state.today) < 0 ? "overdue" : "pending"
      });
    }
  }

  for (const debt of state.debts) {
    if (monthKey(debt.dueDate) === month && debt.status !== "settled") {
      events.push({
        id: `debt-${debt.id}`,
        date: debt.dueDate,
        type: "debt",
        title: debt.creditor,
        amountCents: debt.currentBalanceCents,
        status: debt.status
      });
    }
  }

  const days = Array.from({ length: parseDate(nextMonth).getUTCDate() === 1 ? parseDate(addDays(nextMonth, -1)).getUTCDate() : 31 }, (_, index) => {
    const date = `${month}-${String(index + 1).padStart(2, "0")}`;
    const dayEvents = events.filter((event) => event.date === date);
    return {
      date,
      totalInflowCents: sumBy(dayEvents.filter((event) => event.type === "income"), (event) => event.amountCents),
      totalOutflowCents: sumBy(dayEvents.filter((event) => event.type !== "income"), (event) => event.amountCents),
      events: dayEvents
    };
  });

  return { month, days, events };
}

function buildReportsFromState(state: ReturnType<typeof enrichState>, month: string, year: string) {
  const monthlyIncomes = state.incomes.filter((income) => monthKey(income.expectedDate) === month);
  const monthlyVariable = state.variableExpenses.filter((expense) => monthKey(expense.spentDate) === month);
  const monthlyFixed = state.fixedOccurrences.filter((occurrence) => monthKey(occurrence.dueDate) === month);
  const monthlyInstallments = state.installmentPlans.flatMap((plan) =>
    plan.occurrences.filter((occurrence) => monthKey(occurrence.dueDate) === month).map((occurrence) => ({
      ...occurrence,
      categoryName: plan.categoryName,
      title: plan.title
    }))
  );
  const monthlyCard = state.cards.flatMap((card) =>
    card.installments.filter((installment) => monthKey(installment.dueDate) === month).map((installment) => ({
      ...installment,
      cardName: card.name
    }))
  );

  const categoryTotals = new Map<string, number>();

  for (const expense of monthlyVariable) {
    categoryTotals.set(expense.categoryName || "Sem categoria", (categoryTotals.get(expense.categoryName || "Sem categoria") ?? 0) + expense.amountCents);
  }

  for (const occurrence of monthlyFixed) {
    categoryTotals.set(occurrence.categoryName || "Sem categoria", (categoryTotals.get(occurrence.categoryName || "Sem categoria") ?? 0) + occurrence.amountCents);
  }

  for (const occurrence of monthlyInstallments) {
    categoryTotals.set(occurrence.categoryName || "Sem categoria", (categoryTotals.get(occurrence.categoryName || "Sem categoria") ?? 0) + occurrence.amountCents);
  }

  const evolution = Array.from({ length: 12 }, (_, index) => {
    const monthValue = `${year}-${String(index + 1).padStart(2, "0")}`;
    const monthIncome = sumBy(
      state.incomes.filter((income) => monthKey(income.expectedDate) === monthValue),
      (income) => income.amountCents
    );
    const monthExpense =
      sumBy(state.fixedOccurrences.filter((occurrence) => monthKey(occurrence.dueDate) === monthValue), (occurrence) => occurrence.amountCents) +
      sumBy(state.variableExpenses.filter((expense) => monthKey(expense.spentDate) === monthValue), (expense) => expense.amountCents) +
      sumBy(
        state.installmentPlans.flatMap((plan) => plan.occurrences.filter((occurrence) => monthKey(occurrence.dueDate) === monthValue)),
        (occurrence) => occurrence.amountCents
      ) +
      sumBy(
        state.cards.flatMap((card) => card.installments.filter((installment) => monthKey(installment.dueDate) === monthValue)),
        (installment) => installment.amountCents
      );

    return {
      month: monthValue,
      incomeCents: monthIncome,
      expenseCents: monthExpense,
      balanceCents: monthIncome - monthExpense
    };
  });

  return {
    monthlySummary: {
      incomeCents: sumBy(monthlyIncomes, (income) => income.amountCents),
      expenseCents:
        sumBy(monthlyVariable, (expense) => expense.amountCents) +
        sumBy(monthlyFixed, (occurrence) => occurrence.amountCents) +
        sumBy(monthlyInstallments, (occurrence) => occurrence.amountCents) +
        sumBy(monthlyCard, (installment) => installment.amountCents),
      realizedIncomeCents: sumBy(monthlyIncomes.filter((income) => income.receivedDate), (income) => income.amountCents),
      realizedExpenseCents:
        sumBy(monthlyVariable.filter((expense) => expense.settledInCash), (expense) => expense.amountCents) +
        sumBy(monthlyFixed.filter((occurrence) => occurrence.paidDate), (occurrence) => occurrence.amountCents) +
        sumBy(monthlyInstallments.filter((occurrence) => occurrence.paidDate), (occurrence) => occurrence.amountCents) +
        sumBy(monthlyCard.filter((installment) => installment.paidAt), (installment) => installment.amountCents)
    },
    categoryBreakdown: Array.from(categoryTotals.entries())
      .map(([name, amountCents]) => ({ name, amountCents }))
      .sort((a, b) => b.amountCents - a.amountCents),
    topExpenses: [
      ...monthlyVariable.map((expense) => ({ title: expense.title, amountCents: expense.amountCents, date: expense.spentDate })),
      ...monthlyFixed.map((occurrence) => ({ title: occurrence.title, amountCents: occurrence.amountCents, date: occurrence.dueDate })),
      ...monthlyInstallments.map((occurrence) => ({ title: occurrence.title, amountCents: occurrence.amountCents, date: occurrence.dueDate }))
    ]
      .sort((a, b) => b.amountCents - a.amountCents)
      .slice(0, 8),
    topIncomeSources: monthlyIncomes
      .map((income) => ({ title: income.origin || income.categoryName || "Receita", amountCents: income.amountCents, date: income.expectedDate }))
      .sort((a, b) => b.amountCents - a.amountCents)
      .slice(0, 8),
    evolution
  };
}

export function getDashboard(userId: string, personId?: string) {
  return buildDashboardFromState(enrichState(userId, personId));
}

export function getAlerts(userId: string, personId?: string) {
  return buildAlertsFromState(enrichState(userId, personId));
}

export function getCalendar(userId: string, month: string, personId?: string) {
  return buildCalendarFromState(enrichState(userId, personId), month);
}

export function getReports(userId: string, month: string, year: string, personId?: string) {
  return buildReportsFromState(enrichState(userId, personId), month, year);
}

export function listModuleData(userId: string, personId?: string) {
  return enrichState(userId, personId);
}

export function saveOnboarding(userId: string, input: { householdName?: string; currency?: string; locale?: string; firstPersonName?: string }) {
  transaction(() => {
    run(
      "UPDATE user_preferences SET household_name = COALESCE(?, household_name), currency = COALESCE(?, currency), locale = COALESCE(?, locale), onboarding_completed = 1, updated_at = ? WHERE user_id = ?",
      normalizeText(input.householdName),
      normalizeText(input.currency),
      normalizeText(input.locale),
      nowIso(),
      userId
    );

    if (normalizeText(input.firstPersonName)) {
      const person = get<PersonRow>("SELECT id, name, relationship, color, avatar_data_url, is_default FROM people WHERE user_id = ? AND is_default = 1", userId);

      if (person) {
        run("UPDATE people SET name = ? WHERE id = ?", normalizeText(input.firstPersonName), person.id);
      }
    }
  });
}

export function savePreferences(userId: string, input: { currency?: string; locale?: string; householdName?: string; weekStartsOn?: number }) {
  run(
    "UPDATE user_preferences SET currency = COALESCE(?, currency), locale = COALESCE(?, locale), household_name = COALESCE(?, household_name), week_starts_on = COALESCE(?, week_starts_on), updated_at = ? WHERE user_id = ?",
    normalizeText(input.currency),
    normalizeText(input.locale),
    normalizeText(input.householdName),
    input.weekStartsOn ?? null,
    nowIso(),
    userId
  );

  return getBootstrap(userId).preferences;
}

function normalizeAvatarDataUrl(value: Maybe<string>) {
  const dataUrl = normalizeText(value);

  if (!dataUrl) {
    return null;
  }

  if (!/^data:image\/(png|jpe?g|webp|gif);base64,/i.test(dataUrl)) {
    throw new Error("Formato de imagem invalido.");
  }

  if (dataUrl.length > 850_000) {
    throw new Error("Imagem muito grande.");
  }

  return dataUrl;
}

export function createPerson(userId: string, input: { name: string; relationship?: string; color?: string; avatarDataUrl?: string }) {
  const id = createId();
  run(
    "INSERT INTO people (id, user_id, name, relationship, color, avatar_data_url, is_default, created_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?)",
    id,
    userId,
    input.name.trim(),
    normalizeText(input.relationship),
    normalizeText(input.color) ?? "#64748b",
    normalizeAvatarDataUrl(input.avatarDataUrl),
    nowIso()
  );

  return listModuleData(userId).people;
}

export function updatePerson(
  userId: string,
  personId: string,
  input: Partial<{
    name: string;
    relationship: string;
    color: string;
    avatarDataUrl: string | null;
  }>
) {
  const person = get<PersonRow>(
    "SELECT id, name, relationship, color, avatar_data_url, is_default FROM people WHERE user_id = ? AND id = ? AND archived_at IS NULL",
    userId,
    personId
  );

  if (!person) {
    throw new Error("Pessoa nao encontrada.");
  }

  const updates: string[] = [];
  const values: any[] = [];

  if ("name" in input) {
    const nextName = String(input.name ?? "").trim();
    if (!nextName) {
      throw new Error("Nome da pessoa obrigatorio.");
    }
    updates.push("name = ?");
    values.push(nextName);
  }

  if ("relationship" in input) {
    updates.push("relationship = ?");
    values.push(normalizeText(input.relationship));
  }

  if ("color" in input) {
    updates.push("color = ?");
    values.push(normalizeText(input.color) ?? person.color ?? "#64748b");
  }

  if ("avatarDataUrl" in input) {
    updates.push("avatar_data_url = ?");
    values.push(normalizeAvatarDataUrl(input.avatarDataUrl));
  }

  if (updates.length === 0) {
    return listModuleData(userId).people;
  }

  values.push(personId, userId);
  run(`UPDATE people SET ${updates.join(", ")} WHERE id = ? AND user_id = ?`, ...values);

  return listModuleData(userId).people;
}

export function deletePerson(userId: string, personId: string) {
  const person = get<PersonRow>(
    "SELECT id, name, relationship, color, avatar_data_url, is_default FROM people WHERE user_id = ? AND id = ? AND archived_at IS NULL",
    userId,
    personId
  );

  if (!person) {
    throw new Error("Pessoa nao encontrada.");
  }

  transaction(() => {
    run("UPDATE people SET archived_at = ? WHERE user_id = ? AND id = ?", nowIso(), userId, personId);

    if (person.is_default) {
      const replacement = get<{ id: string }>(
        "SELECT id FROM people WHERE user_id = ? AND id <> ? AND archived_at IS NULL ORDER BY is_default DESC, created_at ASC LIMIT 1",
        userId,
        personId
      );
      if (replacement) {
        run("UPDATE people SET is_default = CASE WHEN id = ? THEN 1 ELSE 0 END WHERE user_id = ? AND archived_at IS NULL", replacement.id, userId);
      }
    }
  });

  return listModuleData(userId).people;
}

export function createCategory(userId: string, input: { type: "income" | "expense"; name: string; color?: string; icon?: string }) {
  const name = input.name.trim();

  if (!name) {
    throw new Error("Nome da categoria obrigatorio.");
  }

  const existing = get<{ id: string }>(
    "SELECT id FROM categories WHERE user_id = ? AND type = ? AND lower(name) = lower(?)",
    userId,
    input.type,
    name
  );

  if (existing) {
    throw new Error("Ja existe uma categoria com esse nome.");
  }

  run(
    "INSERT INTO categories (id, user_id, type, name, color, icon, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
    createId(),
    userId,
    input.type,
    name,
    normalizeText(input.color) ?? "#cbd5e1",
    normalizeText(input.icon),
    nowIso()
  );

  return getBootstrap(userId).categories;
}

export function updateCategory(userId: string, categoryId: string, input: { name?: string; color?: string; icon?: string }) {
  const category = get<CategoryRow>(
    "SELECT id, type, name, color, icon FROM categories WHERE user_id = ? AND id = ?",
    userId,
    categoryId
  );

  if (!category) {
    throw new Error("Categoria nao encontrada.");
  }

  const nextName = input.name !== undefined ? String(input.name).trim() : category.name;
  if (!nextName) {
    throw new Error("Nome da categoria obrigatorio.");
  }

  const duplicated = get<{ id: string }>(
    "SELECT id FROM categories WHERE user_id = ? AND type = ? AND lower(name) = lower(?) AND id <> ?",
    userId,
    category.type,
    nextName,
    categoryId
  );

  if (duplicated) {
    throw new Error("Ja existe uma categoria com esse nome.");
  }

  const nextColor = input.color !== undefined ? normalizeText(input.color) ?? category.color : category.color;
  const nextIcon = input.icon !== undefined ? normalizeText(input.icon) : category.icon;

  run(
    "UPDATE categories SET name = ?, color = ?, icon = ? WHERE user_id = ? AND id = ?",
    nextName,
    nextColor,
    nextIcon,
    userId,
    categoryId
  );

  return getBootstrap(userId).categories;
}

export function deleteCategory(userId: string, categoryId: string) {
  const category = get<{ id: string }>("SELECT id FROM categories WHERE user_id = ? AND id = ?", userId, categoryId);
  if (!category) {
    throw new Error("Categoria nao encontrada.");
  }

  const related = get<{ total: number }>(
    `SELECT
      (SELECT COUNT(*) FROM budgets WHERE user_id = ? AND category_id = ?) +
      (SELECT COUNT(*) FROM fixed_expense_rules WHERE user_id = ? AND category_id = ?) +
      (SELECT COUNT(*) FROM fixed_expense_occurrences WHERE user_id = ? AND category_id = ?) +
      (SELECT COUNT(*) FROM variable_expenses WHERE user_id = ? AND category_id = ?) +
      (SELECT COUNT(*) FROM installment_plans WHERE user_id = ? AND category_id = ?) +
      (SELECT COUNT(*) FROM card_purchases WHERE user_id = ? AND category_id = ?) AS total`,
    userId,
    categoryId,
    userId,
    categoryId,
    userId,
    categoryId,
    userId,
    categoryId,
    userId,
    categoryId,
    userId,
    categoryId
  );

  if ((related?.total ?? 0) > 0) {
    throw new Error("Nao e possivel excluir categoria com movimentacoes.");
  }

  run("DELETE FROM categories WHERE user_id = ? AND id = ?", userId, categoryId);
  return getBootstrap(userId).categories;
}

export function upsertBudget(userId: string, input: { categoryId: string; periodMonth: string; amount: MoneyInput; alertThreshold?: number }) {
  const existing = get<BudgetRow>(
    "SELECT id, category_id, period_month, amount_cents, alert_threshold FROM budgets WHERE user_id = ? AND category_id = ? AND period_month = ?",
    userId,
    input.categoryId,
    input.periodMonth
  );

  if (existing) {
    run(
      "UPDATE budgets SET amount_cents = ?, alert_threshold = ? WHERE id = ?",
      amountToCents(input.amount),
      input.alertThreshold ?? existing.alert_threshold,
      existing.id
    );
  } else {
    run(
      "INSERT INTO budgets (id, user_id, category_id, period_month, amount_cents, alert_threshold, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
      createId(),
      userId,
      input.categoryId,
      input.periodMonth,
      amountToCents(input.amount),
      input.alertThreshold ?? 80,
      nowIso()
    );
  }

  return listModuleData(userId).budgets;
}

export function deleteBudget(userId: string, budgetId: string) {
  const deleted = run("DELETE FROM budgets WHERE user_id = ? AND id = ?", userId, budgetId);

  if ((deleted.changes ?? 0) === 0) {
    throw new Error("Limite nao encontrado.");
  }

  return listModuleData(userId).budgets;
}

export function createIncome(
  userId: string,
  input: {
    categoryId?: string;
    personId?: string;
    origin?: string;
    bankAccountLabel?: string;
    notes?: string;
    amount: MoneyInput;
    expectedDate: string;
    receivedDate?: string;
  }
) {
  const id = createId();
  const now = nowIso();
  run(
    `INSERT INTO incomes
      (id, user_id, category_id, person_id, origin, bank_account_label, notes, amount_cents, expected_date, received_date, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    id,
    userId,
    normalizeText(input.categoryId),
    normalizeText(input.personId),
    normalizeText(input.origin),
    normalizeText(input.bankAccountLabel),
    normalizeText(input.notes),
    amountToCents(input.amount),
    input.expectedDate,
    normalizeText(input.receivedDate),
    now,
    now
  );

  return listModuleData(userId).incomes;
}

export function updateIncome(
  userId: string,
  incomeId: string,
  input: Partial<{
    categoryId: string;
    personId: string;
    origin: string;
    bankAccountLabel: string;
    notes: string;
    amount: MoneyInput;
    expectedDate: string;
    receivedDate: string | null;
    status: string;
  }>
) {
  const existing = get<IncomeRow>(
    "SELECT id, expected_date, received_date, origin, bank_account_label, notes, person_id, category_id, amount_cents FROM incomes WHERE id = ? AND user_id = ?",
    incomeId,
    userId
  );

  if (!existing) {
    throw new Error("Ganho nao encontrado.");
  }

  const updates: string[] = [];
  const values: any[] = [];

  if ("categoryId" in input && input.categoryId !== undefined) {
    updates.push("category_id = ?");
    values.push(normalizeText(input.categoryId));
  }

  if ("personId" in input && input.personId !== undefined) {
    updates.push("person_id = ?");
    values.push(normalizeText(input.personId));
  }

  if ("origin" in input && input.origin !== undefined) {
    updates.push("origin = ?");
    values.push(normalizeText(input.origin));
  }

  if ("bankAccountLabel" in input && input.bankAccountLabel !== undefined) {
    updates.push("bank_account_label = ?");
    values.push(normalizeText(input.bankAccountLabel));
  }

  if ("notes" in input && input.notes !== undefined) {
    updates.push("notes = ?");
    values.push(normalizeText(input.notes));
  }

  if ("amount" in input && input.amount !== undefined) {
    updates.push("amount_cents = ?");
    values.push(amountToCents(input.amount));
  }

  if ("expectedDate" in input && input.expectedDate) {
    updates.push("expected_date = ?");
    values.push(String(input.expectedDate));
  }

  let nextReceivedDate: string | null | undefined;

  if ("receivedDate" in input && input.receivedDate !== undefined) {
    nextReceivedDate = normalizeText(input.receivedDate as string | null | undefined);
  }

  if ("status" in input && input.status !== undefined) {
    const normalizedStatus = String(input.status ?? "").toLowerCase();

    if (["received", "paid", "settled", "saved"].includes(normalizedStatus)) {
      nextReceivedDate =
        normalizeText(input.receivedDate as string | null | undefined) ??
        normalizeText(input.expectedDate) ??
        existing.received_date ??
        existing.expected_date ??
        todayDate();
    } else if (["pending", "predicted", "active", "negotiated", "overdue"].includes(normalizedStatus)) {
      nextReceivedDate = null;
    }
  }

  if (nextReceivedDate !== undefined) {
    updates.push("received_date = ?");
    values.push(nextReceivedDate);
  }

  if (updates.length === 0) {
    return listModuleData(userId).incomes;
  }

  updates.push("updated_at = ?");
  values.push(nowIso());
  values.push(incomeId, userId);

  run(`UPDATE incomes SET ${updates.join(", ")} WHERE id = ? AND user_id = ?`, ...values);

  return listModuleData(userId).incomes;
}

export function deleteIncome(userId: string, incomeId: string) {
  run("DELETE FROM incomes WHERE id = ? AND user_id = ?", incomeId, userId);
  return listModuleData(userId).incomes;
}

export function receiveIncome(userId: string, incomeId: string, receivedDate?: string) {
  run(
    "UPDATE incomes SET received_date = ?, updated_at = ? WHERE id = ? AND user_id = ?",
    receivedDate ?? todayDate(),
    nowIso(),
    incomeId,
    userId
  );

  return listModuleData(userId).incomes;
}

export function createFixedExpenseRule(
  userId: string,
  input: {
    categoryId: string;
    personId?: string;
    title: string;
    amount: MoneyInput;
    recurrence: FixedRuleRow["recurrence"];
    startDate: string;
    endDate?: string;
    paymentMethod: string;
    notes?: string;
  }
) {
  transaction(() => {
    const now = nowIso();
    run(
      `INSERT INTO fixed_expense_rules
        (id, user_id, category_id, person_id, title, amount_cents, recurrence, start_date, end_date, is_paused, payment_method, notes, closed_at, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, NULL, ?, ?)`,
      createId(),
      userId,
      input.categoryId,
      normalizeText(input.personId),
      input.title.trim(),
      amountToCents(input.amount),
      input.recurrence,
      input.startDate,
      normalizeText(input.endDate),
      input.paymentMethod,
      normalizeText(input.notes),
      now,
      now
    );
  });

  ensureRecurringOccurrences(userId);
  return {
    rules: listModuleData(userId).fixedRules,
    occurrences: listModuleData(userId).fixedOccurrences
  };
}

export function updateFixedExpenseRule(
  userId: string,
  ruleId: string,
  input: Partial<{
    categoryId: string;
    personId: string;
    title: string;
    amount: MoneyInput;
    recurrence: FixedRuleRow["recurrence"];
    startDate: string;
    endDate: string;
    isPaused: boolean;
    paymentMethod: string;
    notes: string;
    close: boolean;
  }>
) {
  const existing = get<FixedRuleRow>(
    "SELECT id, category_id, person_id, title, amount_cents, recurrence, start_date, end_date, is_paused, payment_method, notes, closed_at FROM fixed_expense_rules WHERE id = ? AND user_id = ?",
    ruleId,
    userId
  );

  if (!existing) {
    throw new Error("Regra nao encontrada.");
  }

  transaction(() => {
    run(
      `UPDATE fixed_expense_rules
       SET category_id = ?, person_id = ?, title = ?, amount_cents = ?, recurrence = ?, start_date = ?, end_date = ?, is_paused = ?, payment_method = ?, notes = ?, closed_at = ?, updated_at = ?
       WHERE id = ? AND user_id = ?`,
      input.categoryId ?? existing.category_id,
      normalizeText(input.personId) ?? existing.person_id,
      input.title?.trim() ?? existing.title,
      input.amount !== undefined ? amountToCents(input.amount) : existing.amount_cents,
      input.recurrence ?? existing.recurrence,
      input.startDate ?? existing.start_date,
      normalizeText(input.endDate) ?? existing.end_date,
      input.isPaused !== undefined ? Number(input.isPaused) : existing.is_paused,
      input.paymentMethod ?? existing.payment_method,
      normalizeText(input.notes) ?? existing.notes,
      input.close ? nowIso() : existing.closed_at,
      nowIso(),
      ruleId,
      userId
    );

    run(
      "DELETE FROM fixed_expense_occurrences WHERE rule_id = ? AND user_id = ? AND paid_date IS NULL AND due_date >= ?",
      ruleId,
      userId,
      todayDate()
    );
  });

  ensureRecurringOccurrences(userId);
  return {
    rules: listModuleData(userId).fixedRules,
    occurrences: listModuleData(userId).fixedOccurrences
  };
}

export function payFixedOccurrence(userId: string, occurrenceId: string, paidDate?: string) {
  run(
    "UPDATE fixed_expense_occurrences SET paid_date = ?, updated_at = ? WHERE id = ? AND user_id = ?",
    paidDate ?? todayDate(),
    nowIso(),
    occurrenceId,
    userId
  );

  return listModuleData(userId).fixedOccurrences;
}

export function updateFixedOccurrence(
  userId: string,
  occurrenceId: string,
  input: Partial<{
    categoryId: string;
    personId: string;
    title: string;
    amount: MoneyInput;
    dueDate: string;
    paymentMethod: string;
    notes: string;
    paidDate: string | null;
    status: string;
  }>
) {
  const existing = get<FixedOccurrenceRow>(
    "SELECT id, rule_id, category_id, person_id, title, amount_cents, due_date, paid_date, payment_method, notes FROM fixed_expense_occurrences WHERE id = ? AND user_id = ?",
    occurrenceId,
    userId
  );

  if (!existing) {
    throw new Error("Ocorrencia nao encontrada.");
  }

  const updates: string[] = [];
  const values: any[] = [];

  if ("categoryId" in input) {
    updates.push("category_id = ?");
    values.push(normalizeText(input.categoryId) ?? existing.category_id);
  }

  if ("personId" in input) {
    updates.push("person_id = ?");
    values.push(normalizeText(input.personId));
  }

  if ("title" in input) {
    const nextTitle = normalizeText(input.title);
    if (nextTitle) {
      updates.push("title = ?");
      values.push(nextTitle);
    }
  }

  if ("amount" in input && input.amount !== undefined) {
    updates.push("amount_cents = ?");
    values.push(amountToCents(input.amount));
  }

  if ("dueDate" in input && input.dueDate) {
    updates.push("due_date = ?");
    values.push(String(input.dueDate));
  }

  if ("paymentMethod" in input) {
    const nextPaymentMethod = normalizeText(input.paymentMethod);
    if (nextPaymentMethod) {
      updates.push("payment_method = ?");
      values.push(nextPaymentMethod);
    }
  }

  if ("notes" in input) {
    updates.push("notes = ?");
    values.push(normalizeText(input.notes));
  }

  let nextPaidDate: string | null | undefined;

  if ("paidDate" in input) {
    nextPaidDate = normalizeText(input.paidDate as string | null | undefined);
  }

  if ("status" in input) {
    const normalizedStatus = String(input.status ?? "").toLowerCase();

    if (["paid", "received", "settled", "saved"].includes(normalizedStatus)) {
      nextPaidDate = normalizeText(input.paidDate as string | null | undefined) ?? existing.paid_date ?? todayDate();
    } else if (["pending", "predicted", "active", "negotiated", "overdue"].includes(normalizedStatus)) {
      nextPaidDate = null;
    }
  }

  if (nextPaidDate !== undefined) {
    updates.push("paid_date = ?");
    values.push(nextPaidDate);
  }

  if (updates.length === 0) {
    return listModuleData(userId).fixedOccurrences;
  }

  updates.push("updated_at = ?");
  values.push(nowIso());
  values.push(occurrenceId, userId);

  run(`UPDATE fixed_expense_occurrences SET ${updates.join(", ")} WHERE id = ? AND user_id = ?`, ...values);

  return listModuleData(userId).fixedOccurrences;
}

export function createVariableExpense(
  userId: string,
  input: {
    categoryId: string;
    personId?: string;
    title: string;
    amount: MoneyInput;
    spentDate: string;
    paymentMethod: string;
    notes?: string;
    tags?: string[];
    creditCardId?: string;
    installmentCount?: number;
  }
) {
  transaction(() => {
    run(
      `INSERT INTO variable_expenses
        (id, user_id, category_id, person_id, title, amount_cents, spent_date, payment_method, notes, tags_json, credit_card_id, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      createId(),
      userId,
      input.categoryId,
      normalizeText(input.personId),
      input.title.trim(),
      amountToCents(input.amount),
      input.spentDate,
      input.paymentMethod,
      normalizeText(input.notes),
      JSON.stringify(input.tags ?? []),
      normalizeText(input.creditCardId),
      nowIso()
    );

    if (input.paymentMethod === "credit_card" && input.creditCardId) {
      createCreditCardPurchaseInternal(userId, {
        cardId: input.creditCardId,
        categoryId: input.categoryId,
        personId: input.personId,
        title: input.title,
        merchant: input.title,
        totalAmount: input.amount,
        installmentCount: input.installmentCount ?? 1,
        purchaseDate: input.spentDate,
        notes: input.notes
      });
    }
  });

  return listModuleData(userId).variableExpenses;
}

export function updateVariableExpense(
  userId: string,
  expenseId: string,
  input: Partial<{
    categoryId: string;
    personId: string;
    title: string;
    amount: MoneyInput;
    spentDate: string;
    paymentMethod: string;
    notes: string;
    tags: string[];
    creditCardId: string;
  }>
) {
  const existing = get<VariableExpenseRow>(
    "SELECT id, category_id, person_id, title, amount_cents, spent_date, payment_method, notes, tags_json, credit_card_id FROM variable_expenses WHERE id = ? AND user_id = ?",
    expenseId,
    userId
  );

  if (!existing) {
    throw new Error("Despesa variavel nao encontrada.");
  }

  const updates: string[] = [];
  const values: any[] = [];

  if ("categoryId" in input) {
    updates.push("category_id = ?");
    values.push(normalizeText(input.categoryId) ?? existing.category_id);
  }

  if ("personId" in input) {
    updates.push("person_id = ?");
    values.push(normalizeText(input.personId));
  }

  if ("title" in input) {
    const nextTitle = normalizeText(input.title);
    if (nextTitle) {
      updates.push("title = ?");
      values.push(nextTitle);
    }
  }

  if ("amount" in input && input.amount !== undefined) {
    updates.push("amount_cents = ?");
    values.push(amountToCents(input.amount));
  }

  if ("spentDate" in input && input.spentDate) {
    updates.push("spent_date = ?");
    values.push(String(input.spentDate));
  }

  if ("paymentMethod" in input) {
    const nextPaymentMethod = normalizeText(input.paymentMethod);
    if (nextPaymentMethod) {
      updates.push("payment_method = ?");
      values.push(nextPaymentMethod);
    }
  }

  if ("notes" in input) {
    updates.push("notes = ?");
    values.push(normalizeText(input.notes));
  }

  if ("tags" in input) {
    updates.push("tags_json = ?");
    values.push(JSON.stringify(Array.isArray(input.tags) ? input.tags : []));
  }

  if ("creditCardId" in input) {
    updates.push("credit_card_id = ?");
    values.push(normalizeText(input.creditCardId));
  }

  if (updates.length === 0) {
    return listModuleData(userId).variableExpenses;
  }

  values.push(expenseId, userId);
  run(`UPDATE variable_expenses SET ${updates.join(", ")} WHERE id = ? AND user_id = ?`, ...values);

  return listModuleData(userId).variableExpenses;
}

export function createInstallmentPlan(
  userId: string,
  input: {
    categoryId: string;
    personId?: string;
    title: string;
    totalAmount: MoneyInput;
    installmentCount: number;
    firstDueDate: string;
    notes?: string;
  }
) {
  transaction(() => {
    const totalAmountCents = amountToCents(input.totalAmount);
    const planId = createId();
    const now = nowIso();
    run(
      `INSERT INTO installment_plans
        (id, user_id, category_id, person_id, title, total_amount_cents, installment_count, first_due_date, notes, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      planId,
      userId,
      input.categoryId,
      normalizeText(input.personId),
      input.title.trim(),
      totalAmountCents,
      input.installmentCount,
      input.firstDueDate,
      normalizeText(input.notes),
      now,
      now
    );

    for (const installment of distributeInstallments(totalAmountCents, input.installmentCount)) {
      run(
        `INSERT INTO installment_occurrences
          (id, user_id, plan_id, sequence_number, amount_cents, due_date, paid_date, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, NULL, ?, ?)`,
        createId(),
        userId,
        planId,
        installment.sequenceNumber,
        installment.amountCents,
        addMonths(input.firstDueDate, installment.sequenceNumber - 1),
        now,
        now
      );
    }
  });

  return listModuleData(userId).installmentPlans;
}

export function updateInstallmentPlan(
  userId: string,
  planId: string,
  input: Partial<{
    categoryId: string;
    personId: string;
    title: string;
    notes: string;
  }>
) {
  const existing = get<InstallmentPlanRow>(
    "SELECT id, category_id, person_id, title, total_amount_cents, installment_count, first_due_date, notes FROM installment_plans WHERE id = ? AND user_id = ?",
    planId,
    userId
  );

  if (!existing) {
    throw new Error("Parcelamento nao encontrado.");
  }

  const updates: string[] = [];
  const values: any[] = [];

  if ("categoryId" in input) {
    updates.push("category_id = ?");
    values.push(normalizeText(input.categoryId) ?? existing.category_id);
  }

  if ("personId" in input) {
    updates.push("person_id = ?");
    values.push(normalizeText(input.personId));
  }

  if ("title" in input) {
    const nextTitle = normalizeText(input.title);
    if (nextTitle) {
      updates.push("title = ?");
      values.push(nextTitle);
    }
  }

  if ("notes" in input) {
    updates.push("notes = ?");
    values.push(normalizeText(input.notes));
  }

  if (updates.length === 0) {
    return listModuleData(userId).installmentPlans;
  }

  updates.push("updated_at = ?");
  values.push(nowIso());
  values.push(planId, userId);

  run(`UPDATE installment_plans SET ${updates.join(", ")} WHERE id = ? AND user_id = ?`, ...values);

  return listModuleData(userId).installmentPlans;
}

export function updateInstallmentOccurrence(
  userId: string,
  occurrenceId: string,
  input: Partial<{
    amount: MoneyInput;
    dueDate: string;
    paidDate: string | null;
    status: string;
  }>
) {
  const existing = get<InstallmentOccurrenceRow>(
    "SELECT id, plan_id, sequence_number, amount_cents, due_date, paid_date FROM installment_occurrences WHERE id = ? AND user_id = ?",
    occurrenceId,
    userId
  );

  if (!existing) {
    throw new Error("Parcela nao encontrada.");
  }

  const updates: string[] = [];
  const values: any[] = [];
  let amountChanged = false;

  if ("amount" in input && input.amount !== undefined) {
    updates.push("amount_cents = ?");
    values.push(amountToCents(input.amount));
    amountChanged = true;
  }

  if ("dueDate" in input && input.dueDate) {
    updates.push("due_date = ?");
    values.push(String(input.dueDate));
  }

  let nextPaidDate: string | null | undefined;

  if ("paidDate" in input) {
    nextPaidDate = normalizeText(input.paidDate as string | null | undefined);
  }

  if ("status" in input) {
    const normalizedStatus = String(input.status ?? "").toLowerCase();
    if (["paid", "received", "settled", "saved"].includes(normalizedStatus)) {
      nextPaidDate = normalizeText(input.paidDate as string | null | undefined) ?? existing.paid_date ?? todayDate();
    } else if (["pending", "predicted", "active", "negotiated", "overdue"].includes(normalizedStatus)) {
      nextPaidDate = null;
    }
  }

  if (nextPaidDate !== undefined) {
    updates.push("paid_date = ?");
    values.push(nextPaidDate);
  }

  if (updates.length === 0) {
    return listModuleData(userId).installmentPlans;
  }

  transaction(() => {
    updates.push("updated_at = ?");
    values.push(nowIso());
    values.push(occurrenceId, userId);
    run(`UPDATE installment_occurrences SET ${updates.join(", ")} WHERE id = ? AND user_id = ?`, ...values);

    if (amountChanged) {
      const planTotal = get<{ total: number }>(
        "SELECT COALESCE(SUM(amount_cents), 0) AS total FROM installment_occurrences WHERE user_id = ? AND plan_id = ?",
        userId,
        existing.plan_id
      )?.total ?? 0;

      run("UPDATE installment_plans SET total_amount_cents = ?, updated_at = ? WHERE id = ? AND user_id = ?", planTotal, nowIso(), existing.plan_id, userId);
    }
  });

  return listModuleData(userId).installmentPlans;
}

export function payInstallmentOccurrence(userId: string, occurrenceId: string, paidDate?: string) {
  run(
    "UPDATE installment_occurrences SET paid_date = ?, updated_at = ? WHERE id = ? AND user_id = ?",
    paidDate ?? todayDate(),
    nowIso(),
    occurrenceId,
    userId
  );

  return listModuleData(userId).installmentPlans;
}

export function createCreditCard(
  userId: string,
  input: { name: string; issuer?: string; brand?: string; limit: MoneyInput; closingDay: number; dueDay: number; lastFour?: string; color?: string }
) {
  const lastFour = normalizeLastFour(input.lastFour);

  run(
    `INSERT INTO credit_cards
      (id, user_id, name, issuer, brand, limit_cents, closing_day, due_day, last_four, color, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    createId(),
    userId,
    input.name.trim(),
    normalizeText(input.issuer),
    normalizeText(input.brand),
    amountToCents(input.limit),
    input.closingDay,
    input.dueDay,
    lastFour,
    normalizeText(input.color) ?? "#0b7dff",
    nowIso(),
    nowIso()
  );

  return listModuleData(userId).cards;
}

export function updateCreditCard(
  userId: string,
  cardId: string,
  input: { name?: string; issuer?: string; brand?: string; limit?: MoneyInput; closingDay?: number; dueDay?: number; lastFour?: string | null; color?: string }
) {
  const existing = get<CreditCardRow>(
    "SELECT id, name, issuer, brand, limit_cents, closing_day, due_day, last_four, color FROM credit_cards WHERE id = ? AND user_id = ?",
    cardId,
    userId
  );

  if (!existing) {
    throw new Error("Cartao nao encontrado.");
  }

  const nextName = normalizeText(input.name) ?? existing.name;
  const nextIssuer = normalizeText(input.issuer) ?? existing.issuer;
  const nextBrand = normalizeText(input.brand) ?? existing.brand;
  const nextLimitCents = input.limit === undefined ? existing.limit_cents : amountToCents(input.limit);
  const nextClosingDay = Number.isFinite(Number(input.closingDay)) ? Number(input.closingDay) : existing.closing_day;
  const nextDueDay = Number.isFinite(Number(input.dueDay)) ? Number(input.dueDay) : existing.due_day;
  const nextLastFour = input.lastFour === undefined ? existing.last_four : normalizeLastFour(input.lastFour);
  const nextColor = normalizeText(input.color) ?? existing.color ?? "#0b7dff";

  run(
    `UPDATE credit_cards
      SET name = ?, issuer = ?, brand = ?, limit_cents = ?, closing_day = ?, due_day = ?, last_four = ?, color = ?, updated_at = ?
      WHERE id = ? AND user_id = ?`,
    nextName,
    nextIssuer,
    nextBrand,
    nextLimitCents,
    nextClosingDay,
    nextDueDay,
    nextLastFour,
    nextColor,
    nowIso(),
    cardId,
    userId
  );

  return listModuleData(userId).cards;
}

function createCreditCardPurchaseInternal(
  userId: string,
  input: {
    cardId: string;
    categoryId?: string;
    personId?: string;
    title: string;
    merchant?: string;
    totalAmount: MoneyInput;
    installmentCount: number;
    purchaseDate: string;
    notes?: string;
  }
) {
  const card = get<CreditCardRow>(
    "SELECT id, name, issuer, brand, limit_cents, closing_day, due_day, last_four, color FROM credit_cards WHERE id = ? AND user_id = ?",
    input.cardId,
    userId
  );

  if (!card) {
    throw new Error("Cartao nao encontrado.");
  }

  const outstanding = get<{ total: number }>(
    "SELECT COALESCE(SUM(amount_cents), 0) AS total FROM credit_card_installments WHERE user_id = ? AND card_id = ? AND paid_at IS NULL",
    userId,
    input.cardId
  )?.total ?? 0;
  const totalAmountCents = amountToCents(input.totalAmount);

  if (outstanding + totalAmountCents > card.limit_cents) {
    throw new Error("Limite do cartao insuficiente para essa compra.");
  }

  const purchaseId = createId();
  const now = nowIso();

  run(
    `INSERT INTO credit_card_purchases
      (id, user_id, card_id, category_id, person_id, title, merchant, total_amount_cents, installment_count, purchase_date, notes, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    purchaseId,
    userId,
    input.cardId,
    normalizeText(input.categoryId),
    normalizeText(input.personId),
    input.title.trim(),
    normalizeText(input.merchant),
    totalAmountCents,
    input.installmentCount,
    input.purchaseDate,
    normalizeText(input.notes),
    now
  );

  const firstDueDate = computeCardFirstDueDate(input.purchaseDate, card.closing_day, card.due_day);

  for (const installment of distributeInstallments(totalAmountCents, input.installmentCount)) {
    const dueDate = addMonths(firstDueDate, installment.sequenceNumber - 1);
    run(
      `INSERT INTO credit_card_installments
        (id, user_id, purchase_id, card_id, sequence_number, amount_cents, statement_month, due_date, paid_at, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?)`,
      createId(),
      userId,
      purchaseId,
      input.cardId,
      installment.sequenceNumber,
      installment.amountCents,
      monthKey(dueDate),
      dueDate,
      now,
      now
    );
  }
}

export function createCreditCardPurchase(
  userId: string,
  input: {
    cardId: string;
    categoryId?: string;
    personId?: string;
    title: string;
    merchant?: string;
    totalAmount: MoneyInput;
    installmentCount: number;
    purchaseDate: string;
    notes?: string;
  }
) {
  transaction(() => {
    createCreditCardPurchaseInternal(userId, input);

    if (normalizeText(input.categoryId)) {
      run(
        `INSERT INTO variable_expenses
          (id, user_id, category_id, person_id, title, amount_cents, spent_date, payment_method, notes, tags_json, credit_card_id, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, 'credit_card', ?, ?, ?, ?)`,
        createId(),
        userId,
        input.categoryId,
        normalizeText(input.personId),
        input.title.trim(),
        amountToCents(input.totalAmount),
        input.purchaseDate,
        normalizeText(input.notes),
        JSON.stringify([]),
        input.cardId,
        nowIso()
      );
    }
  });

  return listModuleData(userId).cards;
}

export function payCardStatement(userId: string, cardId: string, dueDate: string, paidDate?: string, amountPaid?: MoneyInput) {
  const paymentDate = paidDate ?? todayDate();

  const pendingInstallments = all<CreditCardInstallmentRow>(
    "SELECT id, purchase_id, card_id, sequence_number, amount_cents, statement_month, due_date, paid_at FROM credit_card_installments WHERE user_id = ? AND card_id = ? AND due_date = ? AND paid_at IS NULL ORDER BY sequence_number ASC, id ASC",
    userId,
    cardId,
    dueDate
  );

  if (pendingInstallments.length === 0) {
    return listModuleData(userId).cards;
  }

  const hasPartialAmount = amountPaid !== undefined && amountPaid !== null && String(amountPaid).trim() !== "";
  if (!hasPartialAmount) {
    run(
      "UPDATE credit_card_installments SET paid_at = ?, updated_at = ? WHERE user_id = ? AND card_id = ? AND due_date = ? AND paid_at IS NULL",
      paymentDate,
      nowIso(),
      userId,
      cardId,
      dueDate
    );
    return listModuleData(userId).cards;
  }

  const amountPaidCents = amountToCents(amountPaid as MoneyInput);
  if (amountPaidCents <= 0) {
    throw new Error("Informe um valor maior que zero para ajustar a fatura pendente.");
  }

  const totalPendingCents = pendingInstallments.reduce((sum, installment) => sum + installment.amount_cents, 0);
  const amountToApplyCents = Math.min(amountPaidCents, totalPendingCents);

  transaction(() => {
    const updateStamp = nowIso();
    let remainingCents = amountToApplyCents;

    for (const installment of pendingInstallments) {
      if (remainingCents <= 0) {
        break;
      }

      if (remainingCents >= installment.amount_cents) {
        run(
          "UPDATE credit_card_installments SET paid_at = ?, updated_at = ? WHERE id = ? AND user_id = ? AND paid_at IS NULL",
          paymentDate,
          updateStamp,
          installment.id,
          userId
        );
        remainingCents -= installment.amount_cents;
      } else {
        run(
          "UPDATE credit_card_installments SET amount_cents = ?, updated_at = ? WHERE id = ? AND user_id = ? AND paid_at IS NULL",
          installment.amount_cents - remainingCents,
          updateStamp,
          installment.id,
          userId
        );
        remainingCents = 0;
      }
    }
  });

  return listModuleData(userId).cards;
}

export function deleteCreditCard(userId: string, cardId: string) {
  run("DELETE FROM credit_cards WHERE id = ? AND user_id = ?", cardId, userId);
  return listModuleData(userId).cards;
}

export function createBankAccount(
  userId: string,
  input: {
    bankCode?: string;
    bankName: string;
    agency?: string;
    accountNumber?: string;
    initialBalance?: MoneyInput;
    initialBalanceDate?: string;
  }
) {
  const bankName = normalizeText(input.bankName);
  if (!bankName) {
    throw new Error("Banco obrigatorio.");
  }

  run(
    `INSERT INTO bank_accounts
      (id, user_id, bank_code, bank_name, agency, account_number, initial_balance_cents, initial_balance_date, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    createId(),
    userId,
    normalizeText(input.bankCode),
    bankName,
    normalizeText(input.agency),
    normalizeText(input.accountNumber),
    input.initialBalance === undefined ? 0 : amountToCents(input.initialBalance),
    normalizeText(input.initialBalanceDate) ?? todayDate(),
    nowIso(),
    nowIso()
  );

  return listModuleData(userId).bankAccounts;
}

export function deleteBankAccount(userId: string, accountId: string) {
  run("DELETE FROM bank_accounts WHERE id = ? AND user_id = ?", accountId, userId);
  return listModuleData(userId).bankAccounts;
}

export function createDebt(
  userId: string,
  input: {
    personId?: string;
    creditor: string;
    originalAmount: MoneyInput;
    currentBalance?: MoneyInput;
    interestRate?: number;
    dueDate: string;
    priority: DebtRow["priority"];
    status?: DebtRow["status"];
    notes?: string;
  }
) {
  const originalAmountCents = amountToCents(input.originalAmount);
  const currentBalanceCents = input.currentBalance !== undefined ? amountToCents(input.currentBalance) : originalAmountCents;

  run(
    `INSERT INTO debts
      (id, user_id, person_id, creditor, original_amount_cents, current_balance_cents, interest_rate, due_date, priority, status, notes, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    createId(),
    userId,
    normalizeText(input.personId),
    input.creditor.trim(),
    originalAmountCents,
    currentBalanceCents,
    input.interestRate ?? null,
    input.dueDate,
    input.priority,
    input.status ?? "active",
    normalizeText(input.notes),
    nowIso(),
    nowIso()
  );

  return listModuleData(userId).debts;
}

export function updateDebt(
  userId: string,
  debtId: string,
  input: Partial<{
    personId: string;
    creditor: string;
    currentBalance: MoneyInput;
    dueDate: string;
    priority: DebtRow["priority"];
    status: DebtRow["status"];
    notes: string;
  }>
) {
  const existing = get<DebtRow>(
    "SELECT id, person_id, creditor, original_amount_cents, current_balance_cents, interest_rate, due_date, priority, status, notes FROM debts WHERE id = ? AND user_id = ?",
    debtId,
    userId
  );

  if (!existing) {
    throw new Error("Divida nao encontrada.");
  }

  const updates: string[] = [];
  const values: any[] = [];

  if ("personId" in input) {
    updates.push("person_id = ?");
    values.push(normalizeText(input.personId));
  }

  if ("creditor" in input) {
    const nextCreditor = normalizeText(input.creditor);
    if (nextCreditor) {
      updates.push("creditor = ?");
      values.push(nextCreditor);
    }
  }

  if ("currentBalance" in input && input.currentBalance !== undefined) {
    updates.push("current_balance_cents = ?");
    values.push(Math.max(amountToCents(input.currentBalance), 0));
  }

  if ("dueDate" in input && input.dueDate) {
    updates.push("due_date = ?");
    values.push(String(input.dueDate));
  }

  if ("priority" in input && input.priority) {
    updates.push("priority = ?");
    values.push(input.priority);
  }

  if ("status" in input && input.status) {
    updates.push("status = ?");
    values.push(input.status);
  }

  if ("notes" in input) {
    updates.push("notes = ?");
    values.push(normalizeText(input.notes));
  }

  if (updates.length === 0) {
    return listModuleData(userId).debts;
  }

  updates.push("updated_at = ?");
  values.push(nowIso());
  values.push(debtId, userId);
  run(`UPDATE debts SET ${updates.join(", ")} WHERE id = ? AND user_id = ?`, ...values);

  return listModuleData(userId).debts;
}

export function recordDebtPayment(
  userId: string,
  debtId: string,
  input: { amount: MoneyInput; paidDate?: string; status?: "pending" | "overdue" | "paid"; notes?: string }
) {
  const debt = get<DebtRow>(
    "SELECT id, person_id, creditor, original_amount_cents, current_balance_cents, interest_rate, due_date, priority, status, notes FROM debts WHERE id = ? AND user_id = ?",
    debtId,
    userId
  );

  if (!debt) {
    throw new Error("Divida nao encontrada.");
  }

  const paymentAmountCents = amountToCents(input.amount);
  const paymentStatus = input.status ?? "paid";
  const effectivePaymentCents = paymentStatus === "paid" ? paymentAmountCents : 0;
  const nextBalance = Math.max(debt.current_balance_cents - effectivePaymentCents, 0);

  transaction(() => {
    run(
      "INSERT INTO debt_payments (id, user_id, debt_id, amount_cents, paid_date, status, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      createId(),
      userId,
      debtId,
      paymentAmountCents,
      input.paidDate ?? todayDate(),
      paymentStatus,
      normalizeText(input.notes),
      nowIso()
    );

    run(
      "UPDATE debts SET current_balance_cents = ?, status = ?, updated_at = ? WHERE id = ? AND user_id = ?",
      nextBalance,
      nextBalance === 0 ? "settled" : debt.status,
      nowIso(),
      debtId,
      userId
    );
  });

  return listModuleData(userId).debts;
}

export function updateDebtPayment(
  userId: string,
  debtId: string,
  paymentId: string,
  input: Partial<{ amount: MoneyInput; paidDate: string; status: "pending" | "overdue" | "paid"; notes: string }>
) {
  const debt = get<DebtRow>(
    "SELECT id, person_id, creditor, original_amount_cents, current_balance_cents, interest_rate, due_date, priority, status, notes FROM debts WHERE id = ? AND user_id = ?",
    debtId,
    userId
  );

  if (!debt) {
    throw new Error("Divida nao encontrada.");
  }

  const payment = get<DebtPaymentRow>(
    "SELECT id, debt_id, amount_cents, paid_date, status, notes FROM debt_payments WHERE id = ? AND debt_id = ? AND user_id = ?",
    paymentId,
    debtId,
    userId
  );

  if (!payment) {
    throw new Error("Pagamento nao encontrado.");
  }

  const updates: string[] = [];
  const values: any[] = [];
  const nextPaymentAmountCents =
    "amount" in input && input.amount !== undefined ? Math.max(amountToCents(input.amount), 0) : payment.amount_cents;
  const nextPaymentStatus =
    "status" in input && input.status !== undefined ? input.status : (payment.status ?? "paid");

  if ("amount" in input && input.amount !== undefined) {
    updates.push("amount_cents = ?");
    values.push(nextPaymentAmountCents);
  }

  if ("paidDate" in input && input.paidDate) {
    updates.push("paid_date = ?");
    values.push(String(input.paidDate));
  }

  if ("status" in input && input.status) {
    updates.push("status = ?");
    values.push(input.status);
  }

  if ("notes" in input) {
    updates.push("notes = ?");
    values.push(normalizeText(input.notes));
  }

  if (updates.length === 0) {
    return listModuleData(userId).debts;
  }

  transaction(() => {
    values.push(paymentId, debtId, userId);
    run(`UPDATE debt_payments SET ${updates.join(", ")} WHERE id = ? AND debt_id = ? AND user_id = ?`, ...values);

    const previousEffectiveAmount = (payment.status ?? "paid") === "paid" ? payment.amount_cents : 0;
    const nextEffectiveAmount = nextPaymentStatus === "paid" ? nextPaymentAmountCents : 0;
    const balanceDelta = nextEffectiveAmount - previousEffectiveAmount;
    const nextBalance = Math.max(debt.current_balance_cents - balanceDelta, 0);
    const nextStatus = nextBalance === 0 ? "settled" : debt.status === "negotiated" ? "negotiated" : "active";

    run(
      "UPDATE debts SET current_balance_cents = ?, status = ?, updated_at = ? WHERE id = ? AND user_id = ?",
      nextBalance,
      nextStatus,
      nowIso(),
      debtId,
      userId
    );
  });

  return listModuleData(userId).debts;
}

export function createGoal(userId: string, input: { name: string; targetAmount: MoneyInput; dueDate: string; notes?: string }) {
  run(
    "INSERT INTO goals (id, user_id, name, target_amount_cents, due_date, notes, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    createId(),
    userId,
    input.name.trim(),
    amountToCents(input.targetAmount),
    input.dueDate,
    normalizeText(input.notes),
    nowIso(),
    nowIso()
  );

  return listModuleData(userId).goals;
}

export function contributeGoal(
  userId: string,
  goalId: string,
  input: { amount: MoneyInput; contributedDate?: string; bankAccountLabel?: string; notes?: string }
) {
  run(
    "INSERT INTO goal_contributions (id, user_id, goal_id, amount_cents, contributed_date, bank_account_label, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    createId(),
    userId,
    goalId,
    amountToCents(input.amount),
    input.contributedDate ?? todayDate(),
    normalizeText(input.bankAccountLabel),
    normalizeText(input.notes),
    nowIso()
  );

  return listModuleData(userId).goals;
}

export function updateGoalContribution(
  userId: string,
  goalId: string,
  contributionId: string,
  input: Partial<{ amount: MoneyInput; contributedDate: string; bankAccountLabel: string | null; notes: string }>
) {
  const goal = get<GoalRow>(
    "SELECT id, name, target_amount_cents, due_date, notes FROM goals WHERE id = ? AND user_id = ?",
    goalId,
    userId
  );

  if (!goal) {
    throw new Error("Meta nao encontrada.");
  }

  const contribution = get<GoalContributionRow>(
    "SELECT id, goal_id, amount_cents, contributed_date, bank_account_label, notes FROM goal_contributions WHERE id = ? AND goal_id = ? AND user_id = ?",
    contributionId,
    goalId,
    userId
  );

  if (!contribution) {
    throw new Error("Economia nao encontrada.");
  }

  const updates: string[] = [];
  const values: any[] = [];

  if ("amount" in input && input.amount !== undefined) {
    updates.push("amount_cents = ?");
    values.push(Math.max(amountToCents(input.amount), 0));
  }

  if ("contributedDate" in input && input.contributedDate) {
    updates.push("contributed_date = ?");
    values.push(String(input.contributedDate));
  }

  if ("bankAccountLabel" in input) {
    updates.push("bank_account_label = ?");
    values.push(normalizeText(input.bankAccountLabel));
  }

  if ("notes" in input) {
    updates.push("notes = ?");
    values.push(normalizeText(input.notes));
  }

  if (updates.length === 0) {
    return listModuleData(userId).goals;
  }

  transaction(() => {
    values.push(contributionId, goalId, userId);
    run(`UPDATE goal_contributions SET ${updates.join(", ")} WHERE id = ? AND goal_id = ? AND user_id = ?`, ...values);
    run("UPDATE goals SET updated_at = ? WHERE id = ? AND user_id = ?", nowIso(), goalId, userId);
  });

  return listModuleData(userId).goals;
}
