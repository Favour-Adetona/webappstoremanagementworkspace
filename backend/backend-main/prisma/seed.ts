import { PrismaClient, Role } from "@prisma/client"
import bcrypt from "bcryptjs"

const prisma = new PrismaClient()

async function main() {
  console.log("🌱 Starting database seed...")

  // Create default users
  const hashedAdminPassword = await bcrypt.hash("admin", 12)
  const hashedStaffPassword = await bcrypt.hash("staff", 12)

  const adminUser = await prisma.user.upsert({
    where: { username: "admin" },
    update: {},
    create: {
      username: "admin",
      email: "admin@retailops.com",
      name: "Admin User",
      password: hashedAdminPassword,
      role: Role.ADMIN,
    },
  })

  const staffUser = await prisma.user.upsert({
    where: { username: "staff" },
    update: {},
    create: {
      username: "staff",
      email: "staff@retailops.com",
      name: "Staff User",
      password: hashedStaffPassword,
      role: Role.STAFF,
    },
  })

  console.log("👥 Created users:", { adminUser: adminUser.username, staffUser: staffUser.username })

  // Create sample products
  const products = [
    {
      name: "Hand Sanitizer",
      description: "Antibacterial hand sanitizer gel",
      category: "Liquids",
      packaging: "Bottles (Plastic)",
      price: 5000,
      stock: 50,
      lowStockThreshold: 10,
      expiryDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
      barcode: "1234567890123",
    },
    {
      name: "Vitamin C Tablets",
      description: "Vitamin C supplement tablets",
      category: "Solids",
      packaging: "Tablets (strips)",
      price: 12000,
      stock: 30,
      lowStockThreshold: 5,
      expiryDate: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000),
      barcode: "1234567890124",
    },
    {
      name: "Moisturizing Cream",
      description: "Daily moisturizing cream for dry skin",
      category: "Semi-Solids/Creams",
      packaging: "Tubes",
      price: 8500,
      stock: 25,
      lowStockThreshold: 5,
      expiryDate: new Date(Date.now() + 240 * 24 * 60 * 60 * 1000),
      barcode: "1234567890125",
    },
    {
      name: "Pain Relief Spray",
      description: "Topical pain relief spray",
      category: "Sprays & Inhalables",
      packaging: "Aerosol Cans",
      price: 15000,
      stock: 15,
      lowStockThreshold: 3,
      expiryDate: new Date(Date.now() + 120 * 24 * 60 * 60 * 1000),
      barcode: "1234567890126",
    },
    {
      name: "Eye Drops",
      description: "Lubricating eye drops",
      category: "Drops & Applicators",
      packaging: "Droppers",
      price: 9000,
      stock: 8,
      lowStockThreshold: 10,
      expiryDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
      barcode: "1234567890127",
    },
  ]

  for (const productData of products) {
    await prisma.product.upsert({
      where: { barcode: productData.barcode },
      update: {},
      create: productData,
    })
  }

  console.log("📦 Created products:", products.length)

  // Create sample wholesalers
  const wholesalers = [
    {
      name: "MediSupply Inc.",
      contact: "contact@medisupply.com",
      phone: "123-456-7890",
      email: "orders@medisupply.com",
      address: "123 Medical District, Lagos",
      expectedDelivery: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      capitalSpent: 250000,
    },
    {
      name: "HealthGoods Distributors",
      contact: "orders@healthgoods.com",
      phone: "987-654-3210",
      email: "sales@healthgoods.com",
      address: "456 Pharmacy Lane, Abuja",
      expectedDelivery: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      capitalSpent: 320000,
    },
  ]

  for (const wholesalerData of wholesalers) {
    // Check if a wholesaler with the same contact exists
    const existing = await prisma.wholesaler.findFirst({
      where: { contact: wholesalerData.contact },
    })

    if (existing) {
      await prisma.wholesaler.update({
        where: { id: existing.id },
        data: wholesalerData,
      })
    } else {
      await prisma.wholesaler.create({
        data: wholesalerData,
      })
    }
  }

  console.log("🏢 Created wholesalers:", wholesalers.length)
  console.log("✅ Database seed completed successfully!")
}

main()
  .catch((e) => {
    console.error("❌ Error during seed:", e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
