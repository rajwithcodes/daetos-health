require("../config/test-env");

const { verifyTestPrisma } = require("../config/verify-test-prisma");
const prisma = require("../../src/config/database");
const { hashPassword } = require("../../src/utils/password");

const TEST_TENANT = {
    name: "Daetos Test Hospital",
    slug: "daetos-test-hospital",
};

const TEST_HOSPITAL = {
    name: "Daetos Test Hospital",
    code: "TEST001",
};

const TEST_USER = {
    name: "Test Hospital Admin",
    email: "test-admin@daetos.test",
};

async function seedTestFixtures() {
    const password = process.env.TEST_USER_PASSWORD;

    if (!password || password.length < 16) {
        throw new Error(
            "Set TEST_USER_PASSWORD to a random password of at least 16 characters in .env.test"
        );
    }

    await verifyTestPrisma();

    const passwordHash = await hashPassword(password);

    const result = await prisma.$transaction(async (tx) => {
        const tenant = await tx.tenant.upsert({
            where: { slug: TEST_TENANT.slug },
            update: { status: "ACTIVE" },
            create: {
                name: TEST_TENANT.name,
                slug: TEST_TENANT.slug,
                status: "ACTIVE",
            },
        });

        const hospital = await tx.hospital.upsert({
            where: {
                tenantId_code: {
                    tenantId: tenant.id,
                    code: TEST_HOSPITAL.code,
                },
            },
            update: {
                name: TEST_HOSPITAL.name,
                isActive: true,
            },
            create: {
                tenantId: tenant.id,
                name: TEST_HOSPITAL.name,
                code: TEST_HOSPITAL.code,
                isActive: true,
            },
        });

        const user = await tx.user.upsert({
            where: {
                tenantId_email: {
                    tenantId: tenant.id,
                    email: TEST_USER.email,
                },
            },
            update: {
                name: TEST_USER.name,
                passwordHash,
                status: "ACTIVE",
            },
            create: {
                tenantId: tenant.id,
                name: TEST_USER.name,
                email: TEST_USER.email,
                passwordHash,
                status: "ACTIVE",
            },
        });

        const role = await tx.role.findUnique({
            where: { name: "HOSPITAL_ADMIN" },
        });

        if (!role) {
            throw new Error("HOSPITAL_ADMIN role missing. Run the RBAC test seed first.");
        }

        const assignment = await tx.userRole.findFirst({
            where: {
                userId: user.id,
                roleId: role.id,
                hospitalId: hospital.id,
            },
            select: { id: true },
        });

        if (!assignment) {
            await tx.userRole.create({
                data: {
                    userId: user.id,
                    roleId: role.id,
                    hospitalId: hospital.id,
                },
            });
        }

        return {
            tenant: tenant.name,
            hospital: hospital.name,
            hospitalId: hospital.id,
            user: user.email,
        };
    });

    console.log("[TEST FIXTURES] Created or verified:");
    console.log(result);
}

seedTestFixtures()
    .catch((error) => {
        console.error("[TEST FIXTURES] Setup failed:", error.message);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });