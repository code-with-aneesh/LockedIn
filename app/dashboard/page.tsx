import { createClient } from '@/lib/supabase/server'
import { signOut } from './actions'

export const instant = false

export default async function DashboardPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-4">
      <h1 className="text-2xl font-bold">Dashboard</h1>
      <p className="text-sm text-gray-600">
        Signed in as {user?.email ?? 'anonymous'}
      </p>
      <form action={signOut}>
        <button className="rounded-md border px-3 py-2 text-sm hover:bg-gray-50">
          Sign out
        </button>
      </form>
    </main>
  )
}
