
const { z } = require("zod");

const optionalString = (max = 255) =>
    z.string().trim().max(max).optional().or(z.literal(""));

const phoneSchema = z
    .string()
    .trim()
    .regex(/^\+?[0-9]{10,15}$/, "Invalid phone number");

const patientRegistrationSchema = z.object({
    firstName: z.string().trim().min(2).max(100),

    middleName: optionalString(100),
    lastName: optionalString(100),

    phone: phoneSchema.optional().or(z.literal("")),
    alternatePhone: phoneSchema.optional().or(z.literal("")),

    email: z.string().trim().email().optional().or(z.literal("")),

    dateOfBirth: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD")
        .optional()
        .or(z.literal("")),

    gender: z.enum(["MALE", "FEMALE", "OTHER", "UNKNOWN"]).optional(),

    bloodGroup: z
        .enum(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"])
        .optional()
        .or(z.literal("")),

    addressLine1: optionalString(255),
    addressLine2: optionalString(255),
    city: optionalString(100),
    district: optionalString(100),
    state: optionalString(100),
    postalCode: optionalString(10),

    emergencyContactName: optionalString(150),
    emergencyContactPhone: phoneSchema.optional().or(z.literal("")),
});
const patientUpdateSchema = patientRegistrationSchema.partial();
const patientStatusSchema = z.object({
    status: z.enum(["ACTIVE", "INACTIVE"]),
});

// Patient listing, search and pagination
const patientSearchSchema = z.object({
    q: z.string().trim().max(100).optional().default(""),

    page: z.coerce.number().int().min(1).default(1),

    limit: z.coerce.number().int().min(1).max(100).default(10),
});

module.exports = {
    patientRegistrationSchema,
    patientUpdateSchema,
    patientSearchSchema,
    patientStatusSchema,
};
