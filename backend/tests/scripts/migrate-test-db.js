const path = require("node:path");
const { spawnSync } = require("node:child_process");

const { databaseUrl } = require("../config/test-env");
const {
    verifyTestDatabase,
} = require("../config/verify-test-db");

const migrateTestDatabase = async () => {
    await verifyTestDatabase();

    console.log("[TEST MIGRATION] Starting Prisma migrations");

    const backendRoot = path.resolve(__dirname, "../..");

    const prismaCli = require.resolve("prisma/build/index.js");

    const result = spawnSync(
        process.execPath,
        [prismaCli, "migrate", "deploy"],
        {
            cwd: backendRoot,
            stdio: "inherit",
            env: {
                ...process.env,
                NODE_ENV: "test",
                DATABASE_URL: databaseUrl,
            },
        }
    );

    if (result.error || result.status !== 0) {
        throw new Error("Test database migration failed");
    }

    console.log("[TEST MIGRATION] Migrations applied successfully");
};

migrateTestDatabase().catch((error) => {
    console.error("[TEST MIGRATION]", error.message);
    process.exitCode = 1;
});