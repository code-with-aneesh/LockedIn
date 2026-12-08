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
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 bg-[#101012] p-4 text-neutral-100">
      <Link href="/" className="text-2xl font-bold tracking-tight">
        Locked<span className="text-[#FFC72C]">In</span>
      </Link>
      <div className="w-full max-w-sm rounded-2xl border border-[#990000]/40 bg-[#1a1518] p-8 shadow-xl shadow-black/40">
        <h1 className="mb-6 text-center text-xl font-semibold">
          Sign in to your board
        </h1>
        {sent && (
          <p className="mb-4 rounded-md border border-[#FFC72C]/40 bg-[#FFC72C]/10 p-3 text-sm text-[#FFC72C]">
            Check your inbox for a login link.
          </p>
        )}
        {error && (
          <p className="mb-4 rounded-md bg-[#990000]/30 p-3 text-sm text-red-200">
            {decodeURIComponent(error)}
          </p>
        )}
        <form action={signInWithOtp} className="flex flex-col gap-4">
          <input
            type="email"
            name="email"
            required
            placeholder="you@usc.edu"
            className="rounded-md border border-neutral-700 bg-[#101012] px-3 py-2 placeholder:text-neutral-500 focus:border-[#FFC72C] focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-md bg-[#990000] px-3 py-2 font-semibold text-white transition hover:bg-[#b40000]"
          >
            Email me a login link
          </button>
        </form>
      </div>
      <Link href="/" className="text-sm text-neutral-500 underline hover:text-[#FFC72C]">
        Back to home
      </Link>
    </main>
  )
}
