import { DatabaseSync } from "node:sqlite";

import { config } from "./config";

const schema = `
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    name TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS user_preferences (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    currency TEXT NOT NULL DEFAULT 'BRL',
    locale TEXT NOT NULL DEFAULT 'pt-BR',
    household_name TEXT,
    onboarding_completed INTEGER NOT NULL DEFAULT 0,
    week_starts_on INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS password_reset_tokens (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at TEXT NOT NULL,
    used_at TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS people (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    relationship TEXT,
    color TEXT,
    avatar_data_url TEXT,
    is_default INTEGER NOT NULL DEFAULT 0,
    archived_at TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS categories (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK(type IN ('income', 'expense')),
    name TEXT NOT NULL,
    color TEXT NOT NULL,
    icon TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS budgets (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
    period_month TEXT NOT NULL,
    amount_cents INTEGER NOT NULL,
    alert_threshold INTEGER NOT NULL DEFAULT 80,
    created_at TEXT NOT NULL,
    UNIQUE (user_id, category_id, period_month)
  );

  CREATE TABLE IF NOT EXISTS incomes (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category_id TEXT REFERENCES categories(id) ON DELETE SET NULL,
    person_id TEXT REFERENCES people(id) ON DELETE SET NULL,
    origin TEXT,
    bank_account_label TEXT,
    notes TEXT,
    amount_cents INTEGER NOT NULL,
    expected_date TEXT NOT NULL,
    received_date TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS fixed_expense_rules (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
    person_id TEXT REFERENCES people(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    amount_cents INTEGER NOT NULL,
    recurrence TEXT NOT NULL CHECK(recurrence IN ('weekly', 'biweekly', 'monthly', 'annual')),
    start_date TEXT NOT NULL,
    end_date TEXT,
    is_paused INTEGER NOT NULL DEFAULT 0,
    payment_method TEXT NOT NULL,
    notes TEXT,
    closed_at TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS fixed_expense_occurrences (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    rule_id TEXT NOT NULL REFERENCES fixed_expense_rules(id) ON DELETE CASCADE,
    category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
    person_id TEXT REFERENCES people(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    amount_cents INTEGER NOT NULL,
    due_date TEXT NOT NULL,
    paid_date TEXT,
    payment_method TEXT NOT NULL,
    notes TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    UNIQUE (rule_id, due_date)
  );

  CREATE TABLE IF NOT EXISTS variable_expenses (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
    person_id TEXT REFERENCES people(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    amount_cents INTEGER NOT NULL,
    spent_date TEXT NOT NULL,
    payment_method TEXT NOT NULL,
    notes TEXT,
    tags_json TEXT,
    credit_card_id TEXT REFERENCES credit_cards(id) ON DELETE SET NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS installment_plans (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
    person_id TEXT REFERENCES people(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    total_amount_cents INTEGER NOT NULL,
    installment_count INTEGER NOT NULL,
    first_due_date TEXT NOT NULL,
    notes TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS installment_occurrences (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    plan_id TEXT NOT NULL REFERENCES installment_plans(id) ON DELETE CASCADE,
    sequence_number INTEGER NOT NULL,
    amount_cents INTEGER NOT NULL,
    due_date TEXT NOT NULL,
    paid_date TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    UNIQUE (plan_id, sequence_number)
  );

  CREATE TABLE IF NOT EXISTS credit_cards (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    issuer TEXT,
    brand TEXT,
    limit_cents INTEGER NOT NULL,
    closing_day INTEGER NOT NULL,
    due_day INTEGER NOT NULL,
    last_four TEXT,
    color TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS bank_accounts (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    bank_code TEXT,
    bank_name TEXT NOT NULL,
    agency TEXT,
    account_number TEXT,
    initial_balance_cents INTEGER NOT NULL DEFAULT 0,
    initial_balance_date TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS credit_card_purchases (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    card_id TEXT NOT NULL REFERENCES credit_cards(id) ON DELETE CASCADE,
    category_id TEXT REFERENCES categories(id) ON DELETE SET NULL,
    person_id TEXT REFERENCES people(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    merchant TEXT,
    total_amount_cents INTEGER NOT NULL,
    installment_count INTEGER NOT NULL,
    purchase_date TEXT NOT NULL,
    notes TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS credit_card_installments (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    purchase_id TEXT NOT NULL REFERENCES credit_card_purchases(id) ON DELETE CASCADE,
    card_id TEXT NOT NULL REFERENCES credit_cards(id) ON DELETE CASCADE,
    sequence_number INTEGER NOT NULL,
    amount_cents INTEGER NOT NULL,
    statement_month TEXT NOT NULL,
    due_date TEXT NOT NULL,
    paid_at TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    UNIQUE (purchase_id, sequence_number)
  );

  CREATE TABLE IF NOT EXISTS debts (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    person_id TEXT REFERENCES people(id) ON DELETE SET NULL,
    creditor TEXT NOT NULL,
    original_amount_cents INTEGER NOT NULL,
    current_balance_cents INTEGER NOT NULL,
    interest_rate REAL,
    due_date TEXT NOT NULL,
    priority TEXT NOT NULL CHECK(priority IN ('low', 'medium', 'high', 'critical')),
    status TEXT NOT NULL CHECK(status IN ('active', 'negotiated', 'settled')),
    notes TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS debt_payments (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    debt_id TEXT NOT NULL REFERENCES debts(id) ON DELETE CASCADE,
    amount_cents INTEGER NOT NULL,
    paid_date TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'paid' CHECK(status IN ('pending', 'overdue', 'paid')),
    notes TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS goals (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    target_amount_cents INTEGER NOT NULL,
    due_date TEXT NOT NULL,
    notes TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS goal_contributions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    goal_id TEXT NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
    amount_cents INTEGER NOT NULL,
    contributed_date TEXT NOT NULL,
    bank_account_label TEXT,
    notes TEXT,
    created_at TEXT NOT NULL
  );
`;

export const db = new DatabaseSync(config.dbPath);

db.exec(schema);
function isDuplicateColumnError(error: unknown) {
  return /duplicate column name/i.test(String(error instanceof Error ? error.message : error));
}

try {
  db.exec("ALTER TABLE incomes ADD COLUMN bank_account_label TEXT");
} catch (error) {
  if (!isDuplicateColumnError(error)) {
    throw error;
  }
}

try {
  db.exec("ALTER TABLE credit_cards ADD COLUMN last_four TEXT");
} catch (error) {
  if (!isDuplicateColumnError(error)) {
    throw error;
  }
}

try {
  db.exec("ALTER TABLE people ADD COLUMN avatar_data_url TEXT");
} catch (error) {
  if (!isDuplicateColumnError(error)) {
    throw error;
  }
}

try {
  db.exec("ALTER TABLE debt_payments ADD COLUMN status TEXT NOT NULL DEFAULT 'paid' CHECK(status IN ('pending', 'overdue', 'paid'))");
} catch (error) {
  if (!isDuplicateColumnError(error)) {
    throw error;
  }
}

try {
  db.exec("ALTER TABLE goal_contributions ADD COLUMN bank_account_label TEXT");
} catch (error) {
  if (!isDuplicateColumnError(error)) {
    throw error;
  }
}

export function run(sql: string, ...params: any[]) {
  return db.prepare(sql).run(...params);
}

export function get<T>(sql: string, ...params: any[]) {
  return db.prepare(sql).get(...params) as T | undefined;
}

export function all<T>(sql: string, ...params: any[]) {
  return db.prepare(sql).all(...params) as T[];
}

export function transaction<T>(callback: () => T) {
  run("BEGIN");

  try {
    const result = callback();
    run("COMMIT");
    return result;
  } catch (error) {
    run("ROLLBACK");
    throw error;
  }
}
