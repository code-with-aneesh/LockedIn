import Link from 'next/link'
import { signInWithOtp } from './actions'

export const instant = false

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; sent?: string }>
}) {
  const { error, sent } = await searchParams
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 p-4">
      <div className="w-full max-w-sm rounded-2xl border p-8 shadow-sm">
        <h1 className="mb-6 text-center text-2xl font-bold">LockedIn</h1>
        {sent && (
          <p className="mb-4 rounded-md bg-green-50 p-3 text-sm text-green-800">
            Check your inbox for a login link.
          </p>
        )}
        {error && (
          <p className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-800">
            {decodeURIComponent(error)}
          </p>
        )}
        <form action={signInWithOtp} className="flex flex-col gap-4">
          <input
            type="email"
            name="email"
            required
            placeholder="you@example.com"
            className="rounded-md border px-3 py-2"
          />
          <button
            type="submit"
            className="rounded-md bg-black px-3 py-2 text-white hover:opacity-90"
          >
            Email me a login link
          </button>
        </form>
      </div>
      <Link href="/dashboard" className="text-sm underline">
        Go to dashboard
      </Link>
    </main>
  )
}
