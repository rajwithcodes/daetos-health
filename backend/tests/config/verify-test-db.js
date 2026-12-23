const { databaseUrl } = require("./test-env");
const { Client } = require("pg");

const verifyTestDatabase = async () => {
    const client = new Client({
        connectionString: databaseUrl,
        connectionTimeoutMillis: 5000,
    });

    try {
        await client.connect();

        const result = await client.query(`
            SELECT
                current_database() AS database_name,
                current_user AS database_user,
                session_user AS session_user,
                current_schema() AS schema_name,
                inet_server_port() AS server_port;
        `);

        const identity = result.rows[0];

        const isSafeDatabase =
            identity.database_name === "daetos_health_test" &&
            identity.database_user === "daetos_test_user" &&
            identity.session_user === "daetos_test_user" &&
            identity.schema_name === "public" &&
            Number(identity.server_port) === 5433;

        if (!isSafeDatabase) {
            throw new Error(
                "Unsafe PostgreSQL database identity. Execution blocked."
            );
        }

        console.log("[TEST SAFETY] Database identity verified");
        console.table(identity);

        return identity;
    } finally {
        await client.end();
    }
};

if (require.main === module) {
    verifyTestDatabase().catch((error) => {
        console.error("[TEST SAFETY] Database verification failed");

        console.error({
            name: error.name,
            code: error.code || "UNKNOWN",
            message: error.message,
        });

        process.exitCode = 1;
    });
}

module.exports = {
    verifyTestDatabase,
};