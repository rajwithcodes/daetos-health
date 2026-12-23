const { test } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");

const {
    JWT_ACCESS_TOKEN_POLICY,
    validateJwtConfig,
} = require("../../src/config/jwt.config");

const createValidEnv = () => ({
    JWT_ACCESS_SECRET: crypto
        .randomBytes(64)
        .toString("hex"),

    JWT_ACCESS_EXPIRES_IN: "15m",
});

// Positive configuration test.
test("JWT config: accepts valid configuration", () => {
    const env = createValidEnv();

    const config = validateJwtConfig(env);

    assert.equal(
        config.accessSecret,
        env.JWT_ACCESS_SECRET
    );

    assert.equal(config.algorithm, "HS256");
    assert.equal(config.issuer, "daetos-health");
    assert.equal(config.audience, "daetos-health-api");
    assert.equal(config.expiresIn, "15m");
    assert.equal(config.maxLifetimeSeconds, 900);
    assert.equal(config.futureIatToleranceSeconds, 5);
});

// Configuration immutability tests.
test("JWT config: security policy is frozen", () => {
    assert.equal(
        Object.isFrozen(JWT_ACCESS_TOKEN_POLICY),
        true
    );
});

test("JWT config: validated configuration is frozen", () => {
    const config = validateJwtConfig(createValidEnv());

    assert.equal(Object.isFrozen(config), true);
});

// Invalid secret test cases.
const invalidSecretCases = [
    {
        name: "missing secret",
        value: undefined,
    },
    {
        name: "empty secret",
        value: "",
    },
    {
        name: "short secret",
        value: "short-secret",
    },
    {
        name: "127-character secret",
        value: "a".repeat(127),
    },
    {
        name: "129-character secret",
        value: "a".repeat(129),
    },
    {
        name: "non-hexadecimal secret",
        value: "z".repeat(128),
    },
    {
        name: "numeric secret",
        value: 123456,
    },
    {
        name: "null secret",
        value: null,
    },
    {
        name: "secret containing whitespace",
        value: "a".repeat(127) + " ",
    },
];

for (const testCase of invalidSecretCases) {
    test(`JWT config: rejects ${testCase.name}`, () => {
        const env = {
            ...createValidEnv(),
            JWT_ACCESS_SECRET: testCase.value,
        };

        assert.throws(
            () => validateJwtConfig(env),
            {
                message:
                    "JWT_ACCESS_SECRET must contain exactly 128 hexadecimal characters",
            }
        );
    });
}

// Invalid expiration test cases.
const invalidExpirationCases = [
    {
        name: "missing expiration",
        value: undefined,
    },
    {
        name: "empty expiration",
        value: "",
    },
    {
        name: "excessive expiration",
        value: "30m",
    },
    {
        name: "one-hour expiration",
        value: "1h",
    },
    {
        name: "shorter expiration",
        value: "5m",
    },
    {
        name: "invalid expiration format",
        value: "invalid",
    },
    {
        name: "numeric expiration",
        value: 900,
    },
    {
        name: "negative expiration",
        value: "-15m",
    },
    {
        name: "zero expiration",
        value: "0",
    },
    {
        name: "expiration containing whitespace",
        value: "15m ",
    },
];

for (const testCase of invalidExpirationCases) {
    test(`JWT config: rejects ${testCase.name}`, () => {
        const env = {
            ...createValidEnv(),
            JWT_ACCESS_EXPIRES_IN: testCase.value,
        };

        assert.throws(
            () => validateJwtConfig(env),
            {
                message:
                    "JWT_ACCESS_EXPIRES_IN must be 15m",
            }
        );
    });
}