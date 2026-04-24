'use client'

import { createClient } from '@/lib/supabase/client'
import { useEffect, useState } from 'react'

type Status = 'loading' | 'ok' | 'error'

export default function Home() {
  const [status, setStatus] = useState<Status>('loading')
  const [leadCount, setLeadCount] = useState<number | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  useEffect(() => {
    const supabase = createClient()
    supabase
      .from('leads')
      .select('*', { count: 'exact', head: true })
      .then(({ count, error }) => {
        if (error) {
          setStatus('error')
          setErrorMsg(error.message)
        } else {
          setStatus('ok')
          setLeadCount(count ?? 0)
        }
      })
  }, [])

  return (
    <main className="min-h-screen bg-[#140205] text-white p-12 flex items-start justify-center">
      <div className="w-full max-w-2xl pt-12">
        <div className="text-[#FF3333] text-[11px] font-bold tracking-[3px] uppercase mb-6 inline-block border border-[#FF3333] px-3 py-1.5 rounded">
          Redbaez Pipeline · Phase 1
        </div>
        <h1 className="text-6xl font-black mb-10 leading-none tracking-tight">
          Connection<br />check.
        </h1>
        <div className="space-y-4 text-lg">
          <div className="flex items-center gap-3">
            <span className="text-zinc-400 text-sm uppercase tracking-widest font-semibold">Supabase</span>
            {status === 'loading' && <span className="text-zinc-500">checking…</span>}
            {status === 'ok' && <span className="text-green-400">connected</span>}
            {status === 'error' && <span className="text-[#FF3333]">error</span>}
          </div>
          {status === 'ok' && (
            <div className="flex items-baseline gap-3">
              <span className="text-zinc-400 text-sm uppercase tracking-widest font-semibold">Leads in pipeline</span>
              <span className="text-4xl font-black text-[#FF3333]">{leadCount}</span>
            </div>
          )}
          {status === 'error' && (
            <div className="text-red-400 bg-red-950/30 border border-red-900 rounded p-4 text-sm font-mono">
              {errorMsg}
            </div>
          )}
        </div>
        <div className="mt-16 text-xs text-zinc-500 tracking-wide">
          Next: magic-link auth, then a lead-creation form, then Gmail ingestion.
        </div>
      </div>
    </main>
  )
}
