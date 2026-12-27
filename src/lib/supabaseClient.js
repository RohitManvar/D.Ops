import { createClient } from '@supabase/supabase-js'
import { isDemo, demoOnly } from './demo/mode'
import { demoClient } from './demo/client'

// Without credentials createClient throws and the whole app goes blank, so fall
// back to a signed-out client and let the landing page offer the demo.
const signedOut = {
  ...demoClient,
  auth: { ...demoClient.auth, getSession: async () => ({ data: { session: null }, error: null }) },
}

const pickClient = () => {
  if (isDemo) return demoClient
  if (demoOnly) return signedOut
  return createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY)
}

export const supabase = pickClient()
