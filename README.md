# 🎫 Helpdesk Management System

[![Next.js](https://img.shields.io/badge/Next.js-16.2.11-black?style=flat&logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.2.4-blue?style=flat&logo=react)](https://reactjs.org/)
[![Prisma](https://img.shields.io/badge/Prisma-5.22.0-2D3748?style=flat&logo=prisma)](https://www.prisma.io/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-336791?style=flat&logo=postgresql)](https://www.postgresql.org/)
[![Tailwind](https://img.shields.io/badge/Tailwind-4-38BDF8?style=flat&logo=tailwindcss)](https://tailwindcss.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-3178C6?style=flat&logo=typescript)](https://www.typescriptlang.org/)

## 🎯 Project Overview

A **production-ready helpdesk ticketing system** built with Next.js 14 App Router, featuring **role-based access control**, **full ticket workflow management**, and **real-time activity tracking**. The system supports three user roles (Manager, Technical Employee, Employee) with granular permissions and a complete ticket lifecycle.

## ✨ Key Features

### 🔐 Authentication & Authorization
- **JWT-based authentication** with HTTP-only cookies
- **Role-Based Access Control (RBAC)** with three distinct roles
- **Middleware protection** for all routes
- **Secure password hashing** with bcrypt

### 📊 Dashboard
- **Role-specific views** tailored to each user type
- **Real-time statistics** with quick stats cards
- **Recent activity feed** showing latest updates
- **Priority distribution** visualization

### 🎫 Ticket Management
- **Full CRUD operations** with validation
- **Advanced filtering** by status, priority, category, and assignment
- **Search functionality** across titles and descriptions
- **Sorting** by date, priority, and status

### 📝 Activity Timeline
- **Complete history tracking** of all ticket changes
- **Status transitions** with audit trail
- **Comment system** with user mentions
- **Timestamped activity log**

### 🛡️ Security
- **Server-side validation** with Zod
- **SQL injection protection** via Prisma ORM
- **CSRF protection** through Server Actions
- **Role-based middleware** for route protection

## 🏗️ System Architecture

### High-Level Architecture

```mermaid
flowchart TD
    Browser[Browser Client]
    
    subgraph NextJS[Next.js 14 App Router]
        SC[Server Components]
        CC[Client Components]
        SA[Server Actions]
        MW[Middleware]
    end
    
    subgraph Backend[Backend Layer]
        Auth[Authentication]
        RBAC[Authorization]
        BL[Business Logic]
    end
    
    subgraph Database[Database Layer]
        P[Prisma ORM]
        PG[(PostgreSQL)]
    end
    
    Browser --> SC
    Browser --> CC
    CC --> SA
    SC --> SA
    SA --> Auth
    Auth --> RBAC
    RBAC --> BL
    BL --> P
    P --> PG
    MW --> Auth
```

### Database Schema

```mermaid
erDiagram
    User ||--o{ Ticket : "creates"
    User ||--o{ Ticket : "assigned_to"
    User ||--o{ Comment : "writes"
    User ||--o{ Activity : "performs"
    Ticket ||--o{ Comment : "has"
    Ticket ||--o{ Activity : "has"

    User {
        string id PK
        string email UK
        string password
        string name
        enum role
        datetime createdAt
        datetime updatedAt
    }

    Ticket {
        string id PK
        string ticketId UK
        string title
        string description
        enum category
        enum priority
        enum status
        string createdById FK
        string assignedToId FK
        datetime createdAt
        datetime updatedAt
    }

    Comment {
        string id PK
        string content
        string ticketId FK
        string authorId FK
        datetime createdAt
    }

    Activity {
        string id PK
        string action
        string details
        string ticketId FK
        string userId FK
        datetime createdAt
    }
```

### Ticket Workflow

```mermaid
stateDiagram-v2
    [*] --> Open: Employee creates ticket
    Open --> Assigned: Manager assigns
    Assigned --> InProgress: Technical starts
    InProgress --> Resolved: Technical resolves
    Resolved --> Closed: Employee confirms
    Resolved --> Open: Manager reopens
    Assigned --> Open: Manager reassigns
    Open --> Closed: Manager closes
    InProgress --> Assigned: Manager reassigns
```

## 🛠️ Technology Stack

### Frontend
| Technology | Version | Purpose |
|------------|---------|---------|
| Next.js | 16.2.11 | React Framework (App Router) |
| React | 19.2.4 | UI Library |
| TypeScript | 5.0 | Type Safety |
| Tailwind CSS | 4 | Styling |
| React Hook Form | 7.54.2 | Form Management |
| Zod | 3.24.1 | Validation |
| Lucide React | 0.468.0 | Icons |

### Backend
| Technology | Version | Purpose |
|------------|---------|---------|
| Prisma | 5.22.0 | ORM |
| PostgreSQL | 15 | Database |
| JWT | 9.0.2 | Authentication |
| bcryptjs | 2.4.3 | Password Hashing |

### Development
| Technology | Purpose |
|------------|---------|
| ESLint | Code Quality |
| TypeScript | Type Checking |
| Git | Version Control |

## 📁 Project Structure

```
helpdesk-management-system/
├── app/
│   ├── actions/                    # Server Actions
│   │   ├── auth.ts                # Authentication actions
│   │   └── tickets.ts             # Ticket CRUD actions
│   ├── auth/
│   │   ├── login/
│   │   │   └── page.tsx           # Login page
│   │   └── register/
│   │       └── page.tsx           # Registration page
│   ├── dashboard/
│   │   └── page.tsx               # Dashboard with stats
│   ├── tickets/
│   │   ├── new/
│   │   │   └── page.tsx           # Ticket creation
│   │   ├── [id]/
│   │   │   └── page.tsx           # Ticket details
│   │   └── page.tsx               # Ticket list with filters
│   ├── layout.tsx                 # Root layout
│   ├── page.tsx                   # Home page
│   └── globals.css                # Global styles
├── components/
│   ├── ui/                        # Reusable UI components
│   ├── forms/                     # Form components
│   ├── layouts/                   # Layout components
│   ├── tickets/                   # Ticket-specific components
│   └── dashboard/                 # Dashboard components
├── lib/
│   ├── validations/               # Zod schemas
│   │   └── ticket.ts              # Ticket validation
│   └── utils/                     # Utility functions
├── prisma/
│   ├── schema.prisma              # Database schema
│   └── seed.ts                    # Seed script
├── types/
│   └── index.ts                   # TypeScript types
├── hooks/                         # Custom React hooks
├── context/                       # React context providers
├── public/                        # Static assets
├── middleware.ts                  # Auth middleware
├── prisma.config.ts               # Prisma configuration
├── .env.example                   # Environment variables
├── next.config.ts                 # Next.js configuration
├── tailwind.config.ts             # Tailwind configuration
├── postcss.config.mjs             # PostCSS configuration
├── package.json                   # Dependencies
├── tsconfig.json                  # TypeScript configuration
└── README.md                      # Documentation
```

## 🚀 Getting Started

### Prerequisites

Before you begin, ensure you have:

- **Node.js** 18.0 or higher
- **PostgreSQL** 15.0 or higher
- **npm** or **yarn** package manager
- **Git** for version control

### Step-by-Step Installation

1. **Clone the repository**

```bash
git clone https://github.com/TsegayIS122123/helpdesk-management-system.git
cd helpdesk-management-system
```

2. **Install dependencies**

```bash
npm install
```

3. **Configure environment variables**

```bash
cp .env.example .env
```

Edit `.env` with your database credentials:

```env
DATABASE_URL="postgresql://postgres:password@localhost:5432/helpdesk"
JWT_SECRET="your-super-secret-jwt-key-change-this"
```

4. **Set up the database**

```bash
# Generate Prisma Client
npm run db:generate

# Push schema to database
npm run db:push

# Seed the database with sample data
npm run db:seed

# Open Prisma Studio to view data (optional)
npm run db:studio
```

5. **Run the development server**

```bash
npm run dev
```

6. **Open your browser**

Navigate to [http://localhost:3000](http://localhost:3000)

### Default Credentials

| Role | Email | Password |
|------|-------|----------|
| 👔 Manager | manager1@company.com | password123 |
| 👔 Manager | manager2@company.com | password123 |
| 🔧 Technical | tech1@company.com | password123 |
| 🔧 Technical | tech2@company.com | password123 |
| 🔧 Technical | tech3@company.com | password123 |
| 👤 Employee | emp1@company.com | password123 |
| 👤 Employee | emp2@company.com | password123 |
| 👤 Employee | emp3@company.com | password123 |

## 🔐 Authentication & Authorization

### User Roles

#### 👔 Manager
- **Permissions:** Full system access
  - View all tickets across the organization
  - Assign tickets to technical employees
  - Change ticket priority and status
  - View team workload and performance
  - Reopen and close tickets

#### 🔧 Technical Employee
- **Permissions:** Assigned ticket management
  - View tickets assigned to them
  - Update ticket status (In Progress → Resolved)
  - Add comments and updates
  - Resolve tickets with notes

#### 👤 Employee
- **Permissions:** Personal ticket management
  - Create new tickets
  - View own submitted tickets
  - Confirm resolution and close tickets

### Permission Matrix

| Action | Manager | Technical | Employee |
|--------|---------|-----------|----------|
| View all tickets | ✅ | ❌ | ❌ |
| View assigned tickets | ✅ | ✅ | ❌ |
| View own tickets | ✅ | ✅ | ✅ |
| Create ticket | ✅ | ❌ | ✅ |
| Assign ticket | ✅ | ❌ | ❌ |
| Update status | ✅ | ✅* | ❌ |
| Add comments | ✅ | ✅ | ✅** |
| Resolve ticket | ✅ | ✅ | ❌ |
| Confirm resolution | ✅ | ❌ | ✅ |
| Change priority | ✅ | ❌ | ❌ |

\* Technical can only update assigned tickets  
\*\* Employee can only comment on own tickets

## 🎫 Ticket Workflow

### Status Transitions

| Current Status | Can Change To | Allowed By |
|----------------|---------------|------------|
| Open | Assigned | Manager |
| Open | Closed | Manager |
| Assigned | In Progress | Technical Employee |
| Assigned | Open | Manager |
| In Progress | Resolved | Technical Employee |
| In Progress | Assigned | Manager |
| Resolved | Closed | Employee |
| Resolved | Open | Manager |
| Closed | Open | Manager |

### Complete Workflow Example

```mermaid
sequenceDiagram
    participant E as Employee
    participant M as Manager
    participant T as Technical
    participant S as System
    
    E->>S: 1. Create Ticket (Open)
    S-->>E: Ticket Created
    Note over S: Status: Open
    
    M->>S: 2. View Tickets
    S-->>M: All Tickets
    
    M->>S: 3. Assign Ticket
    S-->>T: Ticket Assigned
    Note over S: Status: Assigned
    
    T->>S: 4. Start Working
    Note over S: Status: In Progress
    
    T->>S: 5. Add Comment
    S-->>E: Update Notification
    
    T->>S: 6. Resolve Ticket
    Note over S: Status: Resolved
    
    S-->>E: Ticket Resolved
    
    E->>S: 7. Confirm Resolution
    Note over S: Status: Closed
```

## 🧪 Testing

```bash
# Run unit tests
npm run test

# Run tests with coverage
npm run test:coverage

# Run end-to-end tests
npm run test:e2e
```

## 🚀 Deployment

### Deploy to Vercel

1. Push code to GitHub
2. Import project to Vercel
3. Set environment variables
4. Deploy

```bash
npm run build
# Deploy through Vercel CLI or GitHub integration
```

### Deploy with Docker

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

```bash
docker build -t helpdesk-system .
docker run -p 3000:3000 helpdesk-system
```

## 📝 Development Guidelines

### Code Quality
- **TypeScript:** Strict typing everywhere
- **ESLint:** Consistent code style
- **Comments:** Document complex logic
- **Error Handling:** Proper try-catch blocks

### Git Workflow
```bash
# Feature branch
git checkout -b feature/description

# Conventional commits
git commit -m "feat(auth): implement JWT authentication"
git commit -m "fix(ticket): resolve status transition bug"
git commit -m "docs(readme): update installation guide"

# Push and create PR
git push origin feature/description
```

### Performance Best Practices
- **Server Components** for data fetching
- **Optimize database queries** with Prisma
- **Lazy load** heavy components
- **Image optimization** with Next.js Image
- **Proper caching** strategies

## 🎯 Design Decisions

### Why Server Actions Instead of API Routes?
- Direct database access without HTTP overhead
- Better type safety
- Simplified error handling
- Automatic revalidation
- Assessment requirement

### Why Prisma ORM?
- Type-safe database queries
- Automatic migrations
- Excellent developer experience
- Strong TypeScript support

### Why JWT with Cookies?
- Stateless authentication
- HTTP-only cookies for security
- Simple implementation
- Assessment requirement

### Why Zod Validation?
- Client/server validation sharing
- Type inference
- Runtime validation
- Excellent error messages

## 🔒 Security Considerations

- **JWT tokens** stored in HTTP-only cookies
- **Password hashing** with bcrypt (10 rounds)
- **Input validation** on both client and server
- **SQL injection** prevention via Prisma
- **CSRF protection** through Server Actions
- **Role-based middleware** for route protection
- **Environment variables** for secrets

## 🔮 Future Improvements

- **Real-time notifications** with WebSockets
- **Email notifications** for ticket updates
- **Advanced analytics** dashboard
- **File attachments** for tickets
- **SLA management** for ticket priorities
- **SSO integration** (Google/GitHub)
- **API documentation** with Swagger
- **Unit and integration tests**

## 🙏 Acknowledgments

### Axis Connect
This project was developed as part of the **Internship Challenge** at **Axis Connect**.

I would like to express my sincere gratitude to:
- The **Axis Connect Engineering Team** for this opportunity
- The **Technical Reviewers** who will evaluate this project
- **All mentors and developers** who made this learning journey possible

### Technologies & Open Source
- Next.js team for the amazing framework
- Prisma team for the excellent ORM
- All contributors and testers

## 📞 Contact

### Tsegay Assefa
- **Email**: [tseggayassefa27@gmail.com](mailto:tseggayassefa27@gmail.com)
- **GitHub**: [TsegayIS122123](https://github.com/TsegayIS122123)
- **LinkedIn**: [Tsegay Assefa](https://www.linkedin.com/in/tsegay-assefa-95a397336/)

---

**Built with ❤️ by Tsegay Assefa for Axis Connect**

> "Building the future of technology together" 🚀
```
