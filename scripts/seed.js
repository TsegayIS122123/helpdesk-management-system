const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting seed...');

  // Clear existing data
  await prisma.activity.deleteMany({});
  await prisma.comment.deleteMany({});
  await prisma.ticket.deleteMany({});
  await prisma.user.deleteMany({});

  console.log('🧹 Cleared existing data');

  // Create users
  const users = await Promise.all([
    // Managers
    prisma.user.create({
      data: {
        email: 'manager1@company.com',
        password: await bcrypt.hash('password123', 10),
        name: 'John Manager',
        role: 'MANAGER',
      },
    }),
    prisma.user.create({
      data: {
        email: 'manager2@company.com',
        password: await bcrypt.hash('password123', 10),
        name: 'Sarah Manager',
        role: 'MANAGER',
      },
    }),
    // Technical Staff
    prisma.user.create({
      data: {
        email: 'tech1@company.com',
        password: await bcrypt.hash('password123', 10),
        name: 'Mike Tech',
        role: 'TECHNICAL',
      },
    }),
    prisma.user.create({
      data: {
        email: 'tech2@company.com',
        password: await bcrypt.hash('password123', 10),
        name: 'Emily Tech',
        role: 'TECHNICAL',
      },
    }),
    prisma.user.create({
      data: {
        email: 'tech3@company.com',
        password: await bcrypt.hash('password123', 10),
        name: 'David Tech',
        role: 'TECHNICAL',
      },
    }),
    // Employees
    prisma.user.create({
      data: {
        email: 'emp1@company.com',
        password: await bcrypt.hash('password123', 10),
        name: 'Alice Employee',
        role: 'EMPLOYEE',
      },
    }),
    prisma.user.create({
      data: {
        email: 'emp2@company.com',
        password: await bcrypt.hash('password123', 10),
        name: 'Bob Employee',
        role: 'EMPLOYEE',
      },
    }),
    prisma.user.create({
      data: {
        email: 'emp3@company.com',
        password: await bcrypt.hash('password123', 10),
        name: 'Charlie Employee',
        role: 'EMPLOYEE',
      },
    }),
  ]);

  console.log(`👤 Created ${users.length} users`);

  // Create tickets
  const techs = users.filter(u => u.role === 'TECHNICAL');
  const employees = users.filter(u => u.role === 'EMPLOYEE');

  const ticketTemplates = [
    {
      title: 'Cannot access company email',
      description: 'Unable to log into Outlook since this morning. Error message says "Invalid credentials".',
      category: 'IT_SUPPORT',
      priority: 'HIGH',
      status: 'OPEN',
    },
    {
      title: 'Printer not working on 3rd floor',
      description: 'The HP LaserJet on the 3rd floor is showing a paper jam error.',
      category: 'FACILITIES',
      priority: 'MEDIUM',
      status: 'ASSIGNED',
    },
    // Add more tickets...
  ];

  let ticketCount = 0;
  for (const template of ticketTemplates) {
    const creator = employees[ticketCount % employees.length];
    const assignedTo = template.status !== 'OPEN' ? techs[ticketCount % techs.length] : null;

    await prisma.ticket.create({
      data: {
        ticketId: `TKT-${String(ticketCount + 1).padStart(3, '0')}`,
        ...template,
        createdById: creator.id,
        assignedToId: assignedTo?.id || null,
        activities: {
          create: {
            action: 'created',
            details: 'Ticket created',
            userId: creator.id,
          },
        },
      },
    });

    ticketCount++;
  }

  console.log(`🎫 Created ${ticketCount} tickets`);
  console.log('✅ Seed completed successfully');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });