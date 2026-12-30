import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { offlineRuleEngine } from '../src/providers/offlineRuleEngine.js';

const prisma = new PrismaClient();

async function main() {
  const userEmail = process.env.SEED_DEMO_USER_EMAIL || 'rufaro@blueprintai.dev';
  const userPassword = process.env.SEED_DEMO_USER_PASSWORD || 'Demo@Blueprint2026!';
  const adminEmail = process.env.SEED_DEMO_ADMIN_EMAIL || 'admin@blueprintai.dev';
  const adminPassword = process.env.SEED_DEMO_ADMIN_PASSWORD || 'Admin@Blueprint2026!';

  const userHash = await bcrypt.hash(userPassword, 10);
  const adminHash = await bcrypt.hash(adminPassword, 10);

  const demoUser = await prisma.user.upsert({
    where: { email: userEmail },
    update: {},
    create: {
      name: 'Rufaro Zidenga',
      email: userEmail,
      passwordHash: userHash,
      role: 'USER',
      jobTitle: 'Founder & Lead Architect',
      organization: 'Blueprint AI Studio',
      emailVerified: true,
      emailVerifiedAt: new Date(),
      preferredProvider: 'OFFLINE',
    },
  });

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      name: 'System Administrator',
      email: adminEmail,
      passwordHash: adminHash,
      role: 'ADMIN',
      jobTitle: 'Platform Admin',
      organization: 'Blueprint AI',
      emailVerified: true,
      emailVerifiedAt: new Date(),
      preferredProvider: 'OFFLINE',
    },
  });

  const existing = await prisma.project.findFirst({
    where: { ownerId: demoUser.id, slug: 'momentum' },
  });

  if (!existing) {
    const idea =
      'Build Momentum, an Education SaaS platform helping university students track learning milestones, study streaks, and course deadlines with educator cohort dashboards.';
    const bundle = await offlineRuleEngine.generateBlueprint(
      {
        name: 'Momentum',
        description: 'Adaptive learning progress and cohort analytics for universities.',
        ideaPrompt: idea,
        domain: 'Education',
      },
      { provider: 'OFFLINE' },
    );

    const project = await prisma.project.create({
      data: {
        ownerId: demoUser.id,
        name: 'Momentum',
        slug: 'momentum',
        description: 'Adaptive learning progress and cohort analytics for universities.',
        ideaPrompt: idea,
        domain: 'Education',
        status: 'COMPLETED',
        currentStage: 'COMPLETION',
        progress: 100,
        isPinned: true,
        isApproved: true,
        approvedAt: new Date(),
        tags: ['Education', 'Analytics', 'SaaS'],
      },
    });

    await prisma.requirementSet.create({
      data: {
        projectId: project.id,
        structuredJson: bundle.requirements as any,
        summary: bundle.requirementsSummary,
      },
    });

    const bp = await prisma.blueprint.create({
      data: {
        projectId: project.id,
        version: 1,
        confidenceScore: bundle.confidenceScore,
        providerUsed: 'OFFLINE',
        reasoningTrace: bundle.reasoningTrace as any,
        status: 'approved',
      },
    });

    await prisma.blueprintSection.createMany({
      data: bundle.sections.map((s) => ({
        blueprintId: bp.id,
        sectionNo: s.sectionNo,
        slug: s.slug,
        title: s.title,
        content: s.content,
        summary: s.summary,
        version: 1,
      })),
    });

    await prisma.blueprintAnalysis.create({
      data: {
        projectId: project.id,
        techStackJson: bundle.analysis.techStackJson as any,
        databaseJson: bundle.analysis.databaseJson as any,
        securityJson: bundle.analysis.securityJson as any,
        performanceJson: bundle.analysis.performanceJson as any,
        risksJson: bundle.analysis.risksJson as any,
        costsJson: bundle.analysis.costsJson as any,
        reviewJson: bundle.analysis.reviewJson as any,
      },
    });

    await prisma.developerPackage.create({
      data: {
        projectId: project.id,
        ...bundle.developerPackage,
        sprintBreakdown: bundle.developerPackage.sprintBreakdown as any,
      },
    });
  }

  console.log('PostgreSQL seed complete.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
