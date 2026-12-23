require("dotenv").config();

const { validateJwtConfig } = require("./config/jwt.config");

const PORT = process.env.PORT || 5000;

async function startServer() {
    // Validate security configuration before initializing the application.
    try {
        validateJwtConfig();

        console.log("JWT security configuration validated successfully");
    } catch (error) {
        console.error("JWT configuration validation failed:", error.message);

        process.exit(1);
    }

    try {
        const prisma = require("./config/database");
        const app = require("./app");

        await prisma.$connect();

        console.log("PostgreSQL connected successfully");

        app.listen(PORT, () => {
            console.log(`Daetos Health API running on port ${PORT}`);
        });
    } catch (error) {
        console.error("Application startup failed:", error.message);

        process.exit(1);
    }
}

startServer();