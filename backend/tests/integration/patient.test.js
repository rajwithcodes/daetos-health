require("../config/test-env");

const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");

const { verifyTestPrisma } = require("../config/verify-test-prisma");
const prisma = require("../../src/config/database");
const app = require("../../src/app");

const tenantSlug = "daetos-test-hospital";
const testEmail = "test-admin@daetos.test";

let hospitalId;
let patientId;
let agent;
let accessToken;

before(async () => {
    await verifyTestPrisma();

    const hospital = await prisma.hospital.findFirst({
        where: {
            code: "TEST001",
            tenant: {
                slug: tenantSlug,
            },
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
    if (patientId) {
        await prisma.$transaction([
            prisma.auditLog.deleteMany({
                where: {
                    entityId: patientId,
                    entityType: "PATIENT",
                },
            }),
            prisma.patient.deleteMany({
                where: {
                    id: patientId,
                },
            }),
        ]);
    }

    await prisma.$disconnect();
});

test("patient lifecycle APIs work and write audit logs", async () => {
    agent = request.agent(app);

    const loginResponse = await agent
        .post("/api/auth/login")
        .send({
            tenantSlug,
            identifier: testEmail,
            password: process.env.TEST_USER_PASSWORD,
        })
        .expect(200);

    accessToken = loginResponse.body.accessToken;
    assert.ok(accessToken);

    const patientResponse = await agent
        .post(`/api/hospitals/${hospitalId}/patients`)
        .set("Authorization", `Bearer ${accessToken}`)
        .send({
            firstName: "Integration",
            lastName: "Test",
            gender: "UNKNOWN",
            city: "Bihar Sharif",
            state: "Bihar",
        })
        .expect(201);

    const patient = patientResponse.body.data.patient;
    patientId = patient.id;

    assert.match(patient.uhid, /^[A-Z]+-\d{6}$/);

    const listResponse = await agent
        .get(`/api/hospitals/${hospitalId}/patients`)
        .query({ q: patient.uhid, page: 1, limit: 10 })
        .set("Authorization", `Bearer ${accessToken}`)
        .expect(200);

    assert.equal(listResponse.body.data.patients.length, 1);
    assert.equal(listResponse.body.data.patients[0].id, patientId);
    assert.equal(listResponse.body.data.pagination.totalRecords, 1);

    const detailsResponse = await agent
        .get(`/api/hospitals/${hospitalId}/patients/${patientId}`)
        .set("Authorization", `Bearer ${accessToken}`)
        .expect(200);

    assert.equal(detailsResponse.body.data.patient.uhid, patient.uhid);

    const updateResponse = await agent
        .patch(`/api/hospitals/${hospitalId}/patients/${patientId}`)
        .set("Authorization", `Bearer ${accessToken}`)
        .send({ city: "Patna" })
        .expect(200);

    assert.equal(updateResponse.body.data.patient.city, "Patna");

    const deactivateResponse = await agent
        .patch(`/api/hospitals/${hospitalId}/patients/${patientId}/status`)
        .set("Authorization", `Bearer ${accessToken}`)
        .send({ status: "INACTIVE" })
        .expect(200);

    assert.equal(deactivateResponse.body.data.patient.status, "INACTIVE");

    const reactivateResponse = await agent
        .patch(`/api/hospitals/${hospitalId}/patients/${patientId}/status`)
        .set("Authorization", `Bearer ${accessToken}`)
        .send({ status: "ACTIVE" })
        .expect(200);

    assert.equal(reactivateResponse.body.data.patient.status, "ACTIVE");

    const auditLogs = await prisma.auditLog.findMany({
        where: {
            entityId: patientId,
            entityType: "PATIENT",
        },
        orderBy: { createdAt: "asc" },
    });

    assert.deepEqual(
        auditLogs.map((entry) => entry.action),
        [
            "PATIENT_CREATED",
            "PATIENT_UPDATED",
            "PATIENT_STATUS_CHANGED",
            "PATIENT_STATUS_CHANGED",
        ]
    );
});