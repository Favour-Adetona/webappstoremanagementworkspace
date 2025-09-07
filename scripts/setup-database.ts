import { execSync } from "child_process"

async function setupDatabase() {
  console.log("🚀 Setting up database for Retail Operations System...\n")

  try {
    // Step 1: Generate Prisma Client
    console.log("📦 Generating Prisma Client...")
    execSync("cd backend/backend-main && npx prisma generate", { stdio: "inherit" })

    // Step 2: Push database schema
    console.log("🗄️  Pushing database schema...")
    execSync("cd backend/backend-main && npx prisma db push", { stdio: "inherit" })

    // Step 3: Seed the database
    console.log("🌱 Seeding database with initial data...")
    execSync("cd backend/backend-main && npx prisma db seed", { stdio: "inherit" })

    console.log("\n✅ Database setup completed successfully!")
    console.log("\n📋 Default Users Created:")
    console.log('   👤 Admin: username="admin", password="admin"')
    console.log('   👤 Staff: username="staff", password="staff"')
    console.log("\n🏪 Sample data includes:")
    console.log("   • 5 sample products (health/pharmacy items)")
    console.log("   • 2 sample wholesalers")
    console.log("   • Product categories and inventory")
  } catch (error) {
    console.error("❌ Database setup failed:", error)
    process.exit(1)
  }
}

setupDatabase()
