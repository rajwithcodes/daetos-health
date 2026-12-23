const { test } = require("node:test");
const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const crypto = require("node:crypto");
const path = require("node:path");

const backendDirectory = path.resolve(__dirname, "../..");

const createValidEnv = () => ({
    ...process.env,

    NODE_ENV: "test",

    JWT_ACCESS_SECRET: crypto
        .randomBytes(64)
        .toString("hex"),

    JWT_ACCESS_EXPIRES_IN: "15m",

    // Prevent accidental connection to an actual database.
    DATABASE_URL:
        "postgresql://invalid:invalid@127.0.0.1:1/blocked",

    PORT: "0",
});

const invalidStartupCases = [
    {
        name: "empty JWT secret",
        changes: {
            JWT_ACCESS_SECRET: "",
        },
        expectedError: "JWT_ACCESS_SECRET",
    },
    {
        name: "short JWT secret",
        changes: {
            JWT_ACCESS_SECRET: "weak-secret",
        },
        expectedError: "JWT_ACCESS_SECRET",
    },
    {
        name: "invalid hexadecimal JWT secret",
        changes: {
            JWT_ACCESS_SECRET: "z".repeat(128),
        },
        expectedError: "JWT_ACCESS_SECRET",
    },
    {
        name: "excessive token expiration",
        changes: {
            JWT_ACCESS_EXPIRES_IN: "30m",
        },
        expectedError: "JWT_ACCESS_EXPIRES_IN",
    },
    {
        name: "empty token expiration",
        changes: {
            JWT_ACCESS_EXPIRES_IN: "",
        },
        expectedError: "JWT_ACCESS_EXPIRES_IN",
    },
    {
        name: "invalid token expiration format",
        changes: {
            JWT_ACCESS_EXPIRES_IN: "invalid",
        },
        expectedError: "JWT_ACCESS_EXPIRES_IN",
    },
];

for (const testCase of invalidStartupCases) {
    test(`JWT startup: rejects ${testCase.name}`, () => {
        const result = spawnSync(
            process.execPath,
            ["src/server.js"],
            {
                cwd: backendDirectory,
                env: {
                    ...createValidEnv(),
                    ...testCase.changes,
                },
                encoding: "utf8",
                timeout: 5000,
                windowsHide: true,
            }
        );

        assert.ifError(result.error);

        const output =
            (result.stdout || "") +
            (result.stderr || "");

        assert.equal(result.signal, null);

        assert.equal(
            result.status,
            1,
            "Invalid configuration must terminate the process"
        );

        assert.ok(
            output.includes(
                "JWT configuration validation failed:"
            )
        );

        assert.ok(
            output.includes(testCase.expectedError)
        );

        assert.equal(
            output.includes(
                "JWT security configuration validated successfully"
            ),
            false
        );

        assert.equal(
            output.includes(
                "PostgreSQL connected successfully"
            ),
            false
        );

        assert.equal(
            output.includes("Application startup failed:"),
            false
        );

        assert.equal(
            output.includes("Daetos Health API running"),
            false
        );
    });
}