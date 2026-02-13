import { PrismaClient, Role } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // Create admin user
  const admin = await prisma.user.upsert({
    where: { email: 'admin@admarketplace.com' },
    update: {},
    create: {
      email: 'admin@admarketplace.com',
      name: 'Admin',
      role: Role.ADMIN,
      emailVerified: new Date(),
    },
  });

  console.log('Seeded admin user:', admin.email);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
