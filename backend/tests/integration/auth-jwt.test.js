require("../config/test-env");

const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const jwt = require("jsonwebtoken");
const crypto = require("node:crypto");

const { verifyTestPrisma } = require("../config/verify-test-prisma");
const {
    verifyAccessToken,
} = require("../../src/utils/token");

const prisma = require("../../src/config/database");
const app = require("../../src/app");

const AUTH_ME_ENDPOINT = "/api/auth/me";

const TEST_TENANT_SLUG = "daetos-test-hospital";
const TEST_USER_EMAIL = "test-admin@daetos.test";

let validAccessToken;
let validSessionId;
let validClaims;

before(async () => {
    await verifyTestPrisma();

    assert.equal(process.env.NODE_ENV, "test");

    assert.match(
        process.env.JWT_ACCESS_SECRET,
        /^[a-fA-F0-9]{128}$/
    );

    assert.equal(
        process.env.JWT_ACCESS_EXPIRES_IN,
        "15m"
    );

    assert.ok(
        process.env.TEST_USER_PASSWORD,
        "Test user password is required"
    );

    const loginResponse = await request(app)
        .post("/api/auth/login")
        .send({
            tenantSlug: TEST_TENANT_SLUG,
            identifier: TEST_USER_EMAIL,
            password: process.env.TEST_USER_PASSWORD,
        });

    assert.equal(loginResponse.status, 200);
    assert.equal(loginResponse.body.success, true);

    validSessionId = loginResponse.body.sessionId;
    validAccessToken = loginResponse.body.accessToken;

    assert.ok(validAccessToken);
    assert.ok(validSessionId);

    validClaims = jwt.verify(
        validAccessToken,
        process.env.JWT_ACCESS_SECRET,
        {
            algorithms: ["HS256"],
        }
    );

    assert.ok(validClaims.sub);
    assert.ok(validClaims.tenantId);
    assert.equal(validClaims.sessionId, validSessionId);

    console.log("[JWT FIXTURE] Valid authenticated session created");
});

after(async () => {
    try {
        if (validSessionId) {
            await prisma.session.deleteMany({
                where: {
                    id: validSessionId,
                },
            });

            console.log("[JWT FIXTURE] Test session cleaned up");
        }
    } finally {
        await prisma.$disconnect();
    }
});

// Common assertion helper for rejected access tokens.
const assertRejectedToken = (response, expectedMessage) => {
    assert.equal(response.status, 401);
    assert.equal(response.body.success, false);
    assert.equal(response.body.message, expectedMessage);

    assert.equal(response.body.user, undefined);
    assert.equal(response.body.accessToken, undefined);
    assert.equal(response.body.sessionId, undefined);
};

// Test 1: Missing Authorization header.
test("JWT: rejects request without Authorization header", async () => {
    const response = await request(app)
        .get(AUTH_ME_ENDPOINT);

    assertRejectedToken(
        response,
        "Authentication required"
    );
});
// Test 2: Unsupported authorization scheme.
test("JWT: rejects unsupported authorization scheme", async () => {
    const response = await request(app)
        .get(AUTH_ME_ENDPOINT)
        .set("Authorization", "Basic invalid-token");

    assertRejectedToken(
        response,
        "Authentication required"
    );
});

// Test 3: Missing Bearer token.
test("JWT: rejects missing Bearer token", async () => {
    const response = await request(app)
        .get(AUTH_ME_ENDPOINT)
        .set("Authorization", "Bearer");

    assertRejectedToken(
        response,
        "Authentication required"
    );
});

// Test 4: Malformed JWT.
test("JWT: rejects malformed access token", async () => {
    const response = await request(app)
        .get(AUTH_ME_ENDPOINT)
        .set("Authorization", "Bearer invalid-token");

    assertRejectedToken(
        response,
        "Invalid or expired access token"
    );
});

// Test 5: Invalid JWT structure.
test("JWT: rejects invalid JWT structure", async () => {
    const response = await request(app)
        .get(AUTH_ME_ENDPOINT)
        .set("Authorization", "Bearer abc.def.ghi");

    assertRejectedToken(
        response,
        "Invalid or expired access token"
    );
});

// Test 6: JWT signed with an incorrect secret.
test("JWT: rejects token signed with incorrect secret", async () => {
    const incorrectSecret = crypto.randomBytes(64).toString("hex");

    const token = jwt.sign(
        {
            sub: crypto.randomUUID(),
            tenantId: crypto.randomUUID(),
            sessionId: crypto.randomUUID(),
        },
        incorrectSecret,
        {
            algorithm: "HS256",
            expiresIn: "15m",
        }
    );

    const response = await request(app)
        .get(AUTH_ME_ENDPOINT)
        .set("Authorization", `Bearer ${token}`);

    assertRejectedToken(
        response,
        "Invalid or expired access token"
    );
});

// Test 7: JWT with a tampered signature.
test("JWT: rejects token with tampered signature", async () => {
    const token = jwt.sign(
        {
            sub: crypto.randomUUID(),
            tenantId: crypto.randomUUID(),
            sessionId: crypto.randomUUID(),
        },
        process.env.JWT_ACCESS_SECRET,
        {
            algorithm: "HS256",
            expiresIn: "15m",
        }
    );

    const [header, payload, signature] = token.split(".");

    const modifiedSignature =
        (signature[0] === "a" ? "b" : "a") +
        signature.slice(1);

    const tamperedToken =
        `${header}.${payload}.${modifiedSignature}`;

    const response = await request(app)
        .get(AUTH_ME_ENDPOINT)
        .set("Authorization", `Bearer ${tamperedToken}`);

    assertRejectedToken(
        response,
        "Invalid or expired access token"
    );
});

// Test 8: Unsigned JWT using algorithm none.
test("JWT: rejects unsigned access token", async () => {
    const token = jwt.sign(
        {
            sub: crypto.randomUUID(),
            tenantId: crypto.randomUUID(),
            sessionId: crypto.randomUUID(),
        },
        null,
        {
            algorithm: "none",
            expiresIn: "15m",
        }
    );

    const response = await request(app)
        .get(AUTH_ME_ENDPOINT)
        .set("Authorization", `Bearer ${token}`);

    assertRejectedToken(
        response,
        "Invalid or expired access token"
    );
});
// Test 9: Expired access token.
test("JWT: rejects expired access token", async () => {
    const token = jwt.sign(
        {
            sub: crypto.randomUUID(),
            tenantId: crypto.randomUUID(),
            sessionId: crypto.randomUUID(),
        },
        process.env.JWT_ACCESS_SECRET,
        {
            algorithm: "HS256",
            expiresIn: -60,
        }
    );

    const response = await request(app)
        .get(AUTH_ME_ENDPOINT)
        .set("Authorization", `Bearer ${token}`);

    assertRejectedToken(
        response,
        "Invalid or expired access token"
    );
});

// Test 10: Token that is not active yet.
test("JWT: rejects token before its activation time", async () => {
    const token = jwt.sign(
        {
            sub: crypto.randomUUID(),
            tenantId: crypto.randomUUID(),
            sessionId: crypto.randomUUID(),
        },
        process.env.JWT_ACCESS_SECRET,
        {
            algorithm: "HS256",
            notBefore: "5m",
            expiresIn: "15m",
        }
    );

    const response = await request(app)
        .get(AUTH_ME_ENDPOINT)
        .set("Authorization", `Bearer ${token}`);

    assertRejectedToken(
        response,
        "Invalid or expired access token"
    );
});

// Test 11: Token expiring at the current time.
test("JWT: rejects token at its expiration boundary", async () => {
    const token = jwt.sign(
        {
            sub: crypto.randomUUID(),
            tenantId: crypto.randomUUID(),
            sessionId: crypto.randomUUID(),
        },
        process.env.JWT_ACCESS_SECRET,
        {
            algorithm: "HS256",
            expiresIn: 0,
        }
    );

    const response = await request(app)
        .get(AUTH_ME_ENDPOINT)
        .set("Authorization", `Bearer ${token}`);

    assertRejectedToken(
        response,
        "Invalid or expired access token"
    );
});

// Test 12: Valid access token.
test("JWT: accepts valid access token", async () => {
    const response = await request(app)
        .get(AUTH_ME_ENDPOINT)
        .set("Authorization", `Bearer ${validAccessToken}`);

    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);

    assert.equal(
        response.body.user.id,
        validClaims.sub
    );

    assert.equal(
        response.body.user.tenantId,
        validClaims.tenantId
    );
});

const tamperTokenPayload = (token, changes) => {
    const [header, payload, signature] = token.split(".");

    const decodedPayload = JSON.parse(
        Buffer.from(payload, "base64url").toString("utf8")
    );

    const modifiedPayload = {
        ...decodedPayload,
        ...changes,
    };

    const encodedPayload = Buffer.from(
        JSON.stringify(modifiedPayload)
    ).toString("base64url");

    return `${header}.${encodedPayload}.${signature}`;
};

// Test 13: Tampered user ID.
test("JWT: rejects token with tampered user ID", async () => {
    const token = tamperTokenPayload(validAccessToken, {
        sub: crypto.randomUUID(),
    });

    const response = await request(app)
        .get(AUTH_ME_ENDPOINT)
        .set("Authorization", `Bearer ${token}`);

    assertRejectedToken(
        response,
        "Invalid or expired access token"
    );
});

// Test 14: Tampered tenant ID.
test("JWT: rejects token with tampered tenant ID", async () => {
    const token = tamperTokenPayload(validAccessToken, {
        tenantId: crypto.randomUUID(),
    });

    const response = await request(app)
        .get(AUTH_ME_ENDPOINT)
        .set("Authorization", `Bearer ${token}`);

    assertRejectedToken(
        response,
        "Invalid or expired access token"
    );
});

// Test 15: Tampered session ID.
test("JWT: rejects token with tampered session ID", async () => {
    const token = tamperTokenPayload(validAccessToken, {
        sessionId: crypto.randomUUID(),
    });

    const response = await request(app)
        .get(AUTH_ME_ENDPOINT)
        .set("Authorization", `Bearer ${token}`);

    assertRejectedToken(
        response,
        "Invalid or expired access token"
    );
});

const createTokenWithoutClaim = (claimName) => {
    const payload = { ...validClaims };

    delete payload[claimName];

    const token = jwt.sign(
        payload,
        process.env.JWT_ACCESS_SECRET,
        {
            algorithm: "HS256",
            noTimestamp: claimName === "iat",
        }
    );

    // Verify that the generated test token
    // genuinely does not contain the targeted claim.
    const decodedPayload = jwt.decode(token);

    assert.ok(
        decodedPayload,
        "Generated test token must be decodable"
    );

    assert.equal(
        Object.hasOwn(decodedPayload, claimName),
        false,
        `Test token must not contain ${claimName}`
    );

    return token;
};
const mandatoryClaims = [
    "sub",
    "tenantId",
    "sessionId",
    "iat",
    "exp",
];

for (const claimName of mandatoryClaims) {
    test(`JWT: rejects token without ${claimName} claim`, async () => {
        const token = createTokenWithoutClaim(claimName);

        const response = await request(app)
            .get(AUTH_ME_ENDPOINT)
            .set("Authorization", `Bearer ${token}`);

        assert.equal(
            response.status,
            401,
            `Token without ${claimName} must be rejected`
        );

        assert.equal(response.body.success, false);
        assert.equal(response.body.user, undefined);
    });
}

const unsupportedAlgorithms = [
    "HS384",
    "HS512",
];

for (const algorithm of unsupportedAlgorithms) {
    test(`JWT: rejects unsupported ${algorithm} algorithm`, async () => {
        const token = jwt.sign(
            { ...validClaims },
            process.env.JWT_ACCESS_SECRET,
            {
                algorithm,
            }
        );

        // Verify that the test token uses the intended algorithm.
        const decoded = jwt.decode(token, {
            complete: true,
        });

        assert.ok(decoded);

        assert.equal(
            decoded.header.alg,
            algorithm
        );

        // Confirm the signature is valid under its own algorithm.
        assert.doesNotThrow(() => {
            jwt.verify(
                token,
                process.env.JWT_ACCESS_SECRET,
                {
                    algorithms: [algorithm],
                }
            );
        });

        const response = await request(app)
            .get(AUTH_ME_ENDPOINT)
            .set("Authorization", `Bearer ${token}`);

        assertRejectedToken(
            response,
            "Invalid or expired access token"
        );
    });
}

const invalidClaimCases = [
    {
        name: "invalid subject UUID",
        changes: { sub: "invalid-uuid" },
    },
    {
        name: "numeric subject",
        changes: { sub: 12345 },
    },
    {
        name: "null subject",
        changes: { sub: null },
    },
    {
        name: "invalid tenant UUID",
        changes: { tenantId: "invalid-uuid" },
    },
    {
        name: "empty tenant ID",
        changes: { tenantId: "" },
    },
    {
        name: "object tenant ID",
        changes: { tenantId: { invalid: true } },
    },
    {
        name: "invalid session UUID",
        changes: { sessionId: "invalid-uuid" },
    },
    {
        name: "null session ID",
        changes: { sessionId: null },
    },
    {
        name: "array session ID",
        changes: { sessionId: ["invalid"] },
    },
    {
        name: "negative issued-at timestamp",
        changes: { iat: -100 },
    },
    {
        name: "fractional issued-at timestamp",
        changes: { iat: 100.5 },
    },
    {
        name: "fractional expiration timestamp",
        changes: { exp: 4102444800.5 },
    },
];

for (const { name, changes } of invalidClaimCases) {
    test(`JWT: rejects ${name}`, async () => {
        const payload = {
            ...validClaims,
            ...changes,
        };

        const token = jwt.sign(
            payload,
            process.env.JWT_ACCESS_SECRET,
            {
                algorithm: "HS256",
            }
        );

        const decoded = jwt.decode(token);

        assert.ok(decoded);

        // Confirm that the invalid claim was preserved
        // during token generation.
        for (const [key, value] of Object.entries(changes)) {
            assert.deepEqual(
                decoded[key],
                value,
                `Generated token must preserve invalid ${key}`
            );
        }

        const response = await request(app)
            .get(AUTH_ME_ENDPOINT)
            .set("Authorization", `Bearer ${token}`);

        assertRejectedToken(
            response,
            "Invalid or expired access token"
        );
    });
}
const lifetimePolicyCases = [
    {
        name: "future issued-at timestamp",
        createClaims: (now) => ({
            iat: now + 300,
            exp: now + 1200,
        }),
    },
    {
        name: "excessive token lifetime",
        createClaims: (now) => ({
            iat: now,
            exp: now + 3600,
        }),
    },
    {
        name: "expiration before issuance",
        createClaims: (now) => ({
            iat: now + 60,
            exp: now + 30,
        }),
    },
    {
        name: "expiration equal to issuance",
        createClaims: (now) => ({
            iat: now + 60,
            exp: now + 60,
        }),
    },
];

for (const { name, createClaims } of lifetimePolicyCases) {
    test(`JWT: rejects ${name}`, async () => {
        const now = Math.floor(Date.now() / 1000);

        const changes = createClaims(now);

        const token = jwt.sign(
            {
                ...validClaims,
                ...changes,
            },
            process.env.JWT_ACCESS_SECRET,
            {
                algorithm: "HS256",
            }
        );

        const decoded = jwt.decode(token);

        assert.ok(decoded);
        assert.equal(decoded.iat, changes.iat);
        assert.equal(decoded.exp, changes.exp);

        const response = await request(app)
            .get(AUTH_ME_ENDPOINT)
            .set("Authorization", `Bearer ${token}`);

        assertRejectedToken(
            response,
            "Invalid or expired access token"
        );
    });
}

const lifetimeBoundaryCases = [
    {
        name: "899-second token lifetime",
        lifetime: 899,
        futureOffset: 0,
        accepted: true,
    },
    {
        name: "900-second token lifetime",
        lifetime: 900,
        futureOffset: 0,
        accepted: true,
    },
    {
        name: "901-second token lifetime",
        lifetime: 901,
        futureOffset: 0,
        accepted: false,
    },
    {
        name: "4-second future issuance",
        lifetime: 900,
        futureOffset: 4,
        accepted: true,
    },
    {
        name: "5-second future issuance",
        lifetime: 900,
        futureOffset: 5,
        accepted: true,
    },
    {
        name: "6-second future issuance",
        lifetime: 900,
        futureOffset: 6,
        accepted: false,
    },
];

for (const boundary of lifetimeBoundaryCases) {
    test(`JWT boundary: ${boundary.name}`, (t) => {
        const fixedTime = Date.now();

        // Freeze time to prevent boundary timing failures.
        t.mock.method(Date, "now", () => fixedTime);

        const now = Math.floor(fixedTime / 1000);

        const issuedAt = now + boundary.futureOffset;

        const token = jwt.sign(
            {
                ...validClaims,
                iat: issuedAt,
                exp: issuedAt + boundary.lifetime,
            },
            process.env.JWT_ACCESS_SECRET,
            {
                algorithm: "HS256",
            }
        );

        const decoded = jwt.decode(token);

        assert.equal(
            decoded.exp - decoded.iat,
            boundary.lifetime
        );

        assert.equal(
            decoded.iat - now,
            boundary.futureOffset
        );

        if (boundary.accepted) {
            assert.doesNotThrow(() => {
                verifyAccessToken(token);
            });
        } else {
            assert.throws(
                () => verifyAccessToken(token),
                {
                    name: "JsonWebTokenError",
                }
            );
        }
    });
}

const issuerAudienceCases = [
    {
        name: "missing issuer",
        issuer: undefined,
        audience: "daetos-health-api",
    },
    {
        name: "incorrect issuer",
        issuer: "other-service",
        audience: "daetos-health-api",
    },
    {
        name: "missing audience",
        issuer: "daetos-health",
        audience: undefined,
    },
    {
        name: "incorrect audience",
        issuer: "daetos-health",
        audience: "other-api",
    },
];

for (const testCase of issuerAudienceCases) {
    test(`JWT: rejects ${testCase.name}`, async () => {
        const payload = { ...validClaims };

        delete payload.iss;
        delete payload.aud;

        if (testCase.issuer !== undefined) {
            payload.iss = testCase.issuer;
        }

        if (testCase.audience !== undefined) {
            payload.aud = testCase.audience;
        }

        const token = jwt.sign(
            payload,
            process.env.JWT_ACCESS_SECRET,
            {
                algorithm: "HS256",
            }
        );

        const decoded = jwt.decode(token);

        assert.equal(decoded.iss, testCase.issuer);
        assert.equal(decoded.aud, testCase.audience);

        const response = await request(app)
            .get(AUTH_ME_ENDPOINT)
            .set("Authorization", `Bearer ${token}`);

        assertRejectedToken(
            response,
            "Invalid or expired access token"
        );
    });
}

const authorizationHeaderCases = [
    {
        name: "standard Bearer scheme",
        createHeader: (token) => `Bearer ${token}`,
        expectedStatus: 200,
    },
    {
        name: "lowercase bearer scheme",
        createHeader: (token) => `bearer ${token}`,
        expectedStatus: 200,
    },
    {
        name: "uppercase BEARER scheme",
        createHeader: (token) => `BEARER ${token}`,
        expectedStatus: 200,
    },
    {
        name: "multiple spaces after Bearer scheme",
        createHeader: (token) => `Bearer  ${token}`,
        expectedStatus: 200,
    },
    {
        name: "additional content after access token",
        createHeader: (token) => `Bearer ${token} extra`,
        expectedStatus: 401,
    },
    {
        name: "comma-separated authorization values",
        createHeader: (token) => `Bearer ${token},other`,
        expectedStatus: 401,
    },
    {
        name: "multiple access tokens",
        createHeader: (token) => `Bearer ${token} ${token}`,
        expectedStatus: 401,
    },
    {
        name: "unsupported Basic scheme with valid token",
        createHeader: (token) => `Basic ${token}`,
        expectedStatus: 401,
    },
];

for (const testCase of authorizationHeaderCases) {
    test(`JWT header: ${testCase.name}`, async () => {
        const authorizationHeader =
            testCase.createHeader(validAccessToken);

        const response = await request(app)
            .get(AUTH_ME_ENDPOINT)
            .set("Authorization", authorizationHeader);

        assert.equal(
            response.status,
            testCase.expectedStatus
        );

        if (testCase.expectedStatus === 200) {
            assert.equal(response.body.success, true);

            assert.equal(
                response.body.user.id,
                validClaims.sub
            );

            assert.equal(
                response.body.user.tenantId,
                validClaims.tenantId
            );
        } else {
            assert.equal(response.body.success, false);
            assert.equal(response.body.user, undefined);
            assert.equal(response.body.accessToken, undefined);
            assert.equal(response.body.sessionId, undefined);
        }
    });
}

const sessionIdentityCases = [
    {
        name: "incorrect user identity",
        createChanges: () => ({
            sub: crypto.randomUUID(),
        }),
    },
    {
        name: "incorrect tenant identity",
        createChanges: () => ({
            tenantId: crypto.randomUUID(),
        }),
    },
    {
        name: "nonexistent session identity",
        createChanges: () => ({
            sessionId: crypto.randomUUID(),
        }),
    },
    {
        name: "completely unrelated identity",
        createChanges: () => ({
            sub: crypto.randomUUID(),
            tenantId: crypto.randomUUID(),
            sessionId: crypto.randomUUID(),
        }),
    },
];

for (const testCase of sessionIdentityCases) {
    test(`JWT session: rejects ${testCase.name}`, async () => {
        const changes = testCase.createChanges();

        const payload = {
            ...validClaims,
            ...changes,
        };

        const token = jwt.sign(
            payload,
            process.env.JWT_ACCESS_SECRET,
            {
                algorithm: "HS256",
            }
        );

        // Confirm cryptographic and claim validation succeeds.
        const verifiedClaims = verifyAccessToken(token);

        for (const [key, value] of Object.entries(changes)) {
            assert.equal(verifiedClaims[key], value);

            assert.notEqual(
                verifiedClaims[key],
                validClaims[key]
            );
        }

        // Database-backed authentication must reject it.
        const response = await request(app)
            .get(AUTH_ME_ENDPOINT)
            .set("Authorization", `Bearer ${token}`);

        assertRejectedToken(
            response,
            "Session is invalid or expired"
        );
    });
}