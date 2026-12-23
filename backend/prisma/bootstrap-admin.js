
require("dotenv").config();

const { PrismaClient } = require("@prisma/client");
const { hashPassword } = require("../src/utils/password");

const prisma = new PrismaClient();

async function bootstrapAdmin() {
    const email = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.BOOTSTRAP_ADMIN_PASSWORD;

    if (!email || !password) {
        throw new Error("Bootstrap credentials missing in .env");
    }

    if (password.length < 12) {
        throw new Error("Password must contain at least 12 characters");
    }

    const result = await prisma.$transaction(async (tx) => {

        // 1. Create or find tenant
        const tenant = await tx.tenant.upsert({
            where: {
                slug: "tannu-haddi-hospital",
            },
            update: {
                status: "ACTIVE",
            },
            create: {
                name: "Tannu Haddi Hospital",
                slug: "tannu-haddi-hospital",
                status: "ACTIVE",
            },
        });

        // 2. Create or find hospital
        const hospital = await tx.hospital.upsert({
            where: {
                tenantId_code: {
                    tenantId: tenant.id,
                    code: "THH001",
                },
            },
            update: {
                isActive: true,
            },
            create: {
                tenantId: tenant.id,
                name: "Tannu Haddi Hospital",
                code: "THH001",
                isActive: true,
            },
        });

        // 3. Create or find admin user
        let user = await tx.user.findUnique({
            where: {
                tenantId_email: {
                    tenantId: tenant.id,
                    email,
                },
            },
        });

        if (!user) {
            const passwordHash = await hashPassword(password);

            user = await tx.user.create({
                data: {
                    tenantId: tenant.id,
                    name: "Dr. Naveen",
                    email,
                    passwordHash,
                    status: "ACTIVE",
                },
            });
        } else {
            // Preserve existing password and account details.
            user = await tx.user.update({
                where: {
                    id: user.id,
                },
                data: {
                    status: "ACTIVE",
                },
            });
        }

        // 4. Assign hospital-scoped roles
        const roleNames = [
            "HOSPITAL_ADMIN",
            "DOCTOR",
        ];

        for (const roleName of roleNames) {
            const role = await tx.role.findUnique({
                where: {
                    name: roleName,
                },
            });

            if (!role) {
                throw new Error(
                    `Role ${roleName} not found. Run node prisma/seed.js first.`
                );
            }

            const existingAssignment = await tx.userRole.findFirst({
                where: {
                    userId: user.id,
                    roleId: role.id,
                    hospitalId: hospital.id,
                },
            });

            if (!existingAssignment) {
                await tx.userRole.create({
                    data: {
                        userId: user.id,
                        roleId: role.id,
                        hospitalId: hospital.id,
                    },
                });
            }
        }

        return {
            tenant: tenant.name,
            hospital: hospital.name,
            admin: user.name,
            email: user.email,
            roles: roleNames,
        };
    });

    console.log("\nBootstrap completed successfully!");
    console.log(result);
}

bootstrapAdmin()
    .catch((error) => {
        console.error("\nBootstrap failed:", error.message);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
