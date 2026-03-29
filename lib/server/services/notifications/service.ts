import { getServerEnv } from '@/lib/server/config/env'

export type NotificationCapabilities = {
  smtpConfigured: boolean
}

export function getNotificationCapabilities(): NotificationCapabilities {
  const env = getServerEnv()

  const smtpConfigured = Boolean(
    env.SMTP_HOST &&
    env.SMTP_PORT &&
    env.SMTP_USER &&
    env.SMTP_PASSWORD &&
    env.SMTP_FROM_EMAIL,
  )

  return {
    smtpConfigured,
  }
}