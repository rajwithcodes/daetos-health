const prisma = require("../config/database");
const { verifyAccessToken } = require("../utils/token");

const authenticate = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                message: "Authentication required",
            });
        }

        const token = authHeader.split(" ")[1];

        if (!token) {
            return res.status(401).json({
                success: false,
                message: "Invalid access token",
            });
        }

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