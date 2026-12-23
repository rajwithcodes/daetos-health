const path = require("node:path");
const { spawnSync } = require("node:child_process");

const { databaseUrl } = require("../config/test-env");

const {
    verifyTestDatabase,
} = require("../config/verify-test-db");

const seedTestRBAC = async () => {
    await verifyTestDatabase();

    const backendRoot = path.resolve(__dirname, "../..");

    const seedFile = path.join(
        backendRoot,
        "prisma",
        "seed.js"
    );

    console.log("[TEST SEED] Starting RBAC seeding");

    const result = spawnSync(
        process.execPath,
        [seedFile],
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
        throw new Error("Test RBAC seeding failed");
    }

    console.log("[TEST SEED] RBAC seeding completed");
};

seedTestRBAC().catch((error) => {
    console.error("[TEST SEED]", error.message);
    process.exitCode = 1;
});