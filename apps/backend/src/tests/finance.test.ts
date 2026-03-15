import request from "supertest";

import { createApp } from "../app";

describe("planner backend", () => {
  it("returns health status", async () => {
    const app = createApp();
    const response = await request(app).get("/health");

    expect(response.status).toBe(200);
    expect(response.body.status).toBe("ok");
  });

  it("preserves other income fields when patching a single field", async () => {
    const app = createApp();
    const agent = request.agent(app);
    const email = `income-patch-${Date.now()}@example.com`;
    const password = "planner1234";

    const registerResponse = await agent.post("/api/auth/register").send({
      name: "Teste Renda",
      email,
      password
    });

    expect(registerResponse.status).toBe(201);

    const incomeCategory = registerResponse.body.bootstrap.categories.find((category: any) => category.type === "income");
    expect(incomeCategory).toBeDefined();

    const createResponse = await agent.post("/api/incomes").send({
      categoryId: incomeCategory.id,
      origin: "Renda Original",
      bankAccountLabel: "Conta Salario",
      notes: "Observacao original",
      amount: 199.9,
      expectedDate: "2026-03-14"
    });

    expect(createResponse.status).toBe(201);

    const createdIncome = createResponse.body.find((income: any) => income.origin === "Renda Original");
    expect(createdIncome).toBeDefined();
    expect(createdIncome.amountCents).toBe(19990);
    expect(createdIncome.notes).toBe("Observacao original");
    expect(createdIncome.bankAccountLabel).toBe("Conta Salario");

    const patchResponse = await agent.patch(`/api/incomes/${createdIncome.id}`).send({ origin: "Renda Atualizada" });
    expect(patchResponse.status).toBe(200);

    const patchedIncome = patchResponse.body.find((income: any) => income.id === createdIncome.id);
    expect(patchedIncome).toBeDefined();
    expect(patchedIncome.origin).toBe("Renda Atualizada");
    expect(patchedIncome.amountCents).toBe(19990);
    expect(patchedIncome.notes).toBe("Observacao original");
    expect(patchedIncome.bankAccountLabel).toBe("Conta Salario");
  });

  it("keeps bank account when updating income person", async () => {
    const app = createApp();
    const agent = request.agent(app);
    const email = `income-person-${Date.now()}@example.com`;
    const password = "planner1234";

    const registerResponse = await agent.post("/api/auth/register").send({
      name: "Teste Pessoa",
      email,
      password
    });

    expect(registerResponse.status).toBe(201);

    const incomeCategory = registerResponse.body.bootstrap.categories.find((category: any) => category.type === "income");
    const firstPersonId = registerResponse.body.bootstrap.people[0]?.id;
    expect(incomeCategory).toBeDefined();
    expect(firstPersonId).toBeDefined();

    const secondPersonResponse = await agent.post("/api/people").send({ name: "Pessoa Secundaria" });
    expect(secondPersonResponse.status).toBe(201);
    const secondPersonId = secondPersonResponse.body[0]?.id;
    expect(secondPersonId).toBeDefined();

    const createResponse = await agent.post("/api/incomes").send({
      categoryId: incomeCategory.id,
      origin: "Freela",
      bankAccountLabel: "Conta XP",
      amount: 1000,
      expectedDate: "2026-03-14",
      personId: firstPersonId
    });

    expect(createResponse.status).toBe(201);

    const createdIncome = createResponse.body.find((income: any) => income.origin === "Freela");
    expect(createdIncome).toBeDefined();
    expect(createdIncome.bankAccountLabel).toBe("Conta XP");

    const patchPersonResponse = await agent.patch(`/api/incomes/${createdIncome.id}`).send({ personId: secondPersonId });
    expect(patchPersonResponse.status).toBe(200);

    const patchedIncome = patchPersonResponse.body.find((income: any) => income.id === createdIncome.id);
    expect(patchedIncome).toBeDefined();
    expect(patchedIncome.personId).toBe(secondPersonId);
    expect(patchedIncome.bankAccountLabel).toBe("Conta XP");
    expect(patchedIncome.origin).toBe("Freela");
  });
});
