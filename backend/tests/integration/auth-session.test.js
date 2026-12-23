
require("../config/test-env");

const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const crypto = require("node:crypto");

const {
    verifyTestPrisma,
} = require("../config/verify-test-prisma");

const {
    verifyAccessToken,
} = require("../../src/utils/token");

const prisma = require("../../src/config/database");
const app = require("../../src/app");

// Authentication endpoints
const AUTH_LOGIN_ENDPOINT = "/api/auth/login";
const AUTH_REFRESH_ENDPOINT = "/api/auth/refresh";
const AUTH_LOGOUT_ENDPOINT = "/api/auth/logout";
const AUTH_ME_ENDPOINT = "/api/auth/me";

// Test fixture credentials
const TEST_TENANT_SLUG = "daetos-test-hospital";
const TEST_USER_EMAIL = "test-admin@daetos.test";

// Session policy
const SESSION_DURATION_MS =
    7 * 24 * 60 * 60 * 1000;

// Test state
let testUser;
let databaseVerified = false;

const createdSessionIds = new Set();

// Verify test environment before executing tests.
before(async () => {
    await verifyTestPrisma();

    databaseVerified = true;

    assert.equal(process.env.NODE_ENV, "test");

    assert.ok(
        process.env.TEST_USER_PASSWORD,
        "Test user password is required"
    );

    testUser = await prisma.user.findFirst({
        where: {
            email: TEST_USER_EMAIL,
            status: "ACTIVE",
            tenant: {
                slug: TEST_TENANT_SLUG,
                status: "ACTIVE",
            },
        },
        select: {
            id: true,
            tenantId: true,
        },
    });

    assert.ok(
        testUser,
        "Active test user fixture must exist"
    );

    console.log("[SESSION FIXTURE] Test user verified");
});

// Remove only sessions created by this test suite.

after(async () => {
    try {
        if (
            databaseVerified &&
            testUser &&
            createdSessionIds.size > 0
        ) {
            const sessionIds = [...createdSessionIds];

            const result = await prisma.$transaction(
                async (tx) => {
                    // Delete only audit logs belonging
                    // to sessions created by this test suite.
                    const deletedAuditLogs =
                        await tx.auditLog.deleteMany({
                            where: {
                                userId: testUser.id,
                                entityType: "SESSION",
                                entityId: {
                                    in: sessionIds,
                                },
                                action: "REFRESH_TOKEN_REPLAY_DETECTED",
                            },
                        });

                    // Token history is automatically deleted
                    // through the ON DELETE CASCADE constraint.
                    const deletedSessions =
                        await tx.session.deleteMany({
                            where: {
                                id: {
                                    in: sessionIds,
                                },
                                userId: testUser.id,
                            },
                        });

                    return {
                        auditLogs: deletedAuditLogs.count,
                        sessions: deletedSessions.count,
                    };
                }
            );

            console.log(
                `[SESSION FIXTURE] ${result.auditLogs} test audit logs cleaned up`
            );

            console.log(
                `[SESSION FIXTURE] ${result.sessions} test sessions cleaned up`
            );
        }
    } finally {
        await prisma.$disconnect();
    }
});


// Reusable authenticated login helper.
const loginTestUser = async (metadata = {}) => {
    const response = await request(app)
        .post(AUTH_LOGIN_ENDPOINT)
        .send({
            deviceName: metadata.deviceName,
            deviceType: metadata.deviceType,
            tenantSlug: TEST_TENANT_SLUG,
            identifier: TEST_USER_EMAIL,
            password: process.env.TEST_USER_PASSWORD,
        });

    // Register session for cleanup before assertions.
    if (typeof response.body?.sessionId === "string") {
        createdSessionIds.add(response.body.sessionId);
    }

    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);

    assert.ok(
        response.body.sessionId,
        "Login must return a session ID"
    );

    assert.ok(
        response.body.accessToken,
        "Login must return an access token"
    );

    return response;
};

// Test 1: Successful login creates exactly one session.
test(
    "Session: successful login creates exactly one database session",
    async () => {
        const beforeCount = await prisma.session.count({
            where: {
                userId: testUser.id,
            },
        });

        const response = await loginTestUser();

        const afterCount = await prisma.session.count({
            where: {
                userId: testUser.id,
            },
        });

        assert.equal(
            afterCount,
            beforeCount + 1,
            "Successful login must create exactly one session"
        );

        const session = await prisma.session.findUnique({
            where: {
                id: response.body.sessionId,
            },
        });

        assert.ok(
            session,
            "Returned session ID must exist in the database"
        );
    }
);

// Test 2: Session belongs to the authenticated user.
test(
    "Session: belongs to the authenticated user",
    async () => {
        const response = await loginTestUser();

        const session = await prisma.session.findUnique({
            where: {
                id: response.body.sessionId,
            },
        });

        assert.ok(session);

        assert.equal(
            session.userId,
            testUser.id,
            "Session must belong to the authenticated user"
        );

        assert.equal(
            response.body.user.id,
            testUser.id
        );

        assert.equal(
            response.body.user.tenantId,
            testUser.tenantId
        );
    }
);

// Test 3: Newly created session is ACTIVE.
test(
    "Session: newly created session has ACTIVE status",
    async () => {
        const response = await loginTestUser();

        const session = await prisma.session.findUnique({
            where: {
                id: response.body.sessionId,
            },
        });

        assert.ok(session);

        assert.equal(
            session.status,
            "ACTIVE",
            "New session must have ACTIVE status"
        );
    }
);

// Test 4: Newly created session is not revoked.
test(
    "Session: newly created session has null revokedAt",
    async () => {
        const response = await loginTestUser();

        const session = await prisma.session.findUnique({
            where: {
                id: response.body.sessionId,
            },
        });

        assert.ok(session);

        assert.equal(
            session.revokedAt,
            null,
            "New session must not have a revocation timestamp"
        );
    }
);

const extractRefreshToken = (response) => {
    const cookies = response.headers["set-cookie"];

    assert.ok(
        Array.isArray(cookies),
        "Login must return Set-Cookie headers"
    );

    const refreshCookie = cookies.find((cookie) =>
        cookie.startsWith("refreshToken=")
    );

    assert.ok(
        refreshCookie,
        "Refresh token cookie must exist"
    );

    const token = refreshCookie
        .split(";")[0]
        .slice("refreshToken=".length);

    assert.ok(token, "Refresh token must not be empty");

    return decodeURIComponent(token);
};

// Test 5: Session follows the seven-day expiration policy.
test(
    "Session: expiration follows the seven-day policy",
    async () => {
        const beforeLogin = Date.now();

        const response = await loginTestUser();

        const afterLogin = Date.now();

        const session = await prisma.session.findUnique({
            where: {
                id: response.body.sessionId,
            },
        });

        assert.ok(session);

        const expirationTimestamp =
            session.expiresAt.getTime();

        const minimumExpiration =
            beforeLogin + SESSION_DURATION_MS;

        const maximumExpiration =
            afterLogin + SESSION_DURATION_MS;

        assert.ok(
            expirationTimestamp >= minimumExpiration,
            "Session expiration must not be shorter than seven days"
        );

        assert.ok(
            expirationTimestamp <= maximumExpiration,
            "Session expiration must not exceed the seven-day policy"
        );

        assert.ok(
            session.expiresAt > session.createdAt,
            "Expiration must be later than creation time"
        );
    }
);

// Test 6: Refresh token follows the expected format.
test(
    "Session: refresh token contains 128 hexadecimal characters",
    async () => {
        const response = await loginTestUser();

        const refreshToken = extractRefreshToken(response);

        assert.equal(
            refreshToken.length,
            128
        );

        assert.match(
            refreshToken,
            /^[a-f0-9]{128}$/
        );

        assert.equal(
            Buffer.from(refreshToken, "hex").length,
            64
        );
    }
);

// Test 7: Database stores the correct SHA-256 hash.
test(
    "Session: database stores the correct SHA-256 refresh token hash",
    async () => {
        const response = await loginTestUser();

        const refreshToken = extractRefreshToken(response);

        const expectedHash = crypto
            .createHash("sha256")
            .update(refreshToken)
            .digest("hex");

        const session = await prisma.session.findUnique({
            where: {
                id: response.body.sessionId,
            },
        });

        assert.ok(session);

        assert.equal(
            session.refreshTokenHash.length,
            64
        );

        assert.match(
            session.refreshTokenHash,
            /^[a-f0-9]{64}$/
        );

        assert.equal(
            session.refreshTokenHash,
            expectedHash,
            "Stored hash must match the refresh token SHA-256 hash"
        );
    }
);

// Test 8: Raw refresh token is not stored in session record.
test(
    "Session: raw refresh token is not stored in database session",
    async () => {
        const response = await loginTestUser();

        const refreshToken = extractRefreshToken(response);

        const session = await prisma.session.findUnique({
            where: {
                id: response.body.sessionId,
            },
        });

        assert.ok(session);

        assert.notEqual(
            session.refreshTokenHash,
            refreshToken
        );

        const serializedSession = JSON.stringify(session);

        assert.equal(
            serializedSession.includes(refreshToken),
            false,
            "Raw refresh token must not exist in the session record"
        );

        assert.equal(
            Object.hasOwn(session, "refreshToken"),
            false
        );
    }
);

// Test 9: JWT claims match the database session identity.
test(
    "Session: JWT claims match authenticated database session",
    async () => {
        const response = await loginTestUser();

        const claims = verifyAccessToken(
            response.body.accessToken
        );

        const session = await prisma.session.findUnique({
            where: {
                id: response.body.sessionId,
            },
        });

        assert.ok(session);

        assert.equal(
            claims.sub,
            testUser.id
        );

        assert.equal(
            claims.tenantId,
            testUser.tenantId
        );

        assert.equal(
            claims.sessionId,
            session.id
        );

        assert.equal(
            claims.sessionId,
            response.body.sessionId
        );

        assert.equal(
            claims.sub,
            session.userId
        );
    }
);

// Test 10: Multiple logins create independent sessions.
test(
    "Session: multiple logins create independent sessions",
    async () => {
        const beforeCount = await prisma.session.count({
            where: {
                userId: testUser.id,
            },
        });

        const firstLogin = await loginTestUser();
        const secondLogin = await loginTestUser();

        assert.notEqual(
            firstLogin.body.sessionId,
            secondLogin.body.sessionId
        );

        const sessions = await prisma.session.findMany({
            where: {
                id: {
                    in: [
                        firstLogin.body.sessionId,
                        secondLogin.body.sessionId,
                    ],
                },
            },
        });

        assert.equal(sessions.length, 2);

        for (const session of sessions) {
            assert.equal(session.userId, testUser.id);
            assert.equal(session.status, "ACTIVE");
            assert.equal(session.revokedAt, null);
        }

        const afterCount = await prisma.session.count({
            where: {
                userId: testUser.id,
            },
        });

        assert.equal(
            afterCount,
            beforeCount + 2
        );

        // Both sessions must remain independently usable.
        const firstMeResponse = await request(app)
            .get(AUTH_ME_ENDPOINT)
            .set(
                "Authorization",
                `Bearer ${firstLogin.body.accessToken}`
            );

        const secondMeResponse = await request(app)
            .get(AUTH_ME_ENDPOINT)
            .set(
                "Authorization",
                `Bearer ${secondLogin.body.accessToken}`
            );

        assert.equal(firstMeResponse.status, 200);
        assert.equal(secondMeResponse.status, 200);
    }
);

// Test 11: Independent sessions have unique refresh tokens.
test(
    "Session: independent sessions have unique refresh token hashes",
    async () => {
        const firstLogin = await loginTestUser();
        const secondLogin = await loginTestUser();

        const firstToken = extractRefreshToken(firstLogin);
        const secondToken = extractRefreshToken(secondLogin);

        assert.notEqual(
            firstToken,
            secondToken,
            "Independent sessions must have different refresh tokens"
        );

        const firstSession = await prisma.session.findUnique({
            where: {
                id: firstLogin.body.sessionId,
            },
        });

        const secondSession = await prisma.session.findUnique({
            where: {
                id: secondLogin.body.sessionId,
            },
        });

        assert.ok(firstSession);
        assert.ok(secondSession);

        assert.notEqual(
            firstSession.refreshTokenHash,
            secondSession.refreshTokenHash,
            "Independent sessions must have different refresh token hashes"
        );

        assert.equal(
            firstSession.refreshTokenHash,
            crypto
                .createHash("sha256")
                .update(firstToken)
                .digest("hex")
        );

        assert.equal(
            secondSession.refreshTokenHash,
            crypto
                .createHash("sha256")
                .update(secondToken)
                .digest("hex")
        );
    }
);

// Test 12: Session metadata is stored correctly.
test(
    "Session: device and request metadata are stored correctly",
    async () => {
        const deviceName = "Daetos Integration Test Device";
        const deviceType = "DESKTOP";
        const userAgent = "DaetosHealth-IntegrationTest/1.0";

        const response = await request(app)
            .post(AUTH_LOGIN_ENDPOINT)
            .set("User-Agent", userAgent)
            .send({
                tenantSlug: TEST_TENANT_SLUG,
                identifier: TEST_USER_EMAIL,
                password: process.env.TEST_USER_PASSWORD,
                deviceName,
                deviceType,
            });

        if (typeof response.body?.sessionId === "string") {
            createdSessionIds.add(response.body.sessionId);
        }

        assert.equal(response.status, 200);
        assert.equal(response.body.success, true);

        const session = await prisma.session.findUnique({
            where: {
                id: response.body.sessionId,
            },
        });

        assert.ok(session);

        assert.equal(
            session.deviceName,
            deviceName
        );

        assert.equal(
            session.deviceType,
            deviceType
        );

        assert.equal(
            session.userAgent,
            userAgent
        );

        assert.equal(
            typeof session.ipAddress,
            "string"
        );

        assert.ok(
            session.ipAddress.length > 0,
            "Request IP address must be stored"
        );
    }
);

// Test 13: Sensitive authentication fields are excluded.
test(
    "Session: login response excludes sensitive authentication fields",
    async () => {
        const response = await loginTestUser();

        const refreshToken = extractRefreshToken(response);

        const session = await prisma.session.findUnique({
            where: {
                id: response.body.sessionId,
            },
        });

        assert.ok(session);

        const forbiddenFields = new Set([
            "password",
            "passwordHash",
            "refreshToken",
            "refreshTokenHash",
            "jwtSecret",
            "accessSecret",
            "JWT_ACCESS_SECRET",
            "TEST_USER_PASSWORD",
        ]);

        const inspectResponse = (value) => {
            if (value === null || typeof value !== "object") {
                return;
            }

            for (const [key, nestedValue] of Object.entries(value)) {
                assert.equal(
                    forbiddenFields.has(key),
                    false,
                    `Sensitive field exposed: ${key}`
                );

                inspectResponse(nestedValue);
            }
        };

        // Recursively inspect the complete response body.
        inspectResponse(response.body);

        const serializedResponse = JSON.stringify(
            response.body
        );

        assert.equal(
            serializedResponse.includes(refreshToken),
            false,
            "Raw refresh token must not appear in response body"
        );

        assert.equal(
            serializedResponse.includes(
                session.refreshTokenHash
            ),
            false,
            "Refresh token hash must not appear in response body"
        );

        assert.equal(
            serializedResponse.includes(
                process.env.JWT_ACCESS_SECRET
            ),
            false,
            "JWT secret must not appear in response body"
        );

        const databaseUser = await prisma.user.findUnique({
            where: {
                id: testUser.id,
            },
            select: {
                passwordHash: true,
            },
        });

        assert.ok(databaseUser?.passwordHash);

        assert.equal(
            serializedResponse.includes(
                databaseUser.passwordHash
            ),
            false,
            "Password hash must not appear in response body"
        );

        assert.ok(response.body.accessToken);
        assert.ok(response.body.sessionId);
        assert.ok(response.body.user);
    }
);

// Helper: Create an expired session.
const createExpiredSession = async () => {
    const response = await loginTestUser();

    const expiredAt = new Date(
        Date.now() - 60 * 1000
    );

    const session = await prisma.session.update({
        where: {
            id: response.body.sessionId,
        },
        data: {
            expiresAt: expiredAt,
        },
    });

    assert.equal(session.status, "ACTIVE");

    assert.ok(
        session.expiresAt.getTime() < Date.now()
    );

    return {
        response,
        session,
        accessToken: response.body.accessToken,
        refreshToken: extractRefreshToken(response),
    };
};

// Test 14: Expired session cannot access protected routes.
test(
    "Session: expired session cannot access protected routes",
    async () => {
        const { accessToken } =
            await createExpiredSession();

        // Confirm that the JWT itself is still valid.
        const claims = verifyAccessToken(accessToken);

        assert.ok(claims);

        const response = await request(app)
            .get(AUTH_ME_ENDPOINT)
            .set(
                "Authorization",
                `Bearer ${accessToken}`
            );

        assert.equal(response.status, 401);
        assert.equal(response.body.success, false);

        assert.equal(
            response.body.message,
            "Session is invalid or expired"
        );

        assert.equal(response.body.user, undefined);
    }
);

// Test 15: Expired session cannot refresh access token.
test(
    "Session: expired session cannot refresh access token",
    async () => {
        const { refreshToken } =
            await createExpiredSession();

        const response = await request(app)
            .post(AUTH_REFRESH_ENDPOINT)
            .set(
                "Cookie",
                `refreshToken=${refreshToken}`
            );

        assert.equal(response.status, 401);
        assert.equal(response.body.success, false);

        assert.equal(
            response.body.message,
            "Invalid or expired session"
        );

        assert.equal(
            response.body.accessToken,
            undefined
        );

        assert.equal(
            response.body.sessionId,
            undefined
        );

        assert.equal(
            response.body.user,
            undefined
        );
    }
);

// Test 16: Rejected refresh must not rotate token.
test(
    "Session: expired session refresh does not rotate token",
    async () => {
        const { session, refreshToken } =
            await createExpiredSession();

        const response = await request(app)
            .post(AUTH_REFRESH_ENDPOINT)
            .set(
                "Cookie",
                `refreshToken=${refreshToken}`
            );

        assert.equal(response.status, 401);

        const updatedSession =
            await prisma.session.findUnique({
                where: {
                    id: session.id,
                },
            });

        assert.ok(updatedSession);

        assert.equal(
            updatedSession.refreshTokenHash,
            session.refreshTokenHash,
            "Expired session token must not be rotated"
        );
    }
);

// Test 17: Expired session cannot extend its lifetime.
test(
    "Session: expired session cannot extend its lifetime",
    async () => {
        const { session, refreshToken } =
            await createExpiredSession();

        const response = await request(app)
            .post(AUTH_REFRESH_ENDPOINT)
            .set(
                "Cookie",
                `refreshToken=${refreshToken}`
            );

        assert.equal(response.status, 401);

        const updatedSession =
            await prisma.session.findUnique({
                where: {
                    id: session.id,
                },
            });

        assert.ok(updatedSession);

        assert.equal(
            updatedSession.expiresAt.getTime(),
            session.expiresAt.getTime(),
            "Expired session lifetime must not be extended"
        );

        assert.ok(
            updatedSession.expiresAt.getTime() < Date.now()
        );
    }
);

// Test 18: Failed refresh does not create another session.
test(
    "Session: expired session refresh does not create another session",
    async () => {
        const { refreshToken } =
            await createExpiredSession();

        const beforeCount = await prisma.session.count({
            where: {
                userId: testUser.id,
            },
        });

        const response = await request(app)
            .post(AUTH_REFRESH_ENDPOINT)
            .set(
                "Cookie",
                `refreshToken=${refreshToken}`
            );

        assert.equal(response.status, 401);

        const afterCount = await prisma.session.count({
            where: {
                userId: testUser.id,
            },
        });

        assert.equal(
            afterCount,
            beforeCount,
            "Rejected refresh must not create a new session"
        );
    }
);

// Test 19: Expired session does not affect another valid session.
test(
    "Session: expired session does not affect another valid session",
    async () => {
        const expiredSession =
            await createExpiredSession();

        const validLogin = await loginTestUser();

        assert.notEqual(
            expiredSession.session.id,
            validLogin.body.sessionId
        );

        const expiredResponse = await request(app)
            .get(AUTH_ME_ENDPOINT)
            .set(
                "Authorization",
                `Bearer ${expiredSession.accessToken}`
            );

        assert.equal(expiredResponse.status, 401);

        const validResponse = await request(app)
            .get(AUTH_ME_ENDPOINT)
            .set(
                "Authorization",
                `Bearer ${validLogin.body.accessToken}`
            );

        assert.equal(validResponse.status, 200);
        assert.equal(validResponse.body.success, true);

        assert.equal(
            validResponse.body.user.id,
            testUser.id
        );
    }
);

// Helper: Create a revoked session.
const createRevokedSession = async () => {
    const response = await loginTestUser();

    const session = await prisma.session.update({
        where: {
            id: response.body.sessionId,
        },
        data: {
            status: "REVOKED",
            revokedAt: new Date(),
        },
    });

    assert.equal(session.status, "REVOKED");
    assert.ok(session.revokedAt);

    // Session must not be expired.
    assert.ok(
        session.expiresAt.getTime() > Date.now()
    );

    return {
        session,
        accessToken: response.body.accessToken,
        refreshToken: extractRefreshToken(response),
    };
};

// Test 20: Revoked session cannot access protected routes.
test(
    "Session: revoked session cannot access protected routes",
    async () => {
        const { accessToken } =
            await createRevokedSession();

        // JWT must still be cryptographically valid.
        const claims = verifyAccessToken(accessToken);

        assert.ok(claims);

        const response = await request(app)
            .get(AUTH_ME_ENDPOINT)
            .set(
                "Authorization",
                `Bearer ${accessToken}`
            );

        assert.equal(response.status, 401);
        assert.equal(response.body.success, false);

        assert.equal(
            response.body.message,
            "Session is invalid or expired"
        );

        assert.equal(response.body.user, undefined);
    }
);

// Test 21: Revoked session cannot refresh access token.
test(
    "Session: revoked session cannot refresh access token",
    async () => {
        const { refreshToken } =
            await createRevokedSession();

        const response = await request(app)
            .post(AUTH_REFRESH_ENDPOINT)
            .set(
                "Cookie",
                `refreshToken=${refreshToken}`
            );

        assert.equal(response.status, 401);
        assert.equal(response.body.success, false);

        assert.equal(
            response.body.message,
            "Invalid or expired session"
        );

        assert.equal(response.body.accessToken, undefined);
        assert.equal(response.body.sessionId, undefined);
        assert.equal(response.body.user, undefined);
    }
);

// Test 22: Revoked session cannot rotate refresh token.
test(
    "Session: revoked session cannot rotate refresh token",
    async () => {
        const { session, refreshToken } =
            await createRevokedSession();

        const response = await request(app)
            .post(AUTH_REFRESH_ENDPOINT)
            .set(
                "Cookie",
                `refreshToken=${refreshToken}`
            );

        assert.equal(response.status, 401);

        const updatedSession =
            await prisma.session.findUnique({
                where: {
                    id: session.id,
                },
            });

        assert.ok(updatedSession);

        assert.equal(
            updatedSession.refreshTokenHash,
            session.refreshTokenHash,
            "Revoked session token must not rotate"
        );
    }
);

// Test 23: Revoked session cannot extend its lifetime.
test(
    "Session: revoked session cannot extend its lifetime",
    async () => {
        const { session, refreshToken } =
            await createRevokedSession();

        const response = await request(app)
            .post(AUTH_REFRESH_ENDPOINT)
            .set(
                "Cookie",
                `refreshToken=${refreshToken}`
            );

        assert.equal(response.status, 401);

        const updatedSession =
            await prisma.session.findUnique({
                where: {
                    id: session.id,
                },
            });

        assert.ok(updatedSession);

        assert.equal(
            updatedSession.expiresAt.getTime(),
            session.expiresAt.getTime(),
            "Revoked session expiration must remain unchanged"
        );
    }
);

// Test 24: Revoked session cannot reactivate itself.
test(
    "Session: rejected refresh cannot reactivate revoked session",
    async () => {
        const { session, refreshToken } =
            await createRevokedSession();

        const response = await request(app)
            .post(AUTH_REFRESH_ENDPOINT)
            .set(
                "Cookie",
                `refreshToken=${refreshToken}`
            );

        assert.equal(response.status, 401);

        const updatedSession =
            await prisma.session.findUnique({
                where: {
                    id: session.id,
                },
            });

        assert.ok(updatedSession);

        assert.equal(
            updatedSession.status,
            "REVOKED"
        );

        assert.ok(updatedSession.revokedAt);

        assert.equal(
            updatedSession.revokedAt.getTime(),
            session.revokedAt.getTime(),
            "Original revocation timestamp must be preserved"
        );

        assert.equal(
            updatedSession.updatedAt.getTime(),
            session.updatedAt.getTime(),
            "Rejected refresh must not modify the session"
        );
    }
);

// Test 25: Revoked session cannot create another session.
test(
    "Session: revoked session refresh does not create another session",
    async () => {
        const { refreshToken } =
            await createRevokedSession();

        const beforeCount = await prisma.session.count({
            where: {
                userId: testUser.id,
            },
        });

        const response = await request(app)
            .post(AUTH_REFRESH_ENDPOINT)
            .set(
                "Cookie",
                `refreshToken=${refreshToken}`
            );

        assert.equal(response.status, 401);

        const afterCount = await prisma.session.count({
            where: {
                userId: testUser.id,
            },
        });

        assert.equal(
            afterCount,
            beforeCount,
            "Revoked session must not create another session"
        );
    }
);

// Test 26: Revocation does not affect independent sessions.
test(
    "Session: revoked session does not affect another active session",
    async () => {
        const revokedSession =
            await createRevokedSession();

        const activeLogin = await loginTestUser();

        assert.notEqual(
            revokedSession.session.id,
            activeLogin.body.sessionId
        );

        const revokedResponse = await request(app)
            .get(AUTH_ME_ENDPOINT)
            .set(
                "Authorization",
                `Bearer ${revokedSession.accessToken}`
            );

        assert.equal(revokedResponse.status, 401);

        const activeResponse = await request(app)
            .get(AUTH_ME_ENDPOINT)
            .set(
                "Authorization",
                `Bearer ${activeLogin.body.accessToken}`
            );

        assert.equal(activeResponse.status, 200);
        assert.equal(activeResponse.body.success, true);

        assert.equal(
            activeResponse.body.user.id,
            testUser.id
        );

        const activeSession =
            await prisma.session.findUnique({
                where: {
                    id: activeLogin.body.sessionId,
                },
            });

        assert.ok(activeSession);
        assert.equal(activeSession.status, "ACTIVE");
        assert.equal(activeSession.revokedAt, null);
    }
);

// User and tenant status enforcement fixtures.
const {
    hashPassword,
} = require("../../src/utils/password");

const createStatusTestFixture = async () => {
    const uniqueId = crypto.randomUUID();

    const tenantSlug = `session-status-${uniqueId}`;
    const email = `session-status-${uniqueId}@daetos.test`;
    const password = crypto.randomBytes(32).toString("hex");

    const passwordHash = await hashPassword(password);

    const fixture = await prisma.$transaction(async (tx) => {
        const tenant = await tx.tenant.create({
            data: {
                name: "Session Status Test Tenant",
                slug: tenantSlug,
                status: "ACTIVE",
            },
        });

        const user = await tx.user.create({
            data: {
                tenantId: tenant.id,
                name: "Session Status Test User",
                email,
                passwordHash,
                status: "ACTIVE",
            },
        });

        return { tenant, user };
    });

    return {
        ...fixture,
        tenantSlug,
        email,
        password,
    };
};

// Cleanup isolated status test fixtures.
const cleanupStatusTestFixture = async (fixture) => {
    await prisma.$transaction(async (tx) => {
        await tx.session.deleteMany({
            where: {
                userId: fixture.user.id,
            },
        });

        await tx.user.delete({
            where: {
                id: fixture.user.id,
            },
        });

        await tx.tenant.delete({
            where: {
                id: fixture.tenant.id,
            },
        });
    });
};

// Login using an isolated fixture.
const loginStatusTestFixture = async (fixture) => {
    const response = await request(app)
        .post(AUTH_LOGIN_ENDPOINT)
        .send({
            tenantSlug: fixture.tenantSlug,
            identifier: fixture.email,
            password: fixture.password,
        });

    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);
    assert.ok(response.body.accessToken);
    assert.ok(response.body.sessionId);

    return {
        accessToken: response.body.accessToken,
        refreshToken: extractRefreshToken(response),
        sessionId: response.body.sessionId,
    };
};

// Status combinations to test.
const sessionStatusCases = [
    {
        entity: "user",
        status: "INACTIVE",
    },
    {
        entity: "user",
        status: "SUSPENDED",
    },
    {
        entity: "tenant",
        status: "INACTIVE",
    },
    {
        entity: "tenant",
        status: "SUSPENDED",
    },
];

// Update only the isolated test fixture.
const applyFixtureStatus = async (fixture, testCase) => {
    if (testCase.entity === "user") {
        await prisma.user.update({
            where: {
                id: fixture.user.id,
            },
            data: {
                status: testCase.status,
            },
        });

        return;
    }

    await prisma.tenant.update({
        where: {
            id: fixture.tenant.id,
        },
        data: {
            status: testCase.status,
        },
    });
};

// Tests 27–34:
// Four protected-route tests and four refresh tests.
for (const testCase of sessionStatusCases) {
    test(
        `Session: ${testCase.entity} ${testCase.status} cannot access protected routes`,
        async () => {
            const fixture = await createStatusTestFixture();

            try {
                const login = await loginStatusTestFixture(
                    fixture
                );

                // Establish that access works before status change.
                const initialResponse = await request(app)
                    .get(AUTH_ME_ENDPOINT)
                    .set(
                        "Authorization",
                        `Bearer ${login.accessToken}`
                    );

                assert.equal(initialResponse.status, 200);

                await applyFixtureStatus(fixture, testCase);

                // JWT itself must remain valid.
                const claims = verifyAccessToken(
                    login.accessToken
                );

                assert.equal(claims.sub, fixture.user.id);
                assert.equal(
                    claims.tenantId,
                    fixture.tenant.id
                );

                const session = await prisma.session.findUnique({
                    where: {
                        id: login.sessionId,
                    },
                });

                assert.ok(session);
                assert.equal(session.status, "ACTIVE");

                assert.ok(
                    session.expiresAt.getTime() > Date.now()
                );

                const response = await request(app)
                    .get(AUTH_ME_ENDPOINT)
                    .set(
                        "Authorization",
                        `Bearer ${login.accessToken}`
                    );

                assert.equal(response.status, 401);
                assert.equal(response.body.success, false);

                assert.equal(
                    response.body.message,
                    "Session is invalid or expired"
                );

                assert.equal(response.body.user, undefined);
                assert.equal(
                    response.body.accessToken,
                    undefined
                );
            } finally {
                await cleanupStatusTestFixture(fixture);
            }
        }
    );

    test(
        `Session: ${testCase.entity} ${testCase.status} cannot refresh access token`,
        async () => {
            const fixture = await createStatusTestFixture();

            try {
                const login = await loginStatusTestFixture(
                    fixture
                );

                await applyFixtureStatus(fixture, testCase);

                const originalSession =
                    await prisma.session.findUnique({
                        where: {
                            id: login.sessionId,
                        },
                    });

                assert.ok(originalSession);
                assert.equal(
                    originalSession.status,
                    "ACTIVE"
                );

                assert.ok(
                    originalSession.expiresAt.getTime() >
                    Date.now()
                );

                const beforeCount = await prisma.session.count({
                    where: {
                        userId: fixture.user.id,
                    },
                });

                const response = await request(app)
                    .post(AUTH_REFRESH_ENDPOINT)
                    .set(
                        "Cookie",
                        `refreshToken=${login.refreshToken}`
                    );

                assert.equal(response.status, 401);
                assert.equal(response.body.success, false);

                assert.equal(
                    response.body.message,
                    "Invalid or expired session"
                );

                assert.equal(
                    response.body.accessToken,
                    undefined
                );

                assert.equal(
                    response.body.sessionId,
                    undefined
                );

                assert.equal(
                    response.body.user,
                    undefined
                );

                const updatedSession =
                    await prisma.session.findUnique({
                        where: {
                            id: login.sessionId,
                        },
                    });

                assert.ok(updatedSession);

                // Rejected refresh must not rotate token.
                assert.equal(
                    updatedSession.refreshTokenHash,
                    originalSession.refreshTokenHash
                );

                // Rejected refresh must not extend expiration.
                assert.equal(
                    updatedSession.expiresAt.getTime(),
                    originalSession.expiresAt.getTime()
                );

                // Rejected refresh must not modify session.
                assert.equal(
                    updatedSession.updatedAt.getTime(),
                    originalSession.updatedAt.getTime()
                );

                assert.equal(
                    updatedSession.status,
                    originalSession.status
                );

                const afterCount = await prisma.session.count({
                    where: {
                        userId: fixture.user.id,
                    },
                });

                assert.equal(afterCount, beforeCount);
            } finally {
                await cleanupStatusTestFixture(fixture);
            }
        }
    );
}

// Common assertion helper for rejected refresh requests.
const assertRejectedRefresh = (response) => {
    assert.equal(response.status, 401);
    assert.equal(response.body.success, false);

    assert.equal(
        response.body.message,
        "Invalid or expired session"
    );

    assert.equal(response.body.accessToken, undefined);
    assert.equal(response.body.refreshToken, undefined);
    assert.equal(response.body.sessionId, undefined);
    assert.equal(response.body.user, undefined);
};

// Helper: Verify that a rejected request
// did not modify an existing session.
const assertSessionUnchanged = async (originalSession) => {
    const currentSession = await prisma.session.findUnique({
        where: {
            id: originalSession.id,
        },
    });

    assert.ok(currentSession);

    assert.deepEqual(
        currentSession,
        originalSession,
        "Rejected authentication must not modify the session"
    );
};

// Test 35: Missing refresh token.
test(
    "Session: rejects missing refresh token",
    async () => {
        const response = await request(app)
            .post(AUTH_REFRESH_ENDPOINT);

        assertRejectedRefresh(response);
    }
);

// Test 36: Empty refresh token.
test(
    "Session: rejects empty refresh token",
    async () => {
        const response = await request(app)
            .post(AUTH_REFRESH_ENDPOINT)
            .set("Cookie", "refreshToken=");

        assertRejectedRefresh(response);
    }
);

// Test 37: Malformed refresh token.
test(
    "Session: rejects malformed refresh token",
    async () => {
        const response = await request(app)
            .post(AUTH_REFRESH_ENDPOINT)
            .set(
                "Cookie",
                "refreshToken=invalid-refresh-token"
            );

        assertRejectedRefresh(response);
    }
);

// Test 38: Unknown but correctly formatted refresh token.
test(
    "Session: rejects unknown correctly formatted refresh token",
    async () => {
        const unknownToken = crypto
            .randomBytes(64)
            .toString("hex");

        const unknownHash = crypto
            .createHash("sha256")
            .update(unknownToken)
            .digest("hex");

        const existingSession = await prisma.session.findUnique({
            where: {
                refreshTokenHash: unknownHash,
            },
        });

        assert.equal(existingSession, null);

        const response = await request(app)
            .post(AUTH_REFRESH_ENDPOINT)
            .set(
                "Cookie",
                `refreshToken=${unknownToken}`
            );

        assertRejectedRefresh(response);
    }
);

// Test 39: Stored hash cannot be used as a refresh token.
test(
    "Session: database refresh token hash cannot authenticate",
    async () => {
        const login = await loginTestUser();

        const session = await prisma.session.findUnique({
            where: {
                id: login.body.sessionId,
            },
        });

        assert.ok(session);

        const response = await request(app)
            .post(AUTH_REFRESH_ENDPOINT)
            .set(
                "Cookie",
                `refreshToken=${session.refreshTokenHash}`
            );

        assertRejectedRefresh(response);

        await assertSessionUnchanged(session);
    }
);

// Test 40: Refresh token cannot be used as access token.
test(
    "Session: refresh token cannot authenticate protected routes",
    async () => {
        const login = await loginTestUser();

        const refreshToken = extractRefreshToken(login);

        const session = await prisma.session.findUnique({
            where: {
                id: login.body.sessionId,
            },
        });

        assert.ok(session);

        const response = await request(app)
            .get(AUTH_ME_ENDPOINT)
            .set(
                "Authorization",
                `Bearer ${refreshToken}`
            );

        assert.equal(response.status, 401);
        assert.equal(response.body.success, false);

        assert.equal(
            response.body.message,
            "Invalid or expired access token"
        );

        assert.equal(response.body.user, undefined);

        await assertSessionUnchanged(session);
    }
);

// Test 41: Access token cannot be used as refresh token.
test(
    "Session: access token cannot be used as refresh token",
    async () => {
        const login = await loginTestUser();

        const session = await prisma.session.findUnique({
            where: {
                id: login.body.sessionId,
            },
        });

        assert.ok(session);

        const response = await request(app)
            .post(AUTH_REFRESH_ENDPOINT)
            .set(
                "Cookie",
                `refreshToken=${login.body.accessToken}`
            );

        assertRejectedRefresh(response);

        await assertSessionUnchanged(session);
    }
);

// Test 42: Database enforces refresh token hash uniqueness.
test(
    "Session: database rejects duplicate refresh token hashes",
    async () => {
        const login = await loginTestUser();

        const originalSession = await prisma.session.findUnique({
            where: {
                id: login.body.sessionId,
            },
        });

        assert.ok(originalSession);

        const beforeCount = await prisma.session.count({
            where: {
                userId: testUser.id,
            },
        });

        await assert.rejects(
            async () => {
                const duplicateSession =
                    await prisma.session.create({
                        data: {
                            userId: testUser.id,
                            refreshTokenHash:
                                originalSession.refreshTokenHash,
                            expiresAt: new Date(
                                Date.now() + SESSION_DURATION_MS
                            ),
                        },
                    });

                // Track unexpected successful creation
                // so the cleanup hook can remove it.
                createdSessionIds.add(duplicateSession.id);
            },
            (error) => {
                assert.equal(
                    error.code,
                    "P2002",
                    "Database must reject duplicate token hash"
                );

                return true;
            }
        );

        const afterCount = await prisma.session.count({
            where: {
                userId: testUser.id,
            },
        });

        assert.equal(afterCount, beforeCount);

        await assertSessionUnchanged(originalSession);
    }
);

// Helper: Send a refresh request using a specific token.
const sendRefreshRequest = async (refreshToken) => {
    return request(app)
        .post(AUTH_REFRESH_ENDPOINT)
        .set(
            "Cookie",
            `refreshToken=${refreshToken}`
        );
};

// Helper: Assert successful refresh response.
const assertSuccessfulRefresh = (response) => {
    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);

    assert.equal(
        response.body.message,
        "Token refreshed successfully"
    );

    assert.ok(response.body.accessToken);
    assert.ok(response.body.sessionId);
    assert.ok(response.body.user);

    assert.equal(
        response.body.refreshToken,
        undefined
    );

    assert.equal(
        response.body.refreshTokenHash,
        undefined
    );

    const refreshToken = extractRefreshToken(response);

    assert.match(
        refreshToken,
        /^[a-f0-9]{128}$/
    );

    return refreshToken;
};

// Helper: Retrieve a session and assert existence.
const getRotationSession = async (sessionId) => {
    const session = await prisma.session.findUnique({
        where: {
            id: sessionId,
        },
    });

    assert.ok(session);

    return session;
};

const assertSessionRevoked = async (originalSession) => {
    const revokedSession =
        await getRotationSession(originalSession.id);

    assert.equal(revokedSession.status, "REVOKED");

    assert.ok(
        revokedSession.revokedAt instanceof Date,
        "Revoked session must have a revocation timestamp"
    );

    assert.ok(
        revokedSession.revokedAt.getTime() >=
        originalSession.updatedAt.getTime()
    );

    // Revocation must preserve session identity.
    assert.equal(
        revokedSession.id,
        originalSession.id
    );

    assert.equal(
        revokedSession.userId,
        originalSession.userId
    );

    // Revocation must not rotate the current token.
    assert.equal(
        revokedSession.refreshTokenHash,
        originalSession.refreshTokenHash
    );

    // Revocation must not extend session expiration.
    assert.equal(
        revokedSession.expiresAt.getTime(),
        originalSession.expiresAt.getTime()
    );

    return revokedSession;
};


// Test 43: Valid refresh token returns HTTP 200.
test(
    "Session: valid refresh token successfully refreshes authentication",
    async () => {
        const login = await loginTestUser();

        const refreshToken = extractRefreshToken(login);

        const response = await sendRefreshRequest(
            refreshToken
        );

        assertSuccessfulRefresh(response);
    }
);

// Test 44: Refresh generates a different refresh token.
test(
    "Session: refresh generates a different refresh token",
    async () => {
        const login = await loginTestUser();

        const originalToken = extractRefreshToken(login);

        const response = await sendRefreshRequest(
            originalToken
        );

        const rotatedToken =
            assertSuccessfulRefresh(response);

        assert.ok(
            rotatedToken !== originalToken,
            "Refresh must generate a different token"
        );
    }
);

// Test 45: Database stores newly rotated token hash.
test(
    "Session: refresh replaces the stored refresh token hash",
    async () => {
        const login = await loginTestUser();

        const originalToken = extractRefreshToken(login);

        const originalSession = await getRotationSession(
            login.body.sessionId
        );

        const response = await sendRefreshRequest(
            originalToken
        );

        const rotatedToken =
            assertSuccessfulRefresh(response);

        const updatedSession = await getRotationSession(
            login.body.sessionId
        );

        const expectedHash = crypto
            .createHash("sha256")
            .update(rotatedToken)
            .digest("hex");

        assert.ok(
            updatedSession.refreshTokenHash !==
            originalSession.refreshTokenHash
        );

        assert.ok(
            updatedSession.refreshTokenHash === expectedHash,
            "Stored hash must match the rotated token"
        );

        const oldHashSession =
            await prisma.session.findUnique({
                where: {
                    refreshTokenHash:
                        originalSession.refreshTokenHash,
                },
            });

        assert.equal(oldHashSession, null);
    }
);

// Test 46: Session ID remains unchanged.
test(
    "Session: refresh preserves the original session ID",
    async () => {
        const login = await loginTestUser();

        const response = await sendRefreshRequest(
            extractRefreshToken(login)
        );

        assertSuccessfulRefresh(response);

        assert.equal(
            response.body.sessionId,
            login.body.sessionId
        );

        const session = await getRotationSession(
            response.body.sessionId
        );

        assert.equal(session.userId, testUser.id);
        assert.equal(session.status, "ACTIVE");
        assert.equal(session.revokedAt, null);
    }
);

// Test 47: Refresh does not create another session.
test(
    "Session: successful refresh does not create another session",
    async () => {
        const login = await loginTestUser();

        const beforeCount = await prisma.session.count({
            where: {
                userId: testUser.id,
            },
        });

        const response = await sendRefreshRequest(
            extractRefreshToken(login)
        );

        assertSuccessfulRefresh(response);

        // Track any unexpected returned session for cleanup.
        if (typeof response.body.sessionId === "string") {
            createdSessionIds.add(response.body.sessionId);
        }

        const afterCount = await prisma.session.count({
            where: {
                userId: testUser.id,
            },
        });

        assert.equal(
            afterCount,
            beforeCount,
            "Refresh must update the existing session"
        );

        assert.equal(
            response.body.sessionId,
            login.body.sessionId
        );
    }
);

// Test 48: Previously used refresh token is rejected.

test(
    "Session: previously rotated refresh token is rejected and compromised session is revoked",
    async () => {
        const loginResponse = await loginTestUser();

        const originalToken =
            extractRefreshToken(loginResponse);

        const sessionId =
            loginResponse.body.sessionId;

        // Perform legitimate token rotation.
        const refreshResponse =
            await sendRefreshRequest(originalToken);

        const rotatedToken =
            assertSuccessfulRefresh(refreshResponse);

        const rotatedSession =
            await getRotationSession(sessionId);

        assert.equal(rotatedSession.status, "ACTIVE");

        // Replay the previously consumed token.
        const replayResponse =
            await sendRefreshRequest(originalToken);

        assertRejectedRefresh(replayResponse);

        // Verify compromised session revocation.
        const revokedSession =
            await assertSessionRevoked(rotatedSession);

        // Latest refresh token must also be rejected.
        const latestTokenResponse =
            await sendRefreshRequest(rotatedToken);

        assertRejectedRefresh(latestTokenResponse);

        // Access token must no longer authenticate.
        const protectedResponse = await request(app)
            .get(AUTH_ME_ENDPOINT)
            .set(
                "Authorization",
                `Bearer ${refreshResponse.body.accessToken}`
            );

        assert.equal(protectedResponse.status, 401);

        // Rejected requests must not modify revoked session.
        await assertSessionUnchanged(revokedSession);
    }
);


// Test 49: Newly rotated token remains usable.
test(
    "Session: newly rotated refresh token remains usable",
    async () => {
        const login = await loginTestUser();

        const firstToken = extractRefreshToken(login);

        const firstRefresh = await sendRefreshRequest(
            firstToken
        );

        const secondToken =
            assertSuccessfulRefresh(firstRefresh);

        const secondRefresh = await sendRefreshRequest(
            secondToken
        );

        const thirdToken =
            assertSuccessfulRefresh(secondRefresh);

        assert.ok(thirdToken !== secondToken);
        assert.ok(thirdToken !== firstToken);

        assert.equal(
            secondRefresh.body.sessionId,
            login.body.sessionId
        );
    }
);

// Test 50: Refreshed access token works on protected routes.
test(
    "Session: refreshed access token authenticates protected routes",
    async () => {
        const login = await loginTestUser();

        const refreshResponse = await sendRefreshRequest(
            extractRefreshToken(login)
        );

        assertSuccessfulRefresh(refreshResponse);

        const response = await request(app)
            .get(AUTH_ME_ENDPOINT)
            .set(
                "Authorization",
                `Bearer ${refreshResponse.body.accessToken}`
            );

        assert.equal(response.status, 200);
        assert.equal(response.body.success, true);
        assert.equal(response.body.user.id, testUser.id);

        assert.equal(
            response.body.user.tenantId,
            testUser.tenantId
        );
    }
);

// Test 51: Refreshed JWT claims match session identity.
test(
    "Session: refreshed JWT preserves authenticated session identity",
    async () => {
        const login = await loginTestUser();

        const response = await sendRefreshRequest(
            extractRefreshToken(login)
        );

        assertSuccessfulRefresh(response);

        const claims = verifyAccessToken(
            response.body.accessToken
        );

        assert.equal(claims.sub, testUser.id);

        assert.equal(
            claims.tenantId,
            testUser.tenantId
        );

        assert.equal(
            claims.sessionId,
            login.body.sessionId
        );

        assert.equal(
            claims.exp - claims.iat,
            15 * 60
        );
    }
);

// Test 52: Successful refresh extends session expiration.
test(
    "Session: successful refresh extends the sliding expiration",
    async () => {
        const login = await loginTestUser();

        // Simulate a session with one day remaining.
        const originalSession = await prisma.session.update({
            where: {
                id: login.body.sessionId,
            },
            data: {
                expiresAt: new Date(
                    Date.now() + 24 * 60 * 60 * 1000
                ),
            },
        });

        const beforeRefresh = Date.now();

        const response = await sendRefreshRequest(
            extractRefreshToken(login)
        );

        const afterRefresh = Date.now();

        assertSuccessfulRefresh(response);

        const updatedSession = await getRotationSession(
            login.body.sessionId
        );

        assert.ok(
            updatedSession.expiresAt.getTime() >
            originalSession.expiresAt.getTime()
        );

        assert.ok(
            updatedSession.expiresAt.getTime() >=
            beforeRefresh + SESSION_DURATION_MS
        );

        assert.ok(
            updatedSession.expiresAt.getTime() <=
            afterRefresh + SESSION_DURATION_MS
        );
    }
);

// Test 53: Refresh preserves session metadata.
test(
    "Session: refresh preserves original session metadata",
    async () => {
        const login = await loginTestUser({
            deviceName: "Rotation Test Device",
            deviceType: "DESKTOP",
        });

        const originalSession = await getRotationSession(
            login.body.sessionId
        );

        const response = await sendRefreshRequest(
            extractRefreshToken(login)
        );

        assertSuccessfulRefresh(response);

        const updatedSession = await getRotationSession(
            login.body.sessionId
        );

        const preservedFields = [
            "id",
            "userId",
            "deviceName",
            "deviceType",
            "ipAddress",
            "userAgent",
            "status",
            "revokedAt",
            "createdAt",
        ];

        for (const field of preservedFields) {
            assert.deepEqual(
                updatedSession[field],
                originalSession[field],
                `Refresh must preserve ${field}`
            );
        }

        assert.ok(
            updatedSession.updatedAt.getTime() >=
            originalSession.updatedAt.getTime()
        );
    }
);

// Test 54: Multiple sequential refresh rotations.

test(
    "Session: multiple sequential rotations preserve history and consumed token replay revokes session",
    async () => {
        const loginResponse = await loginTestUser();

        const sessionId =
            loginResponse.body.sessionId;

        let currentToken =
            extractRefreshToken(loginResponse);

        const consumedTokens = [];

        // Perform five legitimate token rotations.
        for (let index = 0; index < 5; index++) {
            consumedTokens.push(currentToken);

            const refreshResponse =
                await sendRefreshRequest(currentToken);

            const newToken =
                assertSuccessfulRefresh(refreshResponse);

            assert.notEqual(newToken, currentToken);

            assert.equal(
                refreshResponse.body.sessionId,
                sessionId
            );

            currentToken = newToken;
        }

        // Verify that all generated tokens are unique.
        assert.equal(
            new Set([
                ...consumedTokens,
                currentToken,
            ]).size,
            6
        );

        const finalSession =
            await getRotationSession(sessionId);

        assert.equal(finalSession.status, "ACTIVE");

        // Verify all five consumed token hashes exist.
        const tokenHistory =
            await prisma.refreshTokenHistory.findMany({
                where: {
                    sessionId,
                },
            });

        assert.equal(tokenHistory.length, 5);

        const expectedHashes = consumedTokens.map(
            (token) =>
                crypto
                    .createHash("sha256")
                    .update(token)
                    .digest("hex")
        );

        assert.deepEqual(
            tokenHistory
                .map((record) => record.tokenHash)
                .sort(),
            expectedHashes.sort()
        );

        // Replay the oldest consumed token.
        const firstReplayResponse =
            await sendRefreshRequest(consumedTokens[0]);

        assertRejectedRefresh(firstReplayResponse);

        const revokedSession =
            await assertSessionRevoked(finalSession);

        // Every other consumed token must be rejected.
        for (const token of consumedTokens.slice(1)) {
            const replayResponse =
                await sendRefreshRequest(token);

            assertRejectedRefresh(replayResponse);
        }

        // Current token must also be rejected.
        const currentTokenResponse =
            await sendRefreshRequest(currentToken);

        assertRejectedRefresh(currentTokenResponse);

        // Repeated requests must not modify the session.
        await assertSessionUnchanged(revokedSession);

        // Exactly one replay revocation audit must exist.
        const auditCount =
            await prisma.auditLog.count({
                where: {
                    userId: finalSession.userId,
                    entityType: "SESSION",
                    entityId: sessionId,
                    action: "REFRESH_TOKEN_REPLAY_DETECTED",
                },
            });

        assert.equal(auditCount, 1);

        // Rejected requests must not create extra history.
        const finalHistoryCount =
            await prisma.refreshTokenHistory.count({
                where: {
                    sessionId,
                },
            });

        assert.equal(finalHistoryCount, 5);
    }
);

/* =========================================================
   REFRESH TOKEN REPLAY PROTECTION TEST HELPERS
========================================================= */

const REPLAY_AUDIT_ACTION =
    "REFRESH_TOKEN_REPLAY_DETECTED";

const hashTestRefreshToken = (token) => {
    return crypto
        .createHash("sha256")
        .update(token)
        .digest("hex");
};

const getSessionTokenHistory = async (sessionId) => {
    return prisma.refreshTokenHistory.findMany({
        where: {
            sessionId,
        },
        orderBy: [
            { consumedAt: "asc" },
            { id: "asc" },
        ],
    });
};

const getReplayAuditLogs = async (sessionId) => {
    return prisma.auditLog.findMany({
        where: {
            entityType: "SESSION",
            entityId: sessionId,
            action: REPLAY_AUDIT_ACTION,
        },
        orderBy: {
            createdAt: "asc",
        },
    });
};

const createReplayTestSession = async () => {
    const loginResponse = await loginTestUser();

    const sessionId =
        loginResponse.body.sessionId;

    const originalToken =
        extractRefreshToken(loginResponse);

    const refreshResponse =
        await sendRefreshRequest(originalToken);

    const currentToken =
        assertSuccessfulRefresh(refreshResponse);

    const session =
        await getRotationSession(sessionId);

    return {
        sessionId,
        originalToken,
        currentToken,
        originalAccessToken:
            loginResponse.body.accessToken,
        currentAccessToken:
            refreshResponse.body.accessToken,
        session,
    };
};

/* =========================================================
   REFRESH TOKEN REPLAY PROTECTION INTEGRATION TESTS
========================================================= */

// TEST 55
test(
    "Session: consumed refresh token hash is persisted in history",
    async () => {
        const fixture =
            await createReplayTestSession();

        const history =
            await getSessionTokenHistory(
                fixture.sessionId
            );

        assert.equal(history.length, 1);

        assert.equal(
            history[0].sessionId,
            fixture.sessionId
        );

        assert.equal(
            history[0].tokenHash,
            hashTestRefreshToken(
                fixture.originalToken
            )
        );

        assert.notEqual(
            history[0].tokenHash,
            fixture.originalToken
        );

        assert.ok(
            history[0].consumedAt instanceof Date
        );
    }
);


// TEST 56
test(
    "Session: current refresh token hash is excluded from consumed history",
    async () => {
        const fixture =
            await createReplayTestSession();

        const currentHash =
            hashTestRefreshToken(
                fixture.currentToken
            );

        const history =
            await prisma.refreshTokenHistory.findUnique({
                where: {
                    tokenHash: currentHash,
                },
            });

        assert.equal(history, null);

        assert.equal(
            fixture.session.refreshTokenHash,
            currentHash
        );
    }
);


// TEST 57
test(
    "Session: replay audit contains correct security metadata",
    async () => {
        const fixture =
            await createReplayTestSession();

        const response =
            await sendRefreshRequest(
                fixture.originalToken
            );

        assertRejectedRefresh(response);

        const revokedSession =
            await assertSessionRevoked(
                fixture.session
            );

        const logs =
            await getReplayAuditLogs(
                fixture.sessionId
            );

        assert.equal(logs.length, 1);

        const audit = logs[0];

        assert.equal(
            audit.action,
            REPLAY_AUDIT_ACTION
        );

        assert.equal(
            audit.entityType,
            "SESSION"
        );

        assert.equal(
            audit.entityId,
            fixture.sessionId
        );

        assert.equal(
            audit.userId,
            fixture.session.userId
        );

        assert.deepEqual(audit.metadata, {
            tenantId: testUser.tenantId,
            reason: "CONSUMED_REFRESH_TOKEN_REUSED",
            previousStatus: "ACTIVE",
            newStatus: "REVOKED",
            revokedAt:
                revokedSession.revokedAt.toISOString(),
            userAttribution: "SESSION_OWNER",
        });

        assert.ok(
            audit.createdAt instanceof Date
        );
    }
);


// TEST 58
test(
    "Session: replay audit excludes sensitive authentication credentials",
    async () => {
        const fixture =
            await createReplayTestSession();

        const response =
            await sendRefreshRequest(
                fixture.originalToken
            );

        assertRejectedRefresh(response);

        const logs =
            await getReplayAuditLogs(
                fixture.sessionId
            );

        assert.equal(logs.length, 1);

        const serializedAudit =
            JSON.stringify(logs[0]);

        const sensitiveValues = [
            fixture.originalToken,
            fixture.currentToken,
            fixture.originalAccessToken,
            fixture.currentAccessToken,
            hashTestRefreshToken(
                fixture.originalToken
            ),
            hashTestRefreshToken(
                fixture.currentToken
            ),
            process.env.TEST_USER_PASSWORD,
            process.env.JWT_ACCESS_SECRET,
        ];

        for (const value of sensitiveValues) {
            assert.ok(
                typeof value === "string" &&
                value.length > 0
            );

            assert.equal(
                serializedAudit.includes(value),
                false,
                "Audit must not contain authentication secrets"
            );
        }
    }
);


// TEST 59
test(
    "Session: replay revocation does not affect independent sessions",
    async () => {
        const compromised =
            await createReplayTestSession();

        const independentLogin =
            await loginTestUser();

        const independentSessionId =
            independentLogin.body.sessionId;

        const independentToken =
            extractRefreshToken(
                independentLogin
            );

        const independentSession =
            await getRotationSession(
                independentSessionId
            );

        const replayResponse =
            await sendRefreshRequest(
                compromised.originalToken
            );

        assertRejectedRefresh(replayResponse);

        await assertSessionRevoked(
            compromised.session
        );

        await assertSessionUnchanged(
            independentSession
        );

        const protectedResponse =
            await request(app)
                .get(AUTH_ME_ENDPOINT)
                .set(
                    "Authorization",
                    `Bearer ${independentLogin.body.accessToken}`
                );

        assert.equal(
            protectedResponse.status,
            200
        );

        const refreshResponse =
            await sendRefreshRequest(
                independentToken
            );

        assertSuccessfulRefresh(
            refreshResponse
        );

        assert.equal(
            refreshResponse.body.sessionId,
            independentSessionId
        );

        const logs =
            await getReplayAuditLogs(
                independentSessionId
            );

        assert.equal(logs.length, 0);
    }
);


// TEST 60
test(
    "Session: unknown refresh token cannot revoke an active session",
    async () => {
        const fixture =
            await createReplayTestSession();

        const unknownToken =
            crypto.randomBytes(64)
                .toString("hex");

        const unknownHash =
            hashTestRefreshToken(
                unknownToken
            );

        const existingSession =
            await prisma.session.findUnique({
                where: {
                    refreshTokenHash:
                        unknownHash,
                },
            });

        const existingHistory =
            await prisma.refreshTokenHistory.findUnique({
                where: {
                    tokenHash: unknownHash,
                },
            });

        assert.equal(existingSession, null);
        assert.equal(existingHistory, null);

        const response =
            await sendRefreshRequest(
                unknownToken
            );

        assertRejectedRefresh(response);

        await assertSessionUnchanged(
            fixture.session
        );

        const logs =
            await getReplayAuditLogs(
                fixture.sessionId
            );

        assert.equal(logs.length, 0);
    }
);


// TEST 61
test(
    "Session: legitimate token rotation does not create replay audit",
    async () => {
        const fixture =
            await createReplayTestSession();

        const secondRefresh =
            await sendRefreshRequest(
                fixture.currentToken
            );

        assertSuccessfulRefresh(
            secondRefresh
        );

        const session =
            await getRotationSession(
                fixture.sessionId
            );

        assert.equal(
            session.status,
            "ACTIVE"
        );

        const logs =
            await getReplayAuditLogs(
                fixture.sessionId
            );

        assert.equal(logs.length, 0);

        const history =
            await getSessionTokenHistory(
                fixture.sessionId
            );

        assert.equal(history.length, 2);
    }
);


// TEST 62
test(
    "Session: repeated replay attempts do not create duplicate audit logs",
    async () => {
        const fixture =
            await createReplayTestSession();

        const firstReplay =
            await sendRefreshRequest(
                fixture.originalToken
            );

        assertRejectedRefresh(firstReplay);

        const revokedSession =
            await assertSessionRevoked(
                fixture.session
            );

        const originalLogs =
            await getReplayAuditLogs(
                fixture.sessionId
            );

        assert.equal(
            originalLogs.length,
            1
        );

        for (let index = 0; index < 5; index++) {
            const response =
                await sendRefreshRequest(
                    fixture.originalToken
                );

            assertRejectedRefresh(response);
        }

        await assertSessionUnchanged(
            revokedSession
        );

        const finalLogs =
            await getReplayAuditLogs(
                fixture.sessionId
            );

        assert.deepEqual(
            finalLogs,
            originalLogs
        );
    }
);


// TEST 63
test(
    "Session: consumed token replay does not modify an expired session",
    async () => {
        const fixture =
            await createReplayTestSession();

        const expiredSession =
            await prisma.session.update({
                where: {
                    id: fixture.sessionId,
                },
                data: {
                    expiresAt: new Date(
                        Date.now() - 60_000
                    ),
                },
            });

        const response =
            await sendRefreshRequest(
                fixture.originalToken
            );

        assertRejectedRefresh(response);

        await assertSessionUnchanged(
            expiredSession
        );

        const logs =
            await getReplayAuditLogs(
                fixture.sessionId
            );

        assert.equal(logs.length, 0);
    }
);


// TEST 64
test(
    "Session: consumed token replay does not modify an already revoked session",
    async () => {
        const fixture =
            await createReplayTestSession();

        const revokedSession =
            await prisma.session.update({
                where: {
                    id: fixture.sessionId,
                },
                data: {
                    status: "REVOKED",
                    revokedAt: new Date(),
                },
            });

        const response =
            await sendRefreshRequest(
                fixture.originalToken
            );

        assertRejectedRefresh(response);

        await assertSessionUnchanged(
            revokedSession
        );

        const logs =
            await getReplayAuditLogs(
                fixture.sessionId
            );

        assert.equal(logs.length, 0);
    }
);


// TEST 65
test(
    "Session: concurrent refresh token reuse revokes compromised session",
    async () => {
        const loginResponse =
            await loginTestUser();

        const sessionId =
            loginResponse.body.sessionId;

        const originalToken =
            extractRefreshToken(
                loginResponse
            );

        const responses =
            await Promise.all([
                sendRefreshRequest(
                    originalToken
                ),
                sendRefreshRequest(
                    originalToken
                ),
            ]);

        const statuses = responses
            .map((response) => response.status)
            .sort((a, b) => a - b);

        assert.deepEqual(
            statuses,
            [200, 401]
        );

        const successfulResponse =
            responses.find(
                (response) =>
                    response.status === 200
            );

        const rejectedResponse =
            responses.find(
                (response) =>
                    response.status === 401
            );

        const rotatedToken =
            assertSuccessfulRefresh(
                successfulResponse
            );

        assertRejectedRefresh(
            rejectedResponse
        );

        const finalSession =
            await getRotationSession(
                sessionId
            );

        assert.equal(
            finalSession.status,
            "REVOKED"
        );

        assert.ok(
            finalSession.revokedAt
                instanceof Date
        );

        assert.equal(
            finalSession.refreshTokenHash,
            hashTestRefreshToken(
                rotatedToken
            )
        );

        const history =
            await getSessionTokenHistory(
                sessionId
            );

        assert.equal(history.length, 1);

        assert.equal(
            history[0].tokenHash,
            hashTestRefreshToken(
                originalToken
            )
        );

        const logs =
            await getReplayAuditLogs(
                sessionId
            );

        assert.equal(logs.length, 1);

        const protectedResponse =
            await request(app)
                .get(AUTH_ME_ENDPOINT)
                .set(
                    "Authorization",
                    `Bearer ${successfulResponse.body.accessToken}`
                );

        assert.equal(
            protectedResponse.status,
            401
        );

        const refreshResponse =
            await sendRefreshRequest(
                rotatedToken
            );

        assertRejectedRefresh(
            refreshResponse
        );
    }
);


// TEST 66
test(
    "Session: concurrent replay attempts create exactly one revocation audit",
    async () => {
        const fixture =
            await createReplayTestSession();

        const responses =
            await Promise.all(
                Array.from(
                    { length: 5 },
                    () =>
                        sendRefreshRequest(
                            fixture.originalToken
                        )
                )
            );

        for (const response of responses) {
            assertRejectedRefresh(response);
        }

        await assertSessionRevoked(
            fixture.session
        );

        const logs =
            await getReplayAuditLogs(
                fixture.sessionId
            );

        assert.equal(logs.length, 1);

        const history =
            await getSessionTokenHistory(
                fixture.sessionId
            );

        assert.equal(history.length, 1);
    }
);


// TEST 67
test(
    "Session: deleting test session cascades consumed token history deletion",
    async () => {
        const fixture =
            await createReplayTestSession();

        const historyBefore =
            await getSessionTokenHistory(
                fixture.sessionId
            );

        assert.equal(
            historyBefore.length,
            1
        );

        const deletedSession =
            await prisma.session.deleteMany({
                where: {
                    id: fixture.sessionId,
                    userId: testUser.id,
                },
            });

        assert.equal(
            deletedSession.count,
            1
        );

        const historyAfter =
            await getSessionTokenHistory(
                fixture.sessionId
            );

        assert.equal(
            historyAfter.length,
            0
        );

        const session =
            await prisma.session.findUnique({
                where: {
                    id: fixture.sessionId,
                },
            });

        assert.equal(session, null);
    }
);

