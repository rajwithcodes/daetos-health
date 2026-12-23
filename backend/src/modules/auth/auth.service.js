const prisma = require("../../config/database");
const { comparePassword } = require("../../utils/password");

const {
    generateAccessToken,
    generateRefreshToken,
    hashRefreshToken,
} = require("../../utils/token");

const SESSION_DURATION_DAYS = 7;

const getUserWithRoles = async (userId) => {
    return prisma.user.findUnique({
        where: { id: userId },
        select: {
            id: true,
            tenantId: true,
            name: true,
            email: true,
            phone: true,
            status: true,
            tenant: {
                select: {
                    id: true,
                    name: true,
                    slug: true,
                    status: true,
                },
            },
            userRoles: {
                select: {
                    id: true,
                    hospitalId: true,
                    role: {
                        select: {
                            id: true,
                            name: true,
                        },
                    },
                    hospital: {
                        select: {
                            id: true,
                            name: true,
                            code: true,
                        },
                    },
                },
            },
        },
    });
};

const createAccessToken = (user, sessionId) => {
    return generateAccessToken({
        sub: user.id,
        tenantId: user.tenantId,
        sessionId,
    });
};

const login = async ({ tenantSlug, identifier, password, metadata = {} }) => {
    const normalizedIdentifier = identifier.trim().toLowerCase();

    const user = await prisma.user.findFirst({
        where: {
            tenant: {
                slug: tenantSlug,
                status: "ACTIVE",
            },
            OR: [
                { email: normalizedIdentifier },
                { phone: identifier.trim() },
            ],
        },
    });

    // Same error for unknown user and wrong password.
    if (!user || user.status !== "ACTIVE") {
        throw new Error("Invalid credentials");
    }

    const passwordMatches = await comparePassword(
        password,
        user.passwordHash
    );

    if (!passwordMatches) {
        throw new Error("Invalid credentials");
    }

    const refreshToken = generateRefreshToken();
    const refreshTokenHash = hashRefreshToken(refreshToken);

    const expiresAt = new Date(
        Date.now() + SESSION_DURATION_DAYS * 24 * 60 * 60 * 1000
    );

    const session = await prisma.session.create({
        data: {
            userId: user.id,
            refreshTokenHash,
            deviceName: metadata.deviceName || null,
            deviceType: metadata.deviceType || null,
            ipAddress: metadata.ipAddress || null,
            userAgent: metadata.userAgent || null,
            expiresAt,
        },
    });

    const accessToken = createAccessToken(user, session.id);
    const safeUser = await getUserWithRoles(user.id);

    return {
        accessToken,
        refreshToken,
        user: safeUser,
        sessionId: session.id,
    };
};

const refreshSession = async (refreshToken) => {
    if (!refreshToken) {
        throw new Error("Refresh token is required");
    }

    const oldHash = hashRefreshToken(refreshToken);

    const session = await prisma.session.findUnique({
        where: {
            refreshTokenHash: oldHash,
        },
        include: {
            user: {
                include: {
                    tenant: true,
                },
            },
        },
    });

    if (
        !session ||
        session.status !== "ACTIVE" ||
        session.expiresAt <= new Date() ||
        session.user.status !== "ACTIVE" ||
        session.user.tenant.status !== "ACTIVE"
    ) {
        throw new Error("Invalid or expired session");
    }

    const newRefreshToken = generateRefreshToken();
    const newRefreshTokenHash = hashRefreshToken(newRefreshToken);

    const newExpiresAt = new Date(
        Date.now() + SESSION_DURATION_DAYS * 24 * 60 * 60 * 1000
    );

    // Conditional update prevents reuse of an already-rotated token.
    const result = await prisma.session.updateMany({
        where: {
            id: session.id,
            refreshTokenHash: oldHash,
            status: "ACTIVE",
            expiresAt: {
                gt: new Date(),
            },
        },
        data: {
            refreshTokenHash: newRefreshTokenHash,
            expiresAt: newExpiresAt,
        },
    });

    if (result.count !== 1) {
        throw new Error("Session expired or refresh token already used");
    }

    const accessToken = createAccessToken(session.user, session.id);
    const safeUser = await getUserWithRoles(session.user.id);

    return {
        accessToken,
        refreshToken: newRefreshToken,
        user: safeUser,
        sessionId: session.id,
    };
};

module.exports = {
    login,
    refreshSession,
};