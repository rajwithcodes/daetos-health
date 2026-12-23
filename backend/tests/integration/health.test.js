require("../config/test-env");

const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");

const {
    verifyTestPrisma,
} = require("../config/verify-test-prisma");

const prisma = require("../../src/config/database");
const app = require("../../src/app");

before(async () => {
    await verifyTestPrisma();
});

after(async () => {
    await prisma.$disconnect();
});

test("GET /health should return 200 OK", async () => {
    const response = await request(app)
        .get("/health")
        .expect(200);

    assert.equal(response.body.success, true);

    assert.equal(
        response.body.message,
        "Daetos Health API is running"
    );

    assert.equal(response.body.environment, "test");
});
