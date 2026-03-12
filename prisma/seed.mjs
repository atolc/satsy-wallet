import bcrypt from 'bcrypt'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function run() {
  const email = process.env.DEMO_USER_EMAIL || ''
  const password = process.env.DEMO_USER_PASSWORD || ''
  const name = process.env.DEMO_USER_NAME || 'Demo User'

  if (!email || !password) {
    console.log('Skipping demo user seed: DEMO_USER_EMAIL or DEMO_USER_PASSWORD is missing.')
    return
  }

  const normalizedEmail = email.trim().toLowerCase()
  const passwordHash = await bcrypt.hash(password, 12)

  await prisma.user.upsert({
    where: { email: normalizedEmail },
    update: {
      name,
      passwordHash,
    },
    create: {
      name,
      email: normalizedEmail,
      passwordHash,
    },
  })

  console.log(`Demo user ready: ${normalizedEmail}`)
}

run()
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
