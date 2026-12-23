const prisma = require("../config/database");
const { verifyAccessToken } = require("../utils/token");

const authenticate = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        // Authorization header must be a string.
        if (typeof authHeader !== "string") {
            return res.status(401).json({
                success: false,
                message: "Authentication required",
            });
        }

        // Validate the complete Bearer authorization header.
        const bearerMatch = /^Bearer +([^\s,]+)$/i.exec(authHeader);

        if (!bearerMatch) {
            return res.status(401).json({
                success: false,
                message: "Authentication required",
            });
        }

        // Extract the single access token.
        const token = bearerMatch[1];

        const decoded = verifyAccessToken(token);

        const session = await prisma.session.findFirst({
            where: {
                id: decoded.sessionId,
                userId: decoded.sub,
                status: "ACTIVE",
                expiresAt: {
                    gt: new Date(),
                },
                user: {
                    status: "ACTIVE",
                    tenant: {
                        status: "ACTIVE",
                    },
                },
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

        if (!session || session.user.tenantId !== decoded.tenantId) {
            return res.status(401).json({
                success: false,
                message: "Session is invalid or expired",
            });
        }

        req.auth = {
            userId: decoded.sub,
            tenantId: decoded.tenantId,
            sessionId: decoded.sessionId,
        };

        next();
    } catch (error) {
        return res.status(401).json({
            success: false,
            message: "Invalid or expired access token",
        });
    }
};

module.exports = authenticate;