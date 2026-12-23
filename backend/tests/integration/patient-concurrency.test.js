require("../config/test-env");

const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const { Client } = require("pg");

const { verifyTestPrisma } = require("../config/verify-test-prisma");
const prisma = require("../../src/config/database");
const app = require("../../src/app");
const { databaseUrl } = require("../config/test-env");

const tenantSlug = "daetos-test-hospital";
const testEmail = "test-admin@daetos.test";

let hospitalId;
let patientId;
let agent;
let accessToken;
let lockClient;

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

before(async () => {
    await verifyTestPrisma();

    const hospital = await prisma.hospital.findFirst({
        where: {
            code: "TEST001",
            tenant: { slug: tenantSlug },
            isActive: true,
        },
        select: { id: true },
    });

    assert.ok(hospital, "Test hospital fixture is missing");
    hospitalId = hospital.id;

    assert.ok(
        process.env.TEST_USER_PASSWORD,
        "TEST_USER_PASSWORD is missing from .env.test"
    );
});

after(async () => {
    if (lockClient) {
        try {
            await lockClient.query("ROLLBACK");
        } catch {
            // The transaction may already have been committed.
        }

        await lockClient.end().catch(() => { });
    }

    if (patientId) {
        await prisma.$transaction([
            prisma.auditLog.deleteMany({
                where: {
                    entityId: patientId,
                    entityType: "PATIENT",
                },
            }),
            prisma.patient.deleteMany({
                where: { id: patientId },
            }),
        ]);
    }

    await prisma.$disconnect();
});

test("concurrent status changes allow one transition and reject the stale one", async () => {
    agent = request.agent(app);

    const login = await agent
        .post("/api/auth/login")
        .send({
            tenantSlug,
            identifier: testEmail,
            password: process.env.TEST_USER_PASSWORD,
        })
        .expect(200);

    accessToken = login.body.accessToken;
    assert.ok(accessToken);

    const created = await agent
        .post(`/api/hospitals/${hospitalId}/patients`)
        .set("Authorization", `Bearer ${accessToken}`)
        .send({
            firstName: "Concurrency",
            lastName: "Test",
            gender: "UNKNOWN",
        })
        .expect(201);

    patientId = created.body.data.patient.id;

    lockClient = new Client({
        connectionString: databaseUrl,
        connectionTimeoutMillis: 5000,
    });
    await lockClient.connect();

    await lockClient.query("BEGIN");
    await lockClient.query(
        `SELECT id FROM patients WHERE id = $1 FOR UPDATE`,
        [patientId]
    );

    const endpoint =
        `/api/hospitals/${hospitalId}/patients/${patientId}/status`;

    const sendStatusChange = () =>
        agent
            .patch(endpoint)
            .set("Authorization", `Bearer ${accessToken}`)
            .send({ status: "INACTIVE" });

    const requestOne = Promise.resolve(sendStatusChange());
    const requestTwo = Promise.resolve(sendStatusChange());

    // Wait until both update queries are blocked behind our row lock.
    // Let both requests reach the locked patient row, then promptly release it.
    await delay(250);
    await lockClient.query("COMMIT");

    const responses = await Promise.all([requestOne, requestTwo]);
    const statuses = responses.map((response) => response.status).sort();

    assert.deepEqual(statuses, [200, 409]);

    const patient = await prisma.patient.findUnique({
        where: { id: patientId },
        select: { status: true },
    });

    assert.equal(patient.status, "INACTIVE");

    const statusAuditCount = await prisma.auditLog.count({
        where: {
            entityId: patientId,
            entityType: "PATIENT",
            action: "PATIENT_STATUS_CHANGED",
        },
    });

    assert.equal(statusAuditCount, 1);
});