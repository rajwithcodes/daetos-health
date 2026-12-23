
const prisma = require("../../config/database");

const generateUHIDPrefix = (tenantSlug) => {
    return tenantSlug
        .split("-")
        .map((word) => word[0])
        .join("")
        .toUpperCase();
};

const cleanValue = (value) => {
    if (typeof value !== "string") return value ?? null;

    const trimmed = value.trim();
    return trimmed === "" ? null : trimmed;
};

// Register new patient
const registerPatient = async ({
    tenantId,
    hospitalId,
    userId,
    ipAddress,
    patientData,
}) => {
    return prisma.$transaction(async (tx) => {

        // 1. Verify hospital belongs to tenant
        const hospital = await tx.hospital.findFirst({
            where: {
                id: hospitalId,
                tenantId,
                isActive: true,
            },
            select: {
                id: true,
                tenant: {
                    select: {
                        slug: true,
                    },
                },
            },
        });

        if (!hospital) {
            throw new Error("Hospital not found or inactive");
        }

        // 2. Atomically allocate next patient sequence
        const sequence = await tx.patientSequence.upsert({
            where: {
                tenantId,
            },
            update: {
                nextValue: {
                    increment: 1,
                },
            },
            create: {
                tenantId,
                nextValue: 1,
            },
        });

        // 3. Generate UHID
        const prefix = generateUHIDPrefix(hospital.tenant.slug);

        const uhid = `${prefix}-${String(sequence.nextValue).padStart(6, "0")}`;

        // 4. Prepare patient data
        const data = {
            tenantId,
            uhid,

            firstName: patientData.firstName.trim(),
            middleName: cleanValue(patientData.middleName),
            lastName: cleanValue(patientData.lastName),

            phone: cleanValue(patientData.phone),
            alternatePhone: cleanValue(patientData.alternatePhone),
            email: cleanValue(patientData.email)?.toLowerCase() || null,

            dateOfBirth: patientData.dateOfBirth
                ? new Date(`${patientData.dateOfBirth}T00:00:00.000Z`)
                : null,

            gender: patientData.gender || "UNKNOWN",
            bloodGroup: cleanValue(patientData.bloodGroup),

            addressLine1: cleanValue(patientData.addressLine1),
            addressLine2: cleanValue(patientData.addressLine2),
            city: cleanValue(patientData.city),
            district: cleanValue(patientData.district),
            state: cleanValue(patientData.state),
            postalCode: cleanValue(patientData.postalCode),

            emergencyContactName: cleanValue(
                patientData.emergencyContactName
            ),
            emergencyContactPhone: cleanValue(
                patientData.emergencyContactPhone
            ),
        };

        // 5. Create patient
        const patient = await tx.patient.create({
            data,
        });

        // 6. Create audit log
        await tx.auditLog.create({
            data: {
                userId,
                action: "PATIENT_CREATED",
                entityType: "PATIENT",
                entityId: patient.id,
                ipAddress: ipAddress || null,
                metadata: {
                    uhid: patient.uhid,
                    hospitalId,
                },
            },
        });

        return patient;
    });
};

// Get patients with optional search and pagination
const getPatients = async ({
    tenantId,
    query = "",
    page = 1,
    limit = 10,
}) => {
    const skip = (page - 1) * limit;

    const where = {
        tenantId,
        status: "ACTIVE",
    };

    // Optional search filter
    if (query.trim()) {
        const searchTerm = query.trim();

        where.OR = [
            {
                uhid: {
                    equals: searchTerm.toUpperCase(),
                },
            },
            {
                phone: {
                    contains: searchTerm,
                },
            },
            {
                firstName: {
                    contains: searchTerm,
                    mode: "insensitive",
                },
            },
            {
                middleName: {
                    contains: searchTerm,
                    mode: "insensitive",
                },
            },
            {
                lastName: {
                    contains: searchTerm,
                    mode: "insensitive",
                },
            },
        ];
    }

    // Fetch patients and total count
    const [patients, totalRecords] = await prisma.$transaction([
        prisma.patient.findMany({
            where,
            select: {
                id: true,
                uhid: true,
                firstName: true,
                middleName: true,
                lastName: true,
                phone: true,
                gender: true,
                dateOfBirth: true,
                bloodGroup: true,
                status: true,
                createdAt: true,
            },
            orderBy: [
                { createdAt: "desc" },
                { id: "desc" },
            ],
            skip,
            take: limit,
        }),

        prisma.patient.count({
            where,
        }),
    ]);

    const totalPages = Math.ceil(totalRecords / limit);

    return {
        patients,
        pagination: {
            currentPage: page,
            limit,
            totalRecords,
            totalPages,
            hasNextPage: page < totalPages,
            hasPreviousPage: page > 1,
        },
    };
};
// Get patient details by ID
const getPatientById = async ({ tenantId, patientId }) => {
    const patient = await prisma.patient.findFirst({
        where: {
            id: patientId,
            tenantId,
        },
    });

    if (!patient) {
        throw new Error("Patient not found");
    }

    return patient;
};
// Update patient details

const updatePatient = async ({
    tenantId,
    hospitalId,
    patientId,
    userId,
    ipAddress,
    patientData,
}) => {
    return prisma.$transaction(async (tx) => {

        // 1. Verify patient belongs to tenant
        const existingPatient = await tx.patient.findFirst({
            where: {
                id: patientId,
                tenantId,
            },
        });

        if (!existingPatient) {
            throw new Error("Patient not found");
        }

        // 2. Prepare update data
        const data = {};

        Object.keys(patientData).forEach((key) => {
            if (key === "dateOfBirth") {
                data.dateOfBirth = patientData.dateOfBirth
                    ? new Date(`${patientData.dateOfBirth}T00:00:00.000Z`)
                    : null;
            } else if (typeof patientData[key] === "string") {
                data[key] = cleanValue(patientData[key]);
            } else {
                data[key] = patientData[key];
            }
        });

        if (data.email) {
            data.email = data.email.toLowerCase();
        }

        // 3. Detect actual changes
        const changedFields = [];

        Object.keys(data).forEach((key) => {
            const oldValue = existingPatient[key];
            const newValue = data[key];

            const normalizedOldValue =
                oldValue instanceof Date
                    ? oldValue.toISOString()
                    : oldValue;

            const normalizedNewValue =
                newValue instanceof Date
                    ? newValue.toISOString()
                    : newValue;

            if (normalizedOldValue !== normalizedNewValue) {
                changedFields.push(key);
            }
        });

        // 4. Skip unnecessary database update
        if (changedFields.length === 0) {
            return existingPatient;
        }

        // 5. Update patient
        const updatedPatient = await tx.patient.update({
            where: {
                id: patientId,
                tenantId,
            },
            data,
        });

        // 6. Create audit log
        await tx.auditLog.create({
            data: {
                userId,
                action: "PATIENT_UPDATED",
                entityType: "PATIENT",
                entityId: patientId,
                ipAddress: ipAddress || null,
                metadata: {
                    tenantId,
                    hospitalId,
                    uhid: updatedPatient.uhid,
                    changedFields,
                },
            },
        });

        return updatedPatient;
    });
};

// Update patient status

const updatePatientStatus = async ({
    tenantId,
    hospitalId,
    patientId,
    userId,
    ipAddress,
    status,
}) => {
    return prisma.$transaction(async (tx) => {

        // 1. Find patient within tenant
        const existingPatient = await tx.patient.findFirst({
            where: {
                id: patientId,
                tenantId,
            },
        });

        if (!existingPatient) {
            throw new Error("Patient not found");
        }

        // 2. Prevent modification of merged patients
        if (existingPatient.status === "MERGED") {
            throw new Error("Merged patient status cannot be changed");
        }

        // 3. Prevent unnecessary status updates
        if (existingPatient.status === status) {
            return existingPatient;
        }

        // 4. Update patient with concurrency protection
        const result = await tx.patient.updateMany({
            where: {
                id: patientId,
                tenantId,
                status: existingPatient.status,
            },
            data: {
                status,
            },
        });

        if (result.count !== 1) {
            throw new Error("Patient status changed concurrently");
        }

        // 5. Retrieve updated patient
        const updatedPatient = await tx.patient.findFirst({
            where: {
                id: patientId,
                tenantId,
            },
        });

        // 6. Create audit log
        await tx.auditLog.create({
            data: {
                userId,
                action: "PATIENT_STATUS_CHANGED",
                entityType: "PATIENT",
                entityId: patientId,
                ipAddress: ipAddress || null,
                metadata: {
                    tenantId,
                    hospitalId,
                    uhid: updatedPatient.uhid,
                    previousStatus: existingPatient.status,
                    newStatus: updatedPatient.status,
                },
            },
        });

        return updatedPatient;
    });
};

module.exports = {
    registerPatient,
    getPatients,
    getPatientById,
    updatePatient,
    updatePatientStatus,
};
