require("../config/test-env");

const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const { randomUUID } = require("node:crypto");

const { verifyTestPrisma } = require("../config/verify-test-prisma");

const prisma = require("../../src/config/database");
const app = require("../../src/app");
const { hashPassword } = require("../../src/utils/password");

const tenantSlug = "daetos-test-hospital";
const testEmail = "test-admin@daetos.test";

let testUserId;
let validPassword;
let invalidPassword;

// Verify database and test fixtures.
before(async () => {
    await verifyTestPrisma();

    validPassword = process.env.TEST_USER_PASSWORD;

    assert.ok(
        validPassword,
        "TEST_USER_PASSWORD is missing"
    );

    invalidPassword = randomUUID();

    assert.notEqual(invalidPassword, validPassword);

    const user = await prisma.user.findFirst({
        where: {
            email: testEmail,
            status: "ACTIVE",
            tenant: {
                slug: tenantSlug,
                status: "ACTIVE",
            },
        },
        select: {
            id: true,
        },
    });

    assert.ok(user, "Active test user fixture is missing");

    testUserId = user.id;
});

after(async () => {
    await prisma.$disconnect();
});

// Helper: Verify rejected authentication responses.
const assertRejectedLogin = (
    response,
    expectedMessage
) => {
    assert.equal(response.body.success, false);

    assert.equal(
        response.body.message,
        expectedMessage
    );

    assert.equal(
        response.body.accessToken,
        undefined,
        "Rejected login must not return an access token"
    );

    assert.equal(
        response.body.sessionId,
        undefined,
        "Rejected login must not return a session ID"
    );

    assert.equal(
        response.body.user,
        undefined,
        "Rejected login must not return user details"
    );

    assert.equal(
        response.headers["set-cookie"],
        undefined,
        "Rejected login must not issue a refresh cookie"
    );
};

// 1. Empty login request
test("login rejects empty request body", async () => {
    const response = await request(app)
        .post("/api/auth/login")
        .send({})
        .expect(400);

    assertRejectedLogin(
        response,
        "Invalid login input"
    );

    assert.ok(response.body.errors.tenantSlug);
    assert.ok(response.body.errors.identifier);
    assert.ok(response.body.errors.password);
});

// 2. Missing tenant slug
test("login rejects missing tenant slug", async () => {
    const response = await request(app)
        .post("/api/auth/login")
        .send({
            identifier: testEmail,
            password: validPassword,
        })
        .expect(400);

    assertRejectedLogin(
        response,
        "Invalid login input"
    );

    assert.ok(response.body.errors.tenantSlug);
});

// 3. Missing identifier
test("login rejects missing identifier", async () => {
    const response = await request(app)
        .post("/api/auth/login")
        .send({
            tenantSlug,
            password: validPassword,
        })
        .expect(400);

    assertRejectedLogin(
        response,
        "Invalid login input"
    );

    assert.ok(response.body.errors.identifier);
});

// 4. Missing password
test("login rejects missing password", async () => {
    const response = await request(app)
        .post("/api/auth/login")
        .send({
            tenantSlug,
            identifier: testEmail,
        })
        .expect(400);

    assertRejectedLogin(
        response,
        "Invalid login input"
    );

    assert.ok(response.body.errors.password);
});

// 5. Incorrect input types
test("login rejects invalid field types", async () => {
    const response = await request(app)
        .post("/api/auth/login")
        .send({
            tenantSlug: 123,
            identifier: [],
            password: {},
        })
        .expect(400);

    assertRejectedLogin(
        response,
        "Invalid login input"
    );

    assert.ok(response.body.errors.tenantSlug);
    assert.ok(response.body.errors.identifier);
    assert.ok(response.body.errors.password);
});

// 6. Incorrect password
test("login rejects incorrect password without creating session", async () => {
    const sessionsBefore = await prisma.session.count({
        where: {
            userId: testUserId,
        },
    });

    const response = await request(app)
        .post("/api/auth/login")
        .send({
            tenantSlug,
            identifier: testEmail,
            password: invalidPassword,
        })
        .expect(401);

    assertRejectedLogin(
        response,
        "Invalid credentials"
    );

    const sessionsAfter = await prisma.session.count({
        where: {
            userId: testUserId,
        },
    });

    assert.equal(
        sessionsAfter,
        sessionsBefore,
        "Failed login must not create a session"
    );
});

// 7. Non-existent user
test("login rejects non-existent user", async () => {
    const response = await request(app)
        .post("/api/auth/login")
        .send({
            tenantSlug,
            identifier: `${randomUUID()}@daetos.test`,
            password: invalidPassword,
        })
        .expect(401);

    assertRejectedLogin(
        response,
        "Invalid credentials"
    );
});

// 8. Non-existent tenant
test("login rejects non-existent tenant", async () => {
    const response = await request(app)
        .post("/api/auth/login")
        .send({
            tenantSlug: `unknown-${randomUUID()}`,
            identifier: testEmail,
            password: validPassword,
        })
        .expect(401);

    assertRejectedLogin(
        response,
        "Invalid credentials"
    );
});

// 9. Credential response consistency
test("invalid credentials responses do not reveal account existence", async () => {
    const wrongPasswordResponse = await request(app)
        .post("/api/auth/login")
        .send({
            tenantSlug,
            identifier: testEmail,
            password: invalidPassword,
        })
        .expect(401);

    const unknownUserResponse = await request(app)
        .post("/api/auth/login")
        .send({
            tenantSlug,
            identifier: `${randomUUID()}@daetos.test`,
            password: invalidPassword,
        })
        .expect(401);

    assert.deepEqual(
        wrongPasswordResponse.body,
        unknownUserResponse.body,
        "Authentication errors must not reveal account existence"
    );

    assertRejectedLogin(
        wrongPasswordResponse,
        "Invalid credentials"
    );

    assertRejectedLogin(
        unknownUserResponse,
        "Invalid credentials"
    );
});
// Account and tenant status rejection scenarios.
const accountStatusScenarios = [
    {
        userStatus: "INACTIVE",
        tenantStatus: "ACTIVE",
    },
    {
        userStatus: "SUSPENDED",
        tenantStatus: "ACTIVE",
    },
    {
        userStatus: "ACTIVE",
        tenantStatus: "INACTIVE",
    },
    {
        userStatus: "ACTIVE",
        tenantStatus: "SUSPENDED",
    },
];

for (const scenario of accountStatusScenarios) {
    test(
        `login rejects user ${scenario.userStatus} with tenant ${scenario.tenantStatus}`,
        async () => {
            const fixtureId = randomUUID();

            const fixtureTenantSlug =
                `auth-status-${fixtureId}`;

            const fixtureEmail =
                `auth-status-${fixtureId}@daetos.test`;

            const fixturePassword = randomUUID();

            const passwordHash = await hashPassword(
                fixturePassword
            );

            // Create isolated synthetic fixtures.
            const fixture = await prisma.$transaction(
                async (tx) => {
                    const tenant = await tx.tenant.create({
                        data: {
                            name: "Authentication Status Test",
                            slug: fixtureTenantSlug,
                            status: scenario.tenantStatus,
                        },
                    });

                    const user = await tx.user.create({
                        data: {
                            tenantId: tenant.id,
                            name: "Authentication Test User",
                            email: fixtureEmail,
                            passwordHash,
                            status: scenario.userStatus,
                        },
                    });

                    return {
                        tenantId: tenant.id,
                        userId: user.id,
                    };
                }
            );

            try {
                const sessionsBefore =
                    await prisma.session.count({
                        where: {
                            userId: fixture.userId,
                        },
                    });

                assert.equal(sessionsBefore, 0);

                // Attempt login using the correct password.
                const response = await request(app)
                    .post("/api/auth/login")
                    .send({
                        tenantSlug: fixtureTenantSlug,
                        identifier: fixtureEmail,
                        password: fixturePassword,
                    })
                    .expect(401);

                assertRejectedLogin(
                    response,
                    "Invalid credentials"
                );

                const sessionsAfter =
                    await prisma.session.count({
                        where: {
                            userId: fixture.userId,
                        },
                    });

                assert.equal(
                    sessionsAfter,
                    sessionsBefore,
                    "Blocked accounts must not create sessions"
                );

                console.log(
                    `[AUTH STATUS TEST] User: ${scenario.userStatus}, ` +
                    `Tenant: ${scenario.tenantStatus}, Login rejected`
                );
            } finally {
                // Remove only fixtures created by this test.
                await prisma.$transaction(async (tx) => {
                    await tx.session.deleteMany({
                        where: {
                            userId: fixture.userId,
                        },
                    });

                    await tx.user.delete({
                        where: {
                            id: fixture.userId,
                        },
                    });

                    await tx.tenant.delete({
                        where: {
                            id: fixture.tenantId,
                        },
                    });
                });
            }
        }
    );
}