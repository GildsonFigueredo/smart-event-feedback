"use strict";

const request = require("supertest");
const app     = require("../src/app");

/* mock Sequelize para não precisar de DB nos testes */
jest.mock("../src/config/database", () => ({
  sequelize: {
    authenticate: jest.fn().mockResolvedValue(),
    sync:         jest.fn().mockResolvedValue(),
    query:        jest.fn().mockResolvedValue([
      { lecture: "IA Generativa", average_score: "4.80", total_votes: 10 }
    ])
  }
}));

jest.mock("../src/models/Rating", () => ({
  create:          jest.fn().mockResolvedValue({ id: 1, participant: "Teste", lecture: "IA Generativa", score: 5 }),
  findAndCountAll: jest.fn().mockResolvedValue({ count: 1, rows: [] })
}));

jest.mock("../src/models/Lecture", () => ({
  findAll: jest.fn().mockResolvedValue([
    { id: 1, name: "IA Generativa", speaker: "Ana Lima" }
  ]),
  findOrCreate: jest.fn(),
  create: jest.fn()
}));

describe("Health Check", () => {
  it("GET /health → 200", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
  });
});

describe("Lectures", () => {
  it("GET /lectures → lista", async () => {
    const res = await request(app).get("/lectures");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
});

describe("Rating", () => {
  it("POST /rating com payload válido → 201", async () => {
    const res = await request(app).post("/rating").send({
      participant: "Usuário Teste",
      lecture:     "IA Generativa",
      score:       5,
      comment:     "Excelente!"
    });
    expect(res.status).toBe(201);
  });

  it("POST /rating sem nota → 422", async () => {
    const res = await request(app).post("/rating").send({
      participant: "Teste",
      lecture:     "IA Generativa"
    });
    expect(res.status).toBe(422);
  });

  it("GET /ranking → array", async () => {
    const res = await request(app).get("/ranking");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
});
