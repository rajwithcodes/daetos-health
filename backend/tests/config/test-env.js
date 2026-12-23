const path = require("node:path");
const dotenv = require("dotenv");

const envPath = path.resolve(__dirname, "../../.env.test");

const result = dotenv.config({
    path: envPath,
    override: true,
    quiet: true,
});

if (result.error) {
    throw new Error("Unable to load .env.test file");
}

if (result.parsed.NODE_ENV !== "test") {
    throw new Error("Test environment must use NODE_ENV=test");
}
// Require an explicitly configured JWT test secret.
const testJwtSecret = result.parsed.JWT_ACCESS_SECRET;

if (
    typeof testJwtSecret !== "string" ||
    !/^[a-fA-F0-9]{128}$/.test(testJwtSecret)
) {
    throw new Error(
        "Test JWT secret must contain 128 hexadecimal characters"
    );
}

// Require an explicit and consistent token expiration.
if (result.parsed.JWT_ACCESS_EXPIRES_IN !== "15m") {
    throw new Error(
        "Test JWT access token expiration must be 15m"
    );
}

// Prevent inherited environment values from being used.
if (process.env.JWT_ACCESS_SECRET !== testJwtSecret) {
    throw new Error(
        "JWT test secret environment mismatch"
    );
}

console.log("[TEST SAFETY] JWT configuration validated");

const databaseUrl = result.parsed.DATABASE_URL;

if (!databaseUrl) {
    throw new Error("Test DATABASE_URL is missing");
}

let parsedUrl;

try {
    parsedUrl = new URL(databaseUrl);
} catch {
    throw new Error("Invalid test DATABASE_URL");
}

const allowedDatabase = {
    protocol: "postgresql:",
    hostname: "localhost",
    port: "5433",
    database: "/daetos_health_test",
    username: "daetos_test_user",
};

const isSafeDatabase =
    parsedUrl.protocol === allowedDatabase.protocol &&
    parsedUrl.hostname === allowedDatabase.hostname &&
    parsedUrl.port === allowedDatabase.port &&
    parsedUrl.pathname === allowedDatabase.database &&
    parsedUrl.username === allowedDatabase.username;

if (!isSafeDatabase) {
    throw new Error(
        "Unsafe database configuration. Test execution blocked."
    );
}

console.log("[TEST SAFETY] Environment validation passed");
console.log("[TEST SAFETY] Database: daetos_health_test");

module.exports = {
    databaseUrl,
};