import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { WalletPageClient } from '@/components/wallet/wallet-page-client'
import { getSessionCookieName, getSessionStateByToken } from '@/lib/server/services/auth/service'

export default async function WalletPage() {
  const cookieStore = await cookies()
  const sessionToken = cookieStore.get(getSessionCookieName())?.value

  if (!sessionToken) {
    redirect('/login')
  }

  const sessionState = await getSessionStateByToken(sessionToken)
  if (!sessionState) {
    redirect('/login')
  }

  return <WalletPageClient />
}
