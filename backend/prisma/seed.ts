import { PrismaClient } from '@prisma/client';
import { initialAdmin, retiredEmails } from '../src/lib/initialAdmin.js';

const prisma = new PrismaClient();

async function main() {
  await prisma.$transaction(async tx => {
    const retired = await tx.user.findMany({
      where: { email: { in: retiredEmails, mode: 'insensitive' } },
      select: { id: true },
    });
    const ids = retired.map(u => u.id);
    await tx.user.updateMany({
      where: { id: { in: ids } },
      data: { role: 'USER', passwordHash: 'disabled', twoFactorEnabled: false },
    });
    await tx.session.updateMany({ where: { userId: { in: ids } }, data: { isRevoked: true } });
    await tx.refreshToken.updateMany({ where: { userId: { in: ids }, revokedAt: null }, data: { revokedAt: new Date() } });
    if (await tx.user.findFirst({ where: { role: 'ADMIN' } })) return;
    const admin = await initialAdmin();
    if (!admin) return;
    if (await tx.user.findFirst({ where: { email: { equals: admin.email, mode: 'insensitive' } } })) {
      throw new Error('Choose an unused initial administrator email.');
    }
    await tx.user.create({ data: { ...admin, emailVerifiedAt: new Date() } });
  }, { isolationLevel: 'Serializable' });
}

main().catch(() => {
  console.error('Administrator setup failed. Check the database and initial administrator configuration.');
  process.exitCode = 1;
}).finally(() => prisma.$disconnect());
