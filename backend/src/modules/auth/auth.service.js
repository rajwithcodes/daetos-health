const prisma = require("../../config/database");
const {
    comparePassword,
    DUMMY_PASSWORD_HASH,
} = require("../../utils/password");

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

    // Perform bcrypt comparison even when the user does not
    // exist or is inactive to mitigate timing-based enumeration.
    const isActiveUser = Boolean(
        user && user.status === "ACTIVE"
    );

    const passwordHash = isActiveUser
        ? user.passwordHash
        : DUMMY_PASSWORD_HASH;

    const passwordMatches = await comparePassword(
        password,
        passwordHash
    );

    // Never authenticate an unknown or inactive user,
    // regardless of the password comparison result.
    if (!isActiveUser || !passwordMatches) {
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

const findConsumedRefreshToken = async (tokenHash) => {
    return prisma.refreshTokenHistory.findUnique({
        where: {
            tokenHash,
        },
        select: {
            id: true,
            sessionId: true,
            consumedAt: true,
        },
    });
};

const revokeCompromisedSession = async (sessionId) => {
    return prisma.$transaction(async (tx) => {
        const now = new Date();

        // 1. Find the affected session.
        const session = await tx.session.findUnique({
            where: {
                id: sessionId,
            },
            select: {
                id: true,
                userId: true,
                user: {
                    select: {
                        tenantId: true,
                    },
                },
            },
        });

        if (!session) {
            return false;
        }

        // 2. Revoke only an active, unexpired session.
        const result = await tx.session.updateMany({
            where: {
                id: session.id,
                status: "ACTIVE",
                expiresAt: {
                    gt: now,
                },
            },
            data: {
                status: "REVOKED",
                revokedAt: now,
            },
        });

        if (result.count !== 1) {
            return false;
        }

        // 3. Record the security incident.
        await tx.auditLog.create({
            data: {
                userId: session.userId,
                action: "REFRESH_TOKEN_REPLAY_DETECTED",
                entityType: "SESSION",
                entityId: session.id,
                metadata: {
                    tenantId: session.user.tenantId,
                    reason: "CONSUMED_REFRESH_TOKEN_REUSED",
                    previousStatus: "ACTIVE",
                    newStatus: "REVOKED",
                    revokedAt: now.toISOString(),
                    userAttribution: "SESSION_OWNER",
                },
            },
        });

        // 4. Commit revocation and audit log together.
        return true;
    });
};

const rejectConsumedRefreshToken = async (tokenHash) => {
    const consumedToken =
        await findConsumedRefreshToken(tokenHash);

    if (!consumedToken) {
        return;
    }

    await revokeCompromisedSession(
        consumedToken.sessionId
    );

    throw new Error("Refresh token replay detected");
};


const refreshSession = async (refreshToken) => {
    // 1. Validate refresh token format.
    if (
        typeof refreshToken !== "string" ||
        !/^[a-f0-9]{128}$/.test(refreshToken)
    ) {
        throw new Error("Invalid or expired session");
    }

    // 2. Hash incoming refresh token.
    const oldHash = hashRefreshToken(refreshToken);

    // 3. Find associated session.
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

    // 4. Detect consumed refresh token.
    if (!session) {
        await rejectConsumedRefreshToken(oldHash);

        throw new Error("Invalid or expired session");
    }

    // 5. Validate session, user and tenant status.
    if (
        session.status !== "ACTIVE" ||
        session.expiresAt <= new Date() ||
        session.user.status !== "ACTIVE" ||
        session.user.tenant.status !== "ACTIVE"
    ) {
        throw new Error("Invalid or expired session");
    }

    // 6. Generate replacement refresh token.
    const newRefreshToken = generateRefreshToken();

    const newRefreshTokenHash = hashRefreshToken(
        newRefreshToken
    );

    // 7. Atomic refresh token rotation.
    const rotationSuccessful = await prisma.$transaction(
        async (tx) => {
            const now = new Date();

            const newExpiresAt = new Date(
                now.getTime() +
                SESSION_DURATION_DAYS * 24 * 60 * 60 * 1000
            );

            const result = await tx.session.updateMany({
                where: {
                    id: session.id,
                    refreshTokenHash: oldHash,
                    status: "ACTIVE",
                    expiresAt: {
                        gt: now,
                    },
                    user: {
                        status: "ACTIVE",
                        tenant: {
                            status: "ACTIVE",
                        },
                    },
                },
                data: {
                    refreshTokenHash: newRefreshTokenHash,
                    expiresAt: newExpiresAt,
                },
            });

            if (result.count !== 1) {
                return false;
            }

            await tx.refreshTokenHistory.create({
                data: {
                    sessionId: session.id,
                    tokenHash: oldHash,
                    consumedAt: now,
                },
            });

            return true;
        }
    );

    // 8. Detect concurrent refresh token reuse.
    if (!rotationSuccessful) {
        await rejectConsumedRefreshToken(oldHash);

        throw new Error("Invalid or expired session");
    }

    // 9. Generate access token after successful commit.
    const accessToken = createAccessToken(
        session.user,
        session.id
    );

    const safeUser = await getUserWithRoles(
        session.user.id
    );

    // 10. Return refreshed authentication credentials.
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