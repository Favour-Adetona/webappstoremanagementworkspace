# Deployment Guide

## Prerequisites

1. **Database Setup**: PostgreSQL database (local or cloud)
2. **Environment Variables**: Configure all required environment variables
3. **Node.js**: Version 18 or higher
4. **Docker**: For containerized backend deployment (optional)

## Environment Variables

### Frontend (.env.local)
\`\`\`
NEXT_PUBLIC_API_URL=http://localhost:5000/api
\`\`\`

### Backend (.env)
\`\`\`
DATABASE_URL=postgresql://postgres:4180@localhost:5432/retail_operations
JWT_SECRET=your-super-secret-jwt-key-here
JWT_EXPIRES_IN=7d
ALLOWED_ORIGINS=http://localhost:3000,https://your-frontend-domain.com
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
PORT=5000
NODE_ENV=production
\`\`\`

## Local Development

1. **Setup Database**:
   \`\`\`bash
   npm run db:setup
   \`\`\`

2. **Start Backend**:
   \`\`\`bash
   npm run backend:dev
   \`\`\`

3. **Start Frontend**:
   \`\`\`bash
   npm run dev
   \`\`\`

## Production Deployment

### Option 1: Vercel (Frontend) + Docker (Backend)

1. **Deploy Frontend to Vercel**:
   \`\`\`bash
   npm run deploy:frontend
   \`\`\`

2. **Deploy Backend with Docker**:
   \`\`\`bash
   cd backend/backend-main
   docker-compose up -d
   \`\`\`

### Option 2: Full Docker Deployment

1. **Build and run with Docker Compose**:
   \`\`\`bash
   cd backend/backend-main
   docker-compose up -d
   \`\`\`

2. **Deploy frontend separately or add to docker-compose**

## Database Migration

For production database setup:

\`\`\`bash
cd backend/backend-main
npx prisma db push
npx prisma db seed
\`\`\`

## Health Checks

- Frontend: `http://your-domain.com`
- Backend: `http://your-api-domain.com/health`
- API Documentation: `http://your-api-domain.com/api`

## Monitoring

The application includes:
- Health check endpoints
- Request logging with Morgan
- Rate limiting
- Error handling middleware
- Audit trail logging

## Security Considerations

- JWT tokens for authentication
- CORS configuration
- Helmet.js security headers
- Rate limiting
- Input validation with Joi
- Password hashing with bcrypt
