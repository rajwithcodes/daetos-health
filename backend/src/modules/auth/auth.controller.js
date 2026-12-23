const authService = require("./auth.service");
const { loginSchema } = require("./auth.validation");
const prisma = require("../../config/database");

const isProduction = process.env.NODE_ENV === "production";

const refreshCookieOptions = {
    httpOnly: true,
    secure: isProduction,
    sameSite: "strict",
    path: "/api/auth",
    maxAge: 7 * 24 * 60 * 60 * 1000,
};

const setRefreshCookie = (res, token) => {
    res.cookie("refreshToken", token, refreshCookieOptions);
};

const clearRefreshCookie = (res) => {
    res.clearCookie("refreshToken", {
        httpOnly: true,
        secure: isProduction,
        sameSite: "strict",
        path: "/api/auth",
    });
};

// LOGIN
const login = async (req, res) => {
    try {
        const validation = loginSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid login input",
                errors: validation.error.flatten().fieldErrors,
            });
        }

        const result = await authService.login({
            ...validation.data,
            metadata: {
                ipAddress: req.ip,
                userAgent: req.get("user-agent"),
                deviceName: req.body.deviceName || null,
                deviceType: req.body.deviceType || null,
            },
        });

        setRefreshCookie(res, result.refreshToken);

        return res.status(200).json({
            success: true,
            message: "Login successful",
            accessToken: result.accessToken,
            user: result.user,
            sessionId: result.sessionId,
        });
    } catch (error) {
        if (error.message === "Invalid credentials") {
            return res.status(401).json({
                success: false,
                message: "Invalid credentials",
            });
        }

        console.error("Login error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to login",
        });
    }
};

// REFRESH ACCESS TOKEN
const refreshToken = async (req, res) => {
    try {
        const token = req.cookies?.refreshToken;

        const result = await authService.refreshSession(token);

        setRefreshCookie(res, result.refreshToken);

        return res.status(200).json({
            success: true,
            message: "Token refreshed successfully",
            accessToken: result.accessToken,
            user: result.user,
            sessionId: result.sessionId,
        });
    } catch (error) {
        clearRefreshCookie(res);

        return res.status(401).json({
            success: false,
            message: "Invalid or expired session",
        });
    }
};

// LOGOUT
const logout = async (req, res) => {
    try {
        await prisma.session.updateMany({
            where: {
                id: req.auth.sessionId,
                userId: req.auth.userId,
                status: "ACTIVE",
            },
            data: {
                status: "REVOKED",
                revokedAt: new Date(),
            },
        });

        clearRefreshCookie(res);

        return res.status(200).json({
            success: true,
            message: "Logout successful",
        });
    } catch (error) {
        console.error("Logout error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to logout",
        });
    }
};

// CURRENT USER
const getMe = async (req, res) => {
    try {
        const user = await prisma.user.findUnique({
            where: {
                id: req.auth.userId,
            },
            select: {
                id: true,
                tenantId: true,
                name: true,
                email: true,
                phone: true,
                status: true,
                userRoles: {
                    select: {
                        hospitalId: true,
                        role: {
                            select: {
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

        if (!user || user.status !== "ACTIVE") {
            return res.status(401).json({
                success: false,
                message: "User account is not active",
            });
        }

        return res.status(200).json({
            success: true,
            user,
        });
    } catch (error) {
        console.error("Get current user error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch user",
        });
    }
};

module.exports = {
    login,
    refreshToken,
    logout,
    getMe,
};