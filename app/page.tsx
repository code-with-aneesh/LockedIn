import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'

export const instant = false

const steps = [
  {
    title: 'Form your crew',
    body: 'Create a group and invite friends with a 6-character code. Five people max — small enough that everyone notices when you vanish.',
  },
  {
    title: 'Declare your commitment',
    body: 'Each person locks in one real commitment: 6am runs, thesis chapter, no doomscrolling after 10pm. Daily or weekly, your call.',
  },
  {
    title: 'Check in or get caught',
    body: 'One tap proves you did the thing. Your group sees the board — who locked in today, who is three days quiet. No hiding.',
  },
]

export default async function Home() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  return (
    <main className="flex min-h-screen flex-col bg-[#101012] text-neutral-100">
      {/* Nav */}
      <nav className="flex items-center justify-between border-b border-[#990000]/30 px-6 py-5 sm:px-10">
        <span className="text-lg font-bold tracking-tight">
          Locked<span className="text-[#FFC72C]">In</span>
        </span>
        {user ? (
          <Link
            href="/dashboard"
            className="rounded-full bg-[#990000] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#b40000]"
          >
            Go to dashboard
          </Link>
        ) : (
          <Link
            href="/login"
            className="rounded-full border border-[#FFC72C]/50 px-5 py-2 text-sm font-medium text-[#FFC72C] transition hover:border-[#FFC72C]"
          >
            Sign in
          </Link>
        )}
      </nav>

      {/* Hero */}
      <section className="relative mx-auto flex w-full max-w-4xl flex-col items-center gap-6 overflow-hidden px-6 pt-16 pb-20 text-center sm:pt-24">
        {/* cardinal glow */}
        <div
          aria-hidden
          className="pointer-events-none absolute -top-40 left-1/2 h-96 w-[48rem] -translate-x-1/2 rounded-full bg-[#990000]/25 blur-[120px]"
        />
        <p className="relative rounded-full border border-[#FFC72C]/40 bg-[#FFC72C]/10 px-4 py-1 text-xs font-semibold tracking-widest text-[#FFC72C]">
          GROUP ACCOUNTABILITY, NOT ANOTHER HABIT TRACKER
        </p>
        <h1 className="relative max-w-2xl text-4xl font-bold leading-tight tracking-tight sm:text-6xl">
          You quit when nobody&apos;s watching.
          <span className="text-[#FFC72C]"> So have people watching.</span>
        </h1>
        <p className="relative max-w-xl text-lg text-neutral-400">
          LockedIn pairs you with a small group, holds you to one real
          commitment each, and shows everyone who actually did the work today.
        </p>
        <div className="relative flex flex-col gap-3 pt-2 sm:flex-row">
          <Link
            href="/login"
            className="rounded-full bg-[#990000] px-8 py-3 text-base font-semibold text-white shadow-lg shadow-[#990000]/30 transition hover:bg-[#b40000]"
          >
            Start a group
          </Link>
          <Link
            href="/login"
            className="rounded-full border border-neutral-700 px-8 py-3 text-base font-medium transition hover:border-[#FFC72C]/60 hover:text-[#FFC72C]"
          >
            Join with a code
          </Link>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto grid w-full max-w-5xl gap-6 px-6 pb-24 sm:grid-cols-3">
        {steps.map((s, i) => (
          <div
            key={s.title}
            className="rounded-2xl border border-[#990000]/40 bg-[#1a1518] p-6"
          >
            <span className="text-sm font-bold text-[#FFC72C]">0{i + 1}</span>
            <h3 className="mt-2 text-lg font-semibold">{s.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-neutral-400">
              {s.body}
            </p>
            <div className="mt-4 h-1 w-10 rounded-full bg-[#990000]" />
          </div>
        ))}
      </section>

      <footer className="mt-auto border-t border-[#990000]/30 px-6 py-6 text-center text-xs tracking-wide text-neutral-500">
        LockedIn — commit. check in. don&apos;t break the chain. ·
        <span className="text-[#FFC72C]"> Fight On.</span>
      </footer>
    </main>
  )
}
