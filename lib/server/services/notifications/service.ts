import nodemailer from 'nodemailer'
import { getServerEnv } from '@/lib/server/config/env'

export type NotificationCapabilities = {
  smtpConfigured: boolean
}

type EmailMessage = {
  to: string
  subject: string
  text: string
  html?: string
}

function parseSecureFlag(value: string) {
  return value.trim().toLowerCase() !== 'false'
}

function getSmtpConfig() {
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
    host: env.SMTP_HOST,
    port: Number.parseInt(env.SMTP_PORT, 10) || 0,
    user: env.SMTP_USER,
    password: env.SMTP_PASSWORD,
    fromEmail: env.SMTP_FROM_EMAIL,
    fromName: env.SMTP_FROM_NAME,
    secure: parseSecureFlag(env.SMTP_SECURE),
  }
}

export function getNotificationCapabilities(): NotificationCapabilities {
  const { smtpConfigured } = getSmtpConfig()

  return {
    smtpConfigured,
  }
}

export async function sendEmailMessage(message: EmailMessage) {
  const smtp = getSmtpConfig()

  if (!smtp.smtpConfigured) {
    throw new Error('SMTP is not configured.')
  }

  const transporter = nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: smtp.secure,
    auth: {
      user: smtp.user,
      pass: smtp.password,
    },
  })

  const from = smtp.fromName
    ? `${smtp.fromName} <${smtp.fromEmail}>`
    : smtp.fromEmail

  await transporter.sendMail({
    from,
    to: message.to,
    subject: message.subject,
    text: message.text,
    html: message.html,
  })
}