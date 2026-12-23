require("./test-env");

const { verifyTestDatabase } = require("./verify-test-db");
const prisma = require("../../src/config/database");

const verifyTestPrisma = async () => {
    await verifyTestDatabase();

    const result = await prisma.$queryRaw`
        SELECT
            current_database() AS database_name,
            current_user AS database_user,
            session_user AS session_user,
            current_schema() AS schema_name,
            inet_server_port() AS server_port
    `;

    const identity = result[0];

    const isSafeDatabase =
        identity.database_name === "daetos_health_test" &&
        identity.database_user === "daetos_test_user" &&
        identity.session_user === "daetos_test_user" &&
        identity.schema_name === "public" &&
        Number(identity.server_port) === 5433;

    if (!isSafeDatabase) {
        throw new Error(
            "Unsafe Prisma database connection. Execution blocked."
        );
    }

    console.log("[TEST SAFETY] Prisma runtime identity verified");
    console.table(identity);

    return identity;
};

if (require.main === module) {
    verifyTestPrisma()
        .catch((error) => {
            console.error("[TEST SAFETY] Prisma verification failed");
            console.error(error.message);
            process.exitCode = 1;
        })
        .finally(async () => {
            await prisma.$disconnect();
        });
}

module.exports = {
    verifyTestPrisma,
};