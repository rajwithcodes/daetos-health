
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

const permissions = [
    ["dashboard.view", "View dashboard"],

    ["users.view", "View users"],
    ["users.manage", "Create and manage users"],
    ["roles.view", "View roles"],
    ["roles.manage", "Manage role assignments"],

    ["patients.view", "View patient records"],
    ["patients.create", "Register patients"],
    ["patients.update", "Update patient details"],

    ["appointments.view", "View appointments"],
    ["appointments.manage", "Manage appointments"],
    ["queue.view", "View OPD queue"],
    ["queue.manage", "Manage OPD queue"],

    ["encounters.view", "View consultations"],
    ["encounters.create", "Create consultations"],
    ["encounters.update", "Update consultations"],
    ["encounters.sign", "Finalize consultations"],
    ["clinical_records.view", "View clinical records"],
    ["diagnoses.manage", "Manage diagnoses"],
    ["prescriptions.create", "Create prescriptions"],

    ["radiology.orders.view", "View X-ray orders"],
    ["radiology.orders.manage", "Manage X-ray orders"],
    ["radiology.reports.upload", "Upload imaging reports"],
    ["radiology.reports.verify", "Verify imaging reports"],

    ["procedures.view", "View procedures"],
    ["procedures.manage", "Manage procedures"],

    ["admissions.view", "View admissions"],
    ["admissions.manage", "Manage admissions"],
    ["beds.view", "View bed availability"],
    ["beds.manage", "Manage bed allocation"],

    ["nursing.view", "View nursing records"],
    ["nursing.manage", "Manage nursing records"],

    ["surgery.view", "View surgery records"],
    ["surgery.manage", "Manage surgery workflow"],

    ["pharmacy.medicines.view", "View medicines"],
    ["pharmacy.medicines.manage", "Manage medicines"],
    ["pharmacy.inventory.view", "View pharmacy inventory"],
    ["pharmacy.inventory.manage", "Manage pharmacy inventory"],
    ["pharmacy.dispense", "Dispense medicines"],

    ["billing.view", "View billing records"],
    ["billing.manage", "Manage invoices"],
    ["payments.view", "View payments"],
    ["payments.manage", "Manage payments"],
    ["refunds.manage", "Manage refunds"],

    ["reports.view", "View reports"],
    ["audit_logs.view", "View audit logs"],
    ["hospital.settings.manage", "Manage hospital settings"],
];

const permissionKeys = permissions.map(([key]) => key);

const roles = [
    {
        name: "SYSTEM_ADMIN",
        description: "Platform-level administrator",
        permissions: permissionKeys,
    },
    {
        name: "HOSPITAL_ADMIN",
        description: "Hospital administrator",
        permissions: permissionKeys.filter(
            key => key !== "audit_logs.view"
        ),
    },
    {
        name: "DOCTOR",
        description: "Treating doctor",
        permissions: [
            "dashboard.view",
            "patients.view",
            "patients.create",
            "patients.update",
            "appointments.view",
            "queue.view",
            "queue.manage",
            "encounters.view",
            "encounters.create",
            "encounters.update",
            "encounters.sign",
            "clinical_records.view",
            "diagnoses.manage",
            "prescriptions.create",
            "radiology.orders.view",
            "radiology.orders.manage",
            "radiology.reports.verify",
            "procedures.view",
            "procedures.manage",
            "admissions.view",
            "surgery.view",
            "surgery.manage",
            "reports.view",
        ],
    },
    {
        name: "RECEPTIONIST",
        description: "Patient registration and front desk",
        permissions: [
            "dashboard.view",
            "patients.view",
            "patients.create",
            "patients.update",
            "appointments.view",
            "appointments.manage",
            "queue.view",
            "queue.manage",
            "admissions.view",
            "beds.view",
            "billing.view",
        ],
    },
    {
        name: "NURSE",
        description: "Nursing and patient care",
        permissions: [
            "dashboard.view",
            "patients.view",
            "clinical_records.view",
            "admissions.view",
            "beds.view",
            "nursing.view",
            "nursing.manage",
            "procedures.view",
            "prescriptions.create",
        ],
    },
    {
        name: "PHARMACIST",
        description: "Pharmacy and medicine dispensing",
        permissions: [
            "dashboard.view",
            "patients.view",
            "pharmacy.medicines.view",
            "pharmacy.medicines.manage",
            "pharmacy.inventory.view",
            "pharmacy.inventory.manage",
            "pharmacy.dispense",
        ],
    },
    {
        name: "XRAY_TECHNICIAN",
        description: "Radiology and X-ray technician",
        permissions: [
            "dashboard.view",
            "patients.view",
            "radiology.orders.view",
            "radiology.orders.manage",
            "radiology.reports.upload",
        ],
    },
    {
        name: "OT_STAFF",
        description: "Operation theatre staff",
        permissions: [
            "dashboard.view",
            "patients.view",
            "clinical_records.view",
            "surgery.view",
            "surgery.manage",
            "procedures.view",
        ],
    },
    {
        name: "BILLING_OPERATOR",
        description: "Hospital billing operator",
        permissions: [
            "dashboard.view",
            "patients.view",
            "billing.view",
            "billing.manage",
            "payments.view",
            "payments.manage",
        ],
    },
    {
        name: "ACCOUNTANT",
        description: "Financial and accounting operations",
        permissions: [
            "dashboard.view",
            "billing.view",
            "payments.view",
            "refunds.manage",
            "reports.view",
        ],
    },
];

async function seedRBAC() {
    await prisma.$transaction(async (tx) => {
        // Create or update permissions
        const permissionRecords = {};

        for (const [key, description] of permissions) {
            const permission = await tx.permission.upsert({
                where: { key },
                update: { description },
                create: { key, description },
            });

            permissionRecords[key] = permission.id;
        }

        // Create or update roles
        const roleRecords = {};

        for (const roleData of roles) {
            const role = await tx.role.upsert({
                where: { name: roleData.name },
                update: {
                    description: roleData.description,
                },
                create: {
                    name: roleData.name,
                    description: roleData.description,
                },
            });

            roleRecords[roleData.name] = role.id;
        }

        // Synchronize role permissions
        for (const roleData of roles) {
            const roleId = roleRecords[roleData.name];

            await tx.rolePermission.deleteMany({
                where: { roleId },
            });

            const assignments = roleData.permissions.map(key => ({
                roleId,
                permissionId: permissionRecords[key],
            }));

            if (assignments.length > 0) {
                await tx.rolePermission.createMany({
                    data: assignments,
                    skipDuplicates: true,
                });
            }
        }
    });

    console.log("RBAC seed completed successfully.");
    console.log(`Roles created/updated: ${roles.length}`);
    console.log(`Permissions created/updated: ${permissions.length}`);
}

seedRBAC()
    .catch((error) => {
        console.error("RBAC seed failed:", error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
