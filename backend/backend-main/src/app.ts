import express from "express"
import cors from "cors"
import helmet from "helmet"
import morgan from "morgan"
import rateLimit from "express-rate-limit"
import dotenv from "dotenv"
import path from "path"

// Import routes
import authRoutes from "./routes/auth"
import productRoutes from "./routes/products"
import saleRoutes from "./routes/sales"
import wholesalerRoutes from "./routes/wholesalers"
import auditRoutes from "./routes/audit"
import userRoutes from "./routes/users"

// Import middleware
import { errorHandler } from "./middleware/errorHandler"
import { notFound } from "./middleware/notFound"

// Load environment variables
dotenv.config()

const app = express()

// Security middleware
app.use(helmet())

// CORS configuration
const corsOptions = {
  origin: process.env.ALLOWED_ORIGINS?.split(",") || ["http://localhost:3000"],
  credentials: true,
  optionsSuccessStatus: 200,
  allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
}
app.use(cors(corsOptions))

// Preflight handling for complex CORS requests
app.options("*", cors(corsOptions))

// Rate limiting
const limiter = rateLimit({
  windowMs: Number.parseInt(process.env.RATE_LIMIT_WINDOW_MS || "900000"), // 15 minutes
  max: Number.parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || "100"),
  message: {
    error: "Too many requests from this IP, please try again later.",
  },
  standardHeaders: true,
  legacyHeaders: false,
})
app.use("/api/", limiter)

// Logging
if (process.env.NODE_ENV !== "test") {
  app.use(morgan("combined"))
}

// Body parsing middleware
app.use(express.json({ limit: "10mb" }))
app.use(express.urlencoded({ extended: true, limit: "10mb" }))

// Static files
app.use("/uploads", express.static(path.join(__dirname, "../uploads")))

// Health check endpoint
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "OK",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV,
    version: process.env.npm_package_version || "1.0.0",
  })
})

// API routes
app.use("/api/auth", authRoutes)
app.use("/api/products", productRoutes)
app.use("/api/sales", saleRoutes)
app.use("/api/wholesalers", wholesalerRoutes)
app.use("/api/audit", auditRoutes)
app.use("/api/users", userRoutes)

// API info endpoint
app.get("/api", (req, res) => {
  res.json({
    message: "Retail Operations API",
    version: "1.0.0",
    endpoints: {
      auth: "/api/auth",
      products: "/api/products",
      sales: "/api/sales",
      wholesalers: "/api/wholesalers",
      audit: "/api/audit",
      users: "/api/users",
    },
    documentation: "/api/docs",
  })
})

// Error handling middleware (must be last)
app.use(notFound)
app.use(errorHandler)

const PORT = process.env.PORT || 5000

// Start server
if (process.env.NODE_ENV !== "test") {
  app.listen(PORT, () => {
    console.log("🚀 Server running on port", PORT)
    console.log("📊 Environment:", process.env.NODE_ENV)
    console.log("🔗 Health check: http://localhost:" + PORT + "/health")
    console.log("🧪 API endpoint: http://localhost:" + PORT + "/api")
  })
}

export default app
