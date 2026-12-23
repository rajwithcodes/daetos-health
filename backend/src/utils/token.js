const jwt = require("jsonwebtoken");
const crypto = require("crypto");

const {
    JWT_ACCESS_TOKEN_POLICY,
    validateJwtConfig,
} = require("../config/jwt.config");

const {
    maxLifetimeSeconds: MAX_ACCESS_TOKEN_LIFETIME_SECONDS,
    futureIatToleranceSeconds: MAX_FUTURE_IAT_TOLERANCE_SECONDS,
} = JWT_ACCESS_TOKEN_POLICY;
const UUID_REGEX =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const isValidUUID = (value) => {
    return (
        typeof value === "string" &&
        UUID_REGEX.test(value)
    );
};

const validateAccessTokenClaims = (payload) => {
    if (
        !payload ||
        typeof payload !== "object" ||
        Array.isArray(payload)
    ) {
        throw new jwt.JsonWebTokenError(
            "Invalid access token payload"
        );
    }

    // Mandatory identity claims.
    if (!isValidUUID(payload.sub)) {
        throw new jwt.JsonWebTokenError(
            "Invalid or missing subject claim"
        );
    }

    if (!isValidUUID(payload.tenantId)) {
        throw new jwt.JsonWebTokenError(
            "Invalid or missing tenantId claim"
        );
    }

    if (!isValidUUID(payload.sessionId)) {
        throw new jwt.JsonWebTokenError(
            "Invalid or missing sessionId claim"
        );
    }

    // Mandatory time-based claims.
    if (
        !Number.isSafeInteger(payload.iat) ||
        payload.iat <= 0
    ) {
        throw new jwt.JsonWebTokenError(
            "Invalid or missing issued-at claim"
        );
    }

    if (
        !Number.isSafeInteger(payload.exp) ||
        payload.exp <= 0
    ) {
        throw new jwt.JsonWebTokenError(
            "Invalid or missing expiration claim"
        );
    }

    // Expiration must be strictly after issuance.
    if (payload.exp <= payload.iat) {
        throw new jwt.JsonWebTokenError(
            "Invalid access token lifetime"
        );
    }

    const currentTimestamp = Math.floor(Date.now() / 1000);

    // Reject tokens issued too far in the future.
    if (
        payload.iat >
        currentTimestamp + MAX_FUTURE_IAT_TOLERANCE_SECONDS
    ) {
        throw new jwt.JsonWebTokenError(
            "Access token issued in the future"
        );
    }

    // Enforce maximum permitted access token lifetime.
    const tokenLifetime = payload.exp - payload.iat;

    if (tokenLifetime > MAX_ACCESS_TOKEN_LIFETIME_SECONDS) {
        throw new jwt.JsonWebTokenError(
            "Access token lifetime exceeds allowed limit"
        );
    }

    return payload;

    return payload;
};

const generateAccessToken = (payload) => {
    const config = validateJwtConfig();

    return jwt.sign(
        payload,
        config.accessSecret,
        {
            algorithm: config.algorithm,
            issuer: config.issuer,
            audience: config.audience,
            expiresIn: config.expiresIn,
        }
    );
};

const generateRefreshToken = () => {
    return crypto.randomBytes(64).toString("hex");
};

const hashRefreshToken = (token) => {
    return crypto
        .createHash("sha256")
        .update(token)
        .digest("hex");
};

const verifyAccessToken = (token) => {
    const config = validateJwtConfig();

    const decoded = jwt.verify(
        token,
        config.accessSecret,
        {
            algorithms: [config.algorithm],
            issuer: config.issuer,
            audience: config.audience,
        }
    );

    return validateAccessTokenClaims(decoded);
};

module.exports = {
    generateAccessToken,
    generateRefreshToken,
    hashRefreshToken,
    verifyAccessToken,
};