const JWT_ACCESS_TOKEN_POLICY = Object.freeze({
    algorithm: "HS256",
    issuer: "daetos-health",
    audience: "daetos-health-api",
    expiresIn: "15m",
    maxLifetimeSeconds: 15 * 60,
    futureIatToleranceSeconds: 5,
});

const JWT_SECRET_REGEX = /^[a-fA-F0-9]{128}$/;

const validateJwtConfig = (env = process.env) => {
    const accessSecret = env.JWT_ACCESS_SECRET;

    const accessExpiresIn = env.JWT_ACCESS_EXPIRES_IN;

    if (
        typeof accessSecret !== "string" ||
        !JWT_SECRET_REGEX.test(accessSecret)
    ) {
        throw new Error(
            "JWT_ACCESS_SECRET must contain exactly 128 hexadecimal characters"
        );
    }

    if (
        accessExpiresIn !== JWT_ACCESS_TOKEN_POLICY.expiresIn
    ) {
        throw new Error(
            "JWT_ACCESS_EXPIRES_IN must be 15m"
        );
    }

    return Object.freeze({
        accessSecret,
        ...JWT_ACCESS_TOKEN_POLICY,
    });
};

module.exports = {
    JWT_ACCESS_TOKEN_POLICY,
    validateJwtConfig,
};