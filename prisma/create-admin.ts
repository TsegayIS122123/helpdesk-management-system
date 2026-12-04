import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma';

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!email) {
    console.error('❌ ADMIN_EMAIL is not set');
    process.exit(1);
  }

  if (!password) {
    console.error('❌ ADMIN_PASSWORD is not set');
    process.exit(1);
  }

  if (password.length < 12) {
    console.error('❌ ADMIN_PASSWORD must be at least 12 characters');
    process.exit(1);
  }

  const resetPassword = process.argv.includes('--reset-password');

  const existing = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });

  let userId: string;

  if (!existing) {
    const created = await prisma.user.create({
      data: {
        email,
        name: 'Administrator',
        role: 'ADMIN',
        isActive: true,
        password: await bcrypt.hash(password, 10),
      },
      select: { id: true },
    });
    userId = created.id;
  } else {
    const data: { role: 'ADMIN'; isActive: boolean; password?: string } = {
      role: 'ADMIN',
      isActive: true,
    };

    if (resetPassword) {
      data.password = await bcrypt.hash(password, 10);
    }

    await prisma.user.update({ where: { id: existing.id }, data });
    userId = existing.id;
  }

  await prisma.auditLog.create({
    data: {
      action: 'admin.bootstrap',
      entity: 'User',
      entityId: userId,
      actorId: null,
      details: { via: 'cli' },
    },
  });

  console.log(`Admin ready: ${email}`);
}

main()
  .catch((error) => {
    console.error('❌ Admin setup failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
