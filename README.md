# Helpdesk Management System

![Next.js](https://img.shields.io/badge/Next.js-16.2.11-black)
![React](https://img.shields.io/badge/React-19.2.4-blue)
![Prisma](https://img.shields.io/badge/Prisma-5.22.0-2D3748)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-336791)
![Tailwind](https://img.shields.io/badge/Tailwind-4-38BDF8)

## 🎯 Project Overview

A comprehensive helpdesk ticketing system built with Next.js 14 App Router, featuring role-based access control, ticket workflow management, and real-time updates. The system supports three user roles (Manager, Technical Employee, Employee) with specific permissions and workflows.

## 🛠️ Key Features

### Dashboard
- Role-specific views
- Quick stats cards
- Recent activity feed
- Priority distribution charts

### Ticket Management
- Create tickets with validation
- Filter and search functionality
- Sort by multiple fields
- Bulk actions

### Activity Timeline
- Track all ticket changes
- Comments and updates
- Status change history
- User mentions

### Security
- JWT authentication with cookies
- Role-based middleware
- Input validation on server
- SQL injection protection

## 📊 System Architecture

```mermaid
graph TD
    A[Frontend - Next.js 14 App Router] --> B[Server Components]
    A --> C[Client Components]
    B --> D[Server Actions]
    C --> D
    D --> E[Prisma ORM]
    E --> F[PostgreSQL Database]
    
    G[JWT Auth] --> H[Middleware]
    H --> D
    
    I[React Hook Form] --> J[Zod Validation]
    J --> D
```

## 🏗️ Tech Stack

### Frontend
- **Next.js 14** (App Router)
- **TypeScript** (Type-safe development)
- **Tailwind CSS** (Styling)
- **React Hook Form** (Form handling)
- **Zod** (Validation)

### Backend
- **Server Actions** (API replacement)
- **Prisma ORM** (Database modeling)
- **PostgreSQL** (Database)
- **JWT with cookies** (Authentication)

### Development Tools
- ESLint & Prettier (Code quality)
- Git (Version control)
- Husky (Git hooks)

## 📁 Project Structure

```
helpdesk-management-system/
├── app/
│   ├── auth/
│   │   ├── login/
│   │   │   └── page.tsx          # Login page
│   │   └── register/
│   │       └── page.tsx          # Registration page
│   ├── dashboard/
│   │   └── page.tsx              # Dashboard with stats
│   ├── tickets/
│   │   ├── new/
│   │   │   └── page.tsx          # Ticket creation
│   │   ├── [id]/
│   │   │   └── page.tsx          # Ticket details
│   │   └── page.tsx              # Ticket list with filters
│   ├── api/
│   │   └── auth/
│   │       └── route.ts          # Auth endpoints
│   ├── layout.tsx                # Root layout
│   └── page.tsx                  # Home page
├── components/
│   ├── ui/                       # Reusable UI components
│   ├── forms/                    # Form components
│   ├── layouts/                  # Layout components
│   ├── tickets/                  # Ticket-specific components
│   └── dashboard/                # Dashboard components
├── lib/
│   ├── validations/              # Zod schemas
│   ├── services/                 # Business logic
│   └── utils/                    # Utility functions
├── prisma/
│   ├── schema.prisma            # Database schema
│   └── seed.ts                  # Seed script
├── types/
│   └── index.ts                 # TypeScript types
├── hooks/                        # Custom React hooks
├── context/                      # React context providers
├── middleware/
│   └── auth.ts                  # Auth middleware
├── scripts/                      # Utility scripts
├── .env.example                  # Environment variables
├── next.config.js
├── tailwind.config.js
├── package.json
└── README.md
```

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL 15+
- npm or yarn

### Installation

1. Clone the repository
```bash
git https://github.com/TsegayIS122123/helpdesk-management-system.git
cd helpdesk-management-system
```

2. Install dependencies
```bash
npm install
```

3. Set up environment variables
```bash
cp .env.example .env
# Edit .env with your database credentials
```

4. Set up the database
```bash
npx prisma generate
npx prisma db push
npm run seed
```

5. Run the development server
```bash
npm run dev
```

6. Open [http://localhost:3000](http://localhost:3000)

## 🔐 Authentication & Authorization

### User Roles

#### 👔 Manager
- View all tickets
- Assign tickets to technical staff
- Change priority/status
- View team workload

#### 🔧 Technical Employee
- View assigned tickets
- Update ticket status
- Add comments
- Resolve tickets

#### 👤 Employee
- Create tickets
- View own tickets
- Confirm resolution

### Default Users

| Role | Email | Password |
|------|-------|----------|
| Manager | manager1@company.com | password123 |
| Manager | manager2@company.com | password123 |
| Technical | tech1@company.com | password123 |
| Technical | tech2@company.com | password123 |
| Technical | tech3@company.com | password123 |
| Employee | emp1@company.com | password123 |
| Employee | emp2@company.com | password123 |
| Employee | emp3@company.com | password123 |

## 🎫 Ticket Workflow

```mermaid
stateDiagram-v2
    [*] --> Open: Employee creates ticket
    Open --> Assigned: Manager assigns
    Assigned --> InProgress: Technical starts
    InProgress --> Resolved: Technical resolves
    Resolved --> Closed: Employee confirms
    Resolved --> Open: Manager reopens
    Assigned --> Open: Manager reassigns
```

### Status Transitions

| From | To | Who |
|------|----|-----|
| Open | Assigned | Manager |
| Assigned | In Progress | Technical Employee |
| In Progress | Resolved | Technical Employee |
| Resolved | Closed | Employee |
| Any | Any | Manager |

## 🧪 Testing

```bash
# Run tests
npm run test

# Run tests with coverage
npm run test:coverage

# Run e2e tests
npm run test:e2e
```

## 🚀 Deployment

### Vercel
```bash
npm run build
# Deploy to Vercel using CLI or GitHub integration
```

### Docker
```bash
docker build -t helpdesk-system .
docker run -p 3000:3000 helpdesk-system
```

## 📝 Development Guidelines

### Code Style
- Use TypeScript strictly
- Follow ESLint rules
- Write meaningful comments
- Use proper error handling

### Git Workflow
- Feature branches from `main`
- Conventional commits
- PR reviews required
- CI/CD pipeline

### Performance
- Server-side rendering where possible
- Optimize database queries
- Implement caching
- Lazy load components

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is proprietary and confidential.

## 👥 Authors

- Axis Connect Team

## 🙏 Acknowledgments

- Next.js Team
- Prisma Team
- All contributors

## 📞 Support

For support, email support@axisconnect.com or raise an issue.

---

**Built with ❤️ by Axis Connect**
```

