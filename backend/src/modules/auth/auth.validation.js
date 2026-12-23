const { z } = require("zod");

const loginSchema = z.object({
    tenantSlug: z.string().trim().min(1, "Tenant is required"),
    identifier: z.string().trim().min(1, "Email or phone is required"),
    password: z.string().min(1, "Password is required"),
});

module.exports = {
    loginSchema,
};