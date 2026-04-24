'use client'

import { createClient } from '@/lib/supabase/client'
import { useState } from 'react'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    const supabase = createClient()
    const { error: signInError } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    })
    setLoading(false)
    if (signInError) {
      setError(signInError.message)
    } else {
      setSent(true)
    }
  }

  return (
    <main className="min-h-screen bg-[#140205] text-white p-12 flex items-center justify-center">
      <div className="w-full max-w-md">
        <div className="text-[#FF3333] text-[11px] font-bold tracking-[3px] uppercase mb-6 inline-block border border-[#FF3333] px-3 py-1.5 rounded">
          Redbaez Pipeline · Sign in
        </div>
        <h1 className="text-5xl font-black mb-8 leading-none tracking-tight">Magic link.</h1>
        {sent ? (
          <div>
            <div className="text-green-400 font-semibold mb-2">Check your inbox.</div>
            <div className="text-sm text-zinc-400">
              We've sent a sign-in link to {email}. Click it on this device to finish.
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@redbaez.com"
              className="w-full bg-[#20070a] border border-[#FF3333]/30 rounded px-4 py-3 text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#FF3333] transition"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#FF3333] hover:bg-[#E30613] text-white font-bold py-3 rounded disabled:opacity-50 transition"
            >
              {loading ? 'Sending…' : 'Send link'}
            </button>
            {error && (
              <div className="text-red-400 text-sm bg-red-950/30 border border-red-900 rounded p-3">
                {error}
              </div>
            )}
          </form>
        )}
        <div className="mt-12 text-xs text-zinc-500 tracking-wide">
          Only authorised Redbaez users can sign in. Link expires in 1 hour.
        </div>
      </div>
    </main>
  )
}
