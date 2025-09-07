# Retail Operations Management System

A comprehensive full-stack application for managing retail operations including inventory, sales, wholesalers, and user management.

## 🏗️ System Architecture

- **Frontend**: Next.js with TypeScript and Tailwind CSS
- **Backend**: Express.js API with TypeScript
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: JWT-based authentication with role-based access

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- PostgreSQL database
- npm or yarn

### 1. Database Setup
Your PostgreSQL database should be running at:
\`\`\`
postgresql://postgres:4180@localhost:5432/retail_operations
\`\`\`

### 2. Install Dependencies
\`\`\`bash
cd backend/backend-main
npm install
\`\`\`

### 3. Initialize Database
\`\`\`bash
# Run the setup script
npm run setup-db

# Or manually:
npm run db:generate
npm run db:push  
npm run db:seed
\`\`\`

### 4. Start the Backend Server
\`\`\`bash
npm run dev
\`\`\`
Server will run on http://localhost:5000

### 5. Start the Frontend (Optional)
\`\`\`bash
cd ../../frontend
npm install
npm run dev
\`\`\`
Frontend will run on http://localhost:3000

## 👥 Default Users

After seeding, you can login with:
- **Admin**: username=`admin`, password=`admin`
- **Staff**: username=`staff`, password=`staff`

## 📊 Features

### Dashboard
- Real-time analytics and charts
- Sales overview and trends
- Low stock alerts
- Recent activity feed

### Inventory Management
- Product CRUD operations
- Stock level tracking
- Low stock threshold alerts
- Barcode support
- Expiry date tracking

### Sales Processing
- Point of sale interface
- Receipt generation with QR codes
- Payment method tracking
- Sales history and reporting

### Wholesaler Management
- Supplier information management
- Product-wholesaler relationships
- Capital spent tracking
- Delivery scheduling

### User Management
- Role-based access (Admin/Staff)
- User activity tracking
- Authentication and authorization

### Audit Trail
- Complete system activity logging
- User action tracking
- Data change history

## 🔧 API Endpoints

- `GET /health` - Health check
- `POST /api/auth/login` - User authentication
- `GET /api/products` - Get all products
- `POST /api/sales` - Create new sale
- `GET /api/wholesalers` - Get all wholesalers
- `GET /api/audit` - Get audit logs
- `GET /api/users` - Get all users

## 🛠️ Development

### Database Commands
\`\`\`bash
npm run db:studio    # Open Prisma Studio
npm run db:reset     # Reset and reseed database
npm run db:generate  # Generate Prisma client
\`\`\`

### Environment Variables
Copy `.env.example` to `.env` and configure your settings.

## 📱 Mobile Responsive
The application is fully responsive and works on desktop, tablet, and mobile devices.
