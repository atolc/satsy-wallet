import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { getSessionCookieName, getSessionStateByToken } from '@/lib/server/services/auth/service'
import { WalletLayoutClient } from '@/components/wallet/wallet-layout-client'

export default async function WalletLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies()
  const sessionToken = cookieStore.get(getSessionCookieName())?.value

  if (!sessionToken) redirect('/login')

  const sessionState = await getSessionStateByToken(sessionToken)
  if (!sessionState) redirect('/login')

  return <WalletLayoutClient>{children}</WalletLayoutClient>
}
