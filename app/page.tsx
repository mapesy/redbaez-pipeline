import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

export default async function Home() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const { count } = await supabase
    .from('leads')
    .select('*', { count: 'exact', head: true })

  return (
    <main className="min-h-screen bg-[#140205] text-white p-12 flex items-start justify-center">
      <div className="w-full max-w-2xl pt-12">
        <div className="text-[#FF3333] text-[11px] font-bold tracking-[3px] uppercase mb-6 inline-block border border-[#FF3333] px-3 py-1.5 rounded">
          Redbaez Pipeline · Phase 1
        </div>
        <h1 className="text-6xl font-black mb-10 leading-none tracking-tight">Pipeline.</h1>
        <div className="space-y-4 text-lg">
          <div className="flex items-baseline gap-3">
            <span className="text-zinc-400 text-sm uppercase tracking-widest font-semibold">
              Signed in as
            </span>
            <span className="font-semibold">{user.email}</span>
          </div>
          <div className="flex items-baseline gap-3">
            <span className="text-zinc-400 text-sm uppercase tracking-widest font-semibold">
              Leads
            </span>
            <span className="text-4xl font-black text-[#FF3333]">{count ?? 0}</span>
          </div>
        </div>
        <div className="mt-16 text-xs text-zinc-500 tracking-wide">
          Next: lead-creation form, then Gmail ingestion, then the pipeline view.
        </div>
      </div>
    </main>
  )
}
