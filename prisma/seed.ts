import { PrismaClient, Role, Priority, Status } from '@prisma/client'
import bcrypt from 'bcryptjs'

// Safety guard: never wipe a non-local database unless explicitly allowed.
const databaseUrl = process.env.DATABASE_URL
if (!databaseUrl) {
  console.error('❌ DATABASE_URL is not set')
  process.exit(1)
}

let databaseHost = ''
try {
  databaseHost = new URL(databaseUrl).hostname
} catch {
  console.error('❌ DATABASE_URL is not a valid URL')
  process.exit(1)
}

if (
  databaseHost !== 'localhost' &&
  databaseHost !== '127.0.0.1' &&
  process.env.ALLOW_DEMO_SEED !== 'true'
) {
  console.error('❌ Refusing to wipe a non-local database')
  console.error(`   DATABASE_URL points at host "${databaseHost}".`)
  console.error('   Set ALLOW_DEMO_SEED=true only if you really mean it.')
  process.exit(1)
}

const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase()
const adminPassword = process.env.ADMIN_PASSWORD

if (!adminEmail || !adminPassword) {
  console.error('❌ ADMIN_EMAIL and ADMIN_PASSWORD must be set in .env')
  process.exit(1)
}

const prisma = new PrismaClient()

const categories = [
  { name: 'IT Support', slug: 'it-support', description: 'IT and technical support issues' },
  { name: 'Facilities', slug: 'facilities', description: 'Office facilities and maintenance' },
  { name: 'HR', slug: 'hr', description: 'Human resources and personnel issues' },
  { name: 'Other', slug: 'other', description: 'General requests and other issues' },
]

const seedData = {
  users: [
    // Admin
    { email: adminEmail, password: adminPassword, name: 'Administrator', role: Role.ADMIN },
    // Managers
    { email: 'manager1@company.com', password: 'password123', name: 'John Manager', role: Role.MANAGER },
    { email: 'manager2@company.com', password: 'password123', name: 'Sarah Manager', role: Role.MANAGER },
    // Technical Staff
    { email: 'tech1@company.com', password: 'password123', name: 'Mike Tech', role: Role.TECHNICAL },
    { email: 'tech2@company.com', password: 'password123', name: 'Emily Tech', role: Role.TECHNICAL },
    { email: 'tech3@company.com', password: 'password123', name: 'David Tech', role: Role.TECHNICAL },
    // Employees
    { email: 'emp1@company.com', password: 'password123', name: 'Alice Employee', role: Role.EMPLOYEE },
    { email: 'emp2@company.com', password: 'password123', name: 'Bob Employee', role: Role.EMPLOYEE },
    { email: 'emp3@company.com', password: 'password123', name: 'Charlie Employee', role: Role.EMPLOYEE },
  ],
  tickets: [
    {
      title: 'Cannot access company email',
      description: 'Unable to log into Outlook since this morning. Error message says "Invalid credentials" but I know my password is correct.',
      categorySlug: 'it-support',
      priority: Priority.HIGH,
      status: Status.OPEN,
    },
    {
      title: 'Printer not working on 3rd floor',
      description: 'The HP LaserJet on the 3rd floor is showing a paper jam error even after clearing the jam.',
      categorySlug: 'facilities',
      priority: Priority.MEDIUM,
      status: Status.ASSIGNED,
    },
    {
      title: 'VPN connection dropping frequently',
      description: 'Working from home, the VPN disconnects every 15 minutes. This is affecting my productivity.',
      categorySlug: 'it-support',
      priority: Priority.HIGH,
      status: Status.IN_PROGRESS,
    },
    {
      title: 'Employee onboarding documents missing',
      description: 'New hire Emma Wilson is missing onboarding documents for benefits enrollment.',
      categorySlug: 'hr',
      priority: Priority.MEDIUM,
      status: Status.OPEN,
    },
    {
      title: 'Conference room projector not working',
      description: 'The projector in Meeting Room B is showing a blue screen. Can\'t connect to laptop.',
      categorySlug: 'facilities',
      priority: Priority.LOW,
      status: Status.RESOLVED,
    },
    {
      title: 'Software license renewal needed',
      description: 'Adobe Creative Cloud licenses for the design team are expiring next month.',
      categorySlug: 'it-support',
      priority: Priority.MEDIUM,
      status: Status.ASSIGNED,
    },
    {
      title: 'Office temperature too cold',
      description: 'The AC in the west wing is blowing very cold air. Several employees have complained.',
      categorySlug: 'facilities',
      priority: Priority.LOW,
      status: Status.OPEN,
    },
    {
      title: 'Payroll discrepancy for November',
      description: 'My November paycheck seems to be missing the overtime hours I worked.',
      categorySlug: 'hr',
      priority: Priority.HIGH,
      status: Status.IN_PROGRESS,
    },
    {
      title: 'Unable to access shared drive',
      description: 'The \\\\server\\shared folder is not accessible. Getting a network path not found error.',
      categorySlug: 'it-support',
      priority: Priority.CRITICAL,
      status: Status.OPEN,
    },
    {
      title: 'Security badge not working',
      description: 'My security badge won\'t unlock the main entrance or the parking garage.',
      categorySlug: 'facilities',
      priority: Priority.MEDIUM,
      status: Status.ASSIGNED,
    },
    {
      title: 'Request for additional monitors',
      description: 'Need two additional monitors for the new data analyst position starting next month.',
      categorySlug: 'other',
      priority: Priority.LOW,
      status: Status.OPEN,
    },
    {
      title: 'Website contact form broken',
      description: 'Customers are reporting that the contact form on our website is not sending emails.',
      categorySlug: 'it-support',
      priority: Priority.CRITICAL,
      status: Status.RESOLVED,
    },
    {
      title: 'Office supply order not delivered',
      description: 'The stationery order placed last week hasn\'t arrived yet.',
      categorySlug: 'facilities',
      priority: Priority.LOW,
      status: Status.CLOSED,
    },
    {
      title: 'Onboarding training materials update',
      description: 'The employee handbook needs updating with the new remote work policy.',
      categorySlug: 'hr',
      priority: Priority.MEDIUM,
      status: Status.OPEN,
    },
    {
      title: 'Database performance issues',
      description: 'The database queries are taking too long to execute, affecting application performance.',
      categorySlug: 'it-support',
      priority: Priority.HIGH,
      status: Status.ASSIGNED,
    },
  ],
}

async function main() {
  console.log('🌱 Starting seed...')

  await prisma.activity.deleteMany({})
  await prisma.comment.deleteMany({})
  await prisma.ticket.deleteMany({})
  await prisma.categoryMember.deleteMany({})
  await prisma.category.deleteMany({})
  await prisma.user.deleteMany({})

  console.log('🧹 Cleared existing data')

  // Create categories first
  const createdCategories: Record<string, { id: string; name: string; slug: string; description: string | null; isActive: boolean; createdAt: Date }> = {}
  for (const cat of categories) {
    const created = await prisma.category.create({
      data: cat,
    })
    createdCategories[cat.slug] = created
  }
  console.log(`📁 Created ${categories.length} categories`)

  // Create users
  const createdUsers = await Promise.all(
    seedData.users.map(async (userData) => {
      const hashedPassword = await bcrypt.hash(userData.password, 10)
      return prisma.user.create({
        data: {
          email: userData.email,
          password: hashedPassword,
          name: userData.name,
          role: userData.role,
        },
      })
    }),
  )

  console.log(`👤 Created ${createdUsers.length} users`)

  const admin = createdUsers.find(u => u.role === Role.ADMIN)
  if (!admin) {
    throw new Error('Admin user was not created')
  }
  console.log(`👑 Admin account: ${admin.email}`)
  const managers = createdUsers.filter(u => u.role === Role.MANAGER)
  const technicals = createdUsers.filter(u => u.role === Role.TECHNICAL)
  const employees = createdUsers.filter(u => u.role === Role.EMPLOYEE)

  // Add managers to categories (first manager to all, second manager to HR and Other)
  for (const slug of Object.keys(createdCategories)) {
    if (managers.length > 0) {
      await prisma.categoryMember.create({
        data: {
          user: { connect: { id: managers[0].id } },
          category: { connect: { id: createdCategories[slug].id } },
        },
      })
    }
  }
  if (managers.length > 1) {
    const hrCat = createdCategories['hr']
    const otherCat = createdCategories['other']
    if (hrCat) {
      await prisma.categoryMember.create({
        data: {
          user: { connect: { id: managers[1].id } },
          category: { connect: { id: hrCat.id } },
        },
      })
    }
    if (otherCat) {
      await prisma.categoryMember.create({
        data: {
          user: { connect: { id: managers[1].id } },
          category: { connect: { id: otherCat.id } },
        },
      })
    }
  }

  // Add technical staff to IT Support and Facilities
  const itCat = createdCategories['it-support']
  const facCat = createdCategories['facilities']
  if (itCat && technicals.length > 0) {
    for (const tech of technicals) {
      await prisma.categoryMember.create({
        data: {
          user: { connect: { id: tech.id } },
          category: { connect: { id: itCat.id } },
        },
      })
    }
  }
  if (facCat && technicals.length > 0) {
    for (const tech of technicals) {
      await prisma.categoryMember.create({
        data: {
          user: { connect: { id: tech.id } },
          category: { connect: { id: facCat.id } },
        },
      })
    }
  }

  console.log('🔗 Created category memberships')

  let ticketCount = 0
  for (const ticketData of seedData.tickets) {
    const creator = employees[ticketCount % employees.length]

    let assignedTo = null
    if (ticketData.status !== Status.OPEN) {
      assignedTo = technicals[ticketCount % technicals.length]
    }

    const category = createdCategories[ticketData.categorySlug]

    const ticket = await prisma.ticket.create({
      data: {
        title: ticketData.title,
        description: ticketData.description,
        priority: ticketData.priority,
        status: ticketData.status,
        categoryId: category?.id || createdCategories['other']?.id,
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
    })

    if (ticketCount % 3 === 0 && assignedTo) {
      await prisma.comment.create({
        data: {
          content: 'I\'ll look into this issue shortly.',
          ticketId: ticket.id,
          authorId: assignedTo.id,
        },
      })
    }

    ticketCount++
  }

  console.log(`🎫 Created ${ticketCount} tickets`)
  console.log('✅ Seed completed successfully')
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
