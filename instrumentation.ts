import { ensureNodeWalletReady } from '@/lib/server/services/wallet/service'

export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    await ensureNodeWalletReady()
  }
}