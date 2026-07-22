// prisma/seed.ts
import { PrismaClient, Role, Priority, Status, Category } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

const seedData = {
  users: [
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
      category: Category.IT_SUPPORT,
      priority: Priority.HIGH,
      status: Status.OPEN,
    },
    {
      title: 'Printer not working on 3rd floor',
      description: 'The HP LaserJet on the 3rd floor is showing a paper jam error even after clearing the jam. Need technical support.',
      category: Category.FACILITIES,
      priority: Priority.MEDIUM,
      status: Status.ASSIGNED,
    },
    {
      title: 'VPN connection dropping frequently',
      description: 'Working from home, the VPN disconnects every 15 minutes. This is affecting my productivity.',
      category: Category.IT_SUPPORT,
      priority: Priority.HIGH,
      status: Status.IN_PROGRESS,
    },
    {
      title: 'Employee onboarding documents missing',
      description: 'New hire Emma Wilson is missing onboarding documents for benefits enrollment. Need HR assistance.',
      category: Category.HR,
      priority: Priority.MEDIUM,
      status: Status.OPEN,
    },
    {
      title: 'Conference room projector not working',
      description: 'The projector in Meeting Room B is showing a blue screen. Can\'t connect to laptop.',
      category: Category.FACILITIES,
      priority: Priority.LOW,
      status: Status.RESOLVED,
    },
    {
      title: 'Software license renewal needed',
      description: 'Adobe Creative Cloud licenses for the design team are expiring next month. Need to renew.',
      category: Category.IT_SUPPORT,
      priority: Priority.MEDIUM,
      status: Status.ASSIGNED,
    },
    {
      title: 'Office temperature too cold',
      description: 'The AC in the west wing is blowing very cold air. Several employees have complained.',
      category: Category.FACILITIES,
      priority: Priority.LOW,
      status: Status.OPEN,
    },
    {
      title: 'Payroll discrepancy for November',
      description: 'My November paycheck seems to be missing the overtime hours I worked. Need HR to investigate.',
      category: Category.HR,
      priority: Priority.HIGH,
      status: Status.IN_PROGRESS,
    },
    {
      title: 'Unable to access shared drive',
      description: 'The \\\\server\\shared folder is not accessible. Getting a network path not found error.',
      category: Category.IT_SUPPORT,
      priority: Priority.CRITICAL,
      status: Status.OPEN,
    },
    {
      title: 'Security badge not working',
      description: 'My security badge won\'t unlock the main entrance or the parking garage.',
      category: Category.FACILITIES,
      priority: Priority.MEDIUM,
      status: Status.ASSIGNED,
    },
    {
      title: 'Request for additional monitors',
      description: 'Need two additional monitors for the new data analyst position starting next month.',
      category: Category.OTHER,
      priority: Priority.LOW,
      status: Status.OPEN,
    },
    {
      title: 'Website contact form broken',
      description: 'Customers are reporting that the contact form on our website is not sending emails.',
      category: Category.IT_SUPPORT,
      priority: Priority.CRITICAL,
      status: Status.RESOLVED,
    },
    {
      title: 'Office supply order not delivered',
      description: 'The stationery order placed last week hasn\'t arrived yet. Running out of basic supplies.',
      category: Category.FACILITIES,
      priority: Priority.LOW,
      status: Status.CLOSED,
    },
    {
      title: 'Onboarding training materials update',
      description: 'The employee handbook needs updating with the new remote work policy.',
      category: Category.HR,
      priority: Priority.MEDIUM,
      status: Status.OPEN,
    },
    {
      title: 'Database performance issues',
      description: 'The database queries are taking too long to execute, affecting application performance.',
      category: Category.IT_SUPPORT,
      priority: Priority.HIGH,
      status: Status.ASSIGNED,
    },
  ],
}

async function main() {
  console.log('🌱 Starting seed...')

  // Clear existing data
  await prisma.activity.deleteMany({})
  await prisma.comment.deleteMany({})
  await prisma.ticket.deleteMany({})
  await prisma.user.deleteMany({})

  console.log('🧹 Cleared existing data')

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
    })
  )

  console.log(`👤 Created ${createdUsers.length} users`)

  // Get users by role
  const managers = createdUsers.filter(u => u.role === Role.MANAGER)
  const technicals = createdUsers.filter(u => u.role === Role.TECHNICAL)
  const employees = createdUsers.filter(u => u.role === Role.EMPLOYEE)

  // Create tickets with realistic assignments
  let ticketCount = 0
  for (const ticketData of seedData.tickets) {
    const creator = employees[ticketCount % employees.length]
    
    // Sometimes assign to technical staff
    let assignedTo = null
    if (ticketData.status !== Status.OPEN) {
      assignedTo = technicals[ticketCount % technicals.length]
    }

    const ticket = await prisma.ticket.create({
      data: {
        ticketId: `TKT-${String(ticketCount + 1).padStart(3, '0')}`,
        title: ticketData.title,
        description: ticketData.description,
        category: ticketData.category,
        priority: ticketData.priority,
        status: ticketData.status,
        createdById: creator.id,
        assignedToId: assignedTo?.id || null,
        // Add some activities
        activities: {
          create: {
            action: 'created',
            details: 'Ticket created',
            userId: creator.id,
          },
        },
      },
    })

    // Add comments for some tickets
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