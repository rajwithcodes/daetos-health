const prisma = require("../config/database");

const authorize = (permissionKey) => {
    return async (req, res, next) => {
        try {
            if (!req.auth?.userId || !req.auth?.tenantId) {
                return res.status(401).json({
                    success: false,
                    message: "Authentication required",
                });
            }

            // Hospital-specific routes should use:
            // /api/hospitals/:hospitalId/...
            const hospitalId = req.params.hospitalId || null;

            // Validate hospital belongs to the logged-in tenant.
            if (hospitalId) {
                const hospital = await prisma.hospital.findFirst({
                    where: {
                        id: hospitalId,
                        tenantId: req.auth.tenantId,
                        isActive: true,
                    },
                    select: {
                        id: true,
                    },
                });

                if (!hospital) {
                    return res.status(403).json({
                        success: false,
                        message: "Hospital access denied",
                    });
                }
            }

            const userRole = await prisma.userRole.findFirst({
                where: {
                    userId: req.auth.userId,
                    OR: hospitalId
                        ? [
                            { hospitalId },
                            { hospitalId: null },
                        ]
                        : [{ hospitalId: null }],
                    role: {
                        rolePermissions: {
                            some: {
                                permission: {
                                    key: permissionKey,
                                },
                            },
                        },
                    },
                },
                select: {
                    id: true,
                },
            });

            if (!userRole) {
                return res.status(403).json({
                    success: false,
                    message: "You do not have permission to perform this action",
                });
            }

            next();
        } catch (error) {
            console.error("Authorization error:", error);

            return res.status(500).json({
                success: false,
                message: "Unable to verify permissions",
            });
        }
    };
};

module.exports = authorize;