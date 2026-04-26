import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { createLead, logLinkedinDm, deleteLead } from './actions'
import { StageSelect } from './stage-select'
import { HeaderFilter } from './header-filter'
import { pickFocus } from '@/lib/focus'

const stageLabels: Record<string, string> = {
  reached_out: 'Reached out',
  replied: 'Replied',
  meeting_set: 'Meeting set',
  won: 'Won',
  lost: 'Lost',
  dormant: 'Dormant',
}

const offeringLabels: Record<string, string> = {
  aiden: 'AIDEN',
  redbaez: 'Redbaez',
  both: 'Both',
  maples6: 'Maples6',
  unclear: 'Unclear',
}

const offeringStyles: Record<string, string> = {
  aiden: 'bg-[#FF3333]/15 text-[#FF3333] border-[#FF3333]/40',
  redbaez: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  both: 'bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-500/30',
  maples6: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
  unclear: 'bg-zinc-700/30 text-zinc-400 border-zinc-700/40',
}

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ stage?: string; offering?: string }>
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: leads } = await supabase
    .from('leads')
    .select('id, company, sector, stage, offering, signal, source, owner, updated_at, created_at')
    .order('updated_at', { ascending: false })

  const params = await searchParams
  const allLeads = leads ?? []

  // Apply column filters from URL params.
  const filtered = allLeads.filter((l) => {
    if (params.stage && l.stage !== params.stage) return false
    if (params.offering && l.offering !== params.offering) return false
    return true
  })

  const dayAgo = Date.now() - 24 * 60 * 60 * 1000
  const newCount = allLeads.filter((l) => new Date(l.created_at).getTime() > dayAgo).length

  const focusList = pickFocus(allLeads, 5)

  // Counts per stage and offering for the header dropdown menus.
  const stageCounts = new Map<string, number>()
  const offeringCounts = new Map<string, number>()
  for (const l of allLeads) {
    stageCounts.set(l.stage, (stageCounts.get(l.stage) ?? 0) + 1)
    offeringCounts.set(l.offering, (offeringCounts.get(l.offering) ?? 0) + 1)
  }
  const stageOptions = Object.entries(stageLabels).map(([value, label]) => ({
    value, label, count: stageCounts.get(value) ?? 0,
  }))
  const offeringOptions = Object.entries(offeringLabels).map(([value, label]) => ({
    value, label, count: offeringCounts.get(value) ?? 0,
  }))

  return (
    <main className="min-h-screen bg-[#140205] text-white p-6 lg:p-8">
      <div className="w-full max-w-7xl mx-auto">
        <div className="flex items-start justify-between mb-10">
          <div>
            <div className="text-[#FF3333] text-[11px] font-bold tracking-[3px] uppercase mb-3 inline-block border border-[#FF3333] px-3 py-1 rounded">
              Redbaez Pipeline
            </div>
            <h1 className="text-6xl font-black leading-none tracking-tight mt-3">
              Pipeline.
            </h1>
          </div>
          <div className="text-xs text-zinc-500 mt-2">{user.email}</div>
        </div>

        {focusList.length > 0 && (
          <section className="mb-12">
            <div className="flex items-baseline gap-3 mb-3">
              <h2 className="text-xs text-zinc-400 uppercase tracking-[2px] font-semibold">
                Focus today
              </h2>
              <span className="text-[10px] text-zinc-600 tracking-wider">
                top {focusList.length} ranked by stage, recency and offering
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {focusList.map(({ lead, score, reasons }, idx) => (
                <div
                  key={lead.id}
                  className="bg-[#20070a] border border-[#FF3333]/25 rounded p-4 relative"
                >
                  <div className="flex items-baseline justify-between mb-2">
                    <div className="flex items-baseline gap-2">
                      <span className="text-[#FF3333] text-2xl font-black opacity-40 tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <h3 className="text-lg font-bold leading-tight">{lead.company}</h3>
                    </div>
                    <span className={`text-[9px] font-bold uppercase tracking-wider px-2 py-1 rounded border ${offeringStyles[lead.offering] ?? offeringStyles.unclear}`}>
                      {offeringLabels[lead.offering] ?? 'Unclear'}
                    </span>
                  </div>
                  <div className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold mb-2">
                    {stageLabels[lead.stage] ?? lead.stage} · score {score}
                  </div>
                  <ul className="space-y-1 mb-2">
                    {reasons.slice(0, 3).map((r, i) => (
                      <li key={i} className="text-[12px] text-zinc-300 flex items-start gap-2">
                        <span className="text-[#FF3333] mt-1">›</span>
                        <span>{r.label}</span>
                      </li>
                    ))}
                  </ul>
                  {lead.signal && (
                    <div className="text-[11px] text-zinc-500 italic line-clamp-2 mt-2 pt-2 border-t border-zinc-900">
                      {lead.signal}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="mb-12">
          <h2 className="text-xs text-zinc-400 uppercase tracking-[2px] font-semibold mb-3">
            Add lead
          </h2>
          <form action={createLead} className="space-y-2">
            <div className="grid grid-cols-1 md:grid-cols-[2fr_1fr_1fr_1fr_auto] gap-2">
              <input
                name="company"
                required
                placeholder="Company"
                className="bg-[#20070a] border border-[#FF3333]/20 rounded px-3 py-2 text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#FF3333] transition"
              />
              <input
                name="sector"
                placeholder="Sector (e.g. DTC)"
                className="bg-[#20070a] border border-[#FF3333]/20 rounded px-3 py-2 text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#FF3333] transition"
              />
              <select
                name="offering"
                defaultValue="unclear"
                className="bg-[#20070a] border border-[#FF3333]/20 rounded px-3 py-2 text-white focus:outline-none focus:border-[#FF3333] transition"
              >
                {Object.entries(offeringLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
              <select
                name="stage"
                defaultValue="reached_out"
                className="bg-[#20070a] border border-[#FF3333]/20 rounded px-3 py-2 text-white focus:outline-none focus:border-[#FF3333] transition"
              >
                {Object.entries(stageLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="bg-[#FF3333] hover:bg-[#E30613] text-white font-bold px-6 py-2 rounded transition"
              >
                Add
              </button>
            </div>
            <input
              name="signal"
              placeholder="Signal, e.g. £400k seed round, January 2026"
              className="w-full bg-[#20070a] border border-[#FF3333]/20 rounded px-3 py-2 text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#FF3333] transition"
            />
          </form>
        </section>

        <section className="mb-12">
          <h2 className="text-xs text-zinc-400 uppercase tracking-[2px] font-semibold mb-3">
            Log LinkedIn DM
          </h2>
          <form action={logLinkedinDm} className="space-y-2">
            <div className="grid grid-cols-1 md:grid-cols-[1.4fr_1.4fr_1fr_1fr_auto] gap-2">
              <input
                name="person"
                required
                placeholder="Person, e.g. Archie Wilson"
                className="bg-[#20070a] border border-[#FF3333]/20 rounded px-3 py-2 text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#FF3333] transition"
              />
              <input
                name="company"
                required
                placeholder="Company, e.g. Pawd Drinks"
                className="bg-[#20070a] border border-[#FF3333]/20 rounded px-3 py-2 text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#FF3333] transition"
              />
              <select
                name="direction"
                defaultValue="outbound"
                className="bg-[#20070a] border border-[#FF3333]/20 rounded px-3 py-2 text-white focus:outline-none focus:border-[#FF3333] transition"
              >
                <option value="outbound">Sent</option>
                <option value="inbound">Received</option>
              </select>
              <select
                name="offering"
                defaultValue="aiden"
                className="bg-[#20070a] border border-[#FF3333]/20 rounded px-3 py-2 text-white focus:outline-none focus:border-[#FF3333] transition"
              >
                {Object.entries(offeringLabels).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
              <button
                type="submit"
                className="bg-[#FF3333] hover:bg-[#E30613] text-white font-bold px-6 py-2 rounded transition"
              >
                Log
              </button>
            </div>
            <input
              name="linkedin_url"
              placeholder="LinkedIn URL (optional)"
              className="w-full bg-[#20070a] border border-[#FF3333]/20 rounded px-3 py-2 text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#FF3333] transition"
            />
            <textarea
              name="message"
              required
              rows={3}
              placeholder="Paste the DM text. Used for the activity record and later for the RAG layer."
              className="w-full bg-[#20070a] border border-[#FF3333]/20 rounded px-3 py-2 text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#FF3333] transition resize-none"
            />
          </form>
          <div className="text-[11px] text-zinc-600 mt-2">
            If the company already exists as a lead, the DM is logged against it. If not, a new lead is created.
          </div>
        </section>

        <section>
          <div className="flex items-baseline gap-3 mb-4 flex-wrap">
            <h2 className="text-xs text-zinc-400 uppercase tracking-[2px] font-semibold">
              Leads
            </h2>
            <span className="text-3xl font-black text-[#FF3333]">
              {filtered.length}
            </span>
            {filtered.length !== allLeads.length && (
              <span className="text-[10px] text-zinc-500 tracking-wider">of {allLeads.length}</span>
            )}
            {newCount > 0 && (
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded bg-green-500/15 text-green-400 border border-green-500/40">
                {newCount} new since yesterday
              </span>
            )}
            {(params.stage || params.offering) && (
              <a href="/" className="text-[10px] text-zinc-500 hover:text-[#FF3333] underline tracking-wider transition">clear filters</a>
            )}
          </div>

          {filtered.length > 0 ? (
            <div className="border border-zinc-900 rounded overflow-hidden">
              <table className="w-full text-sm table-fixed">
                <colgroup>
                  <col className="w-[18%]" />
                  <col className="w-[12%]" />
                  <col className="w-[10%]" />
                  <col className="w-[12%]" />
                  <col className="w-auto" />
                  <col className="w-[44px]" />
                </colgroup>
                <thead className="bg-[#20070a]">
                  <tr className="text-left text-zinc-400 text-[11px] uppercase tracking-[2px] font-semibold">
                    <th className="px-3 py-3">Company</th>
                    <th className="px-3 py-3">Sector</th>
                    <th className="px-3 py-3">
                      <HeaderFilter label="Offering" paramKey="offering" options={offeringOptions} />
                    </th>
                    <th className="px-3 py-3">
                      <HeaderFilter label="Stage" paramKey="stage" options={stageOptions} />
                    </th>
                    <th className="px-3 py-3">Signal</th>
                    <th className="px-2 py-3"></th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((lead) => {
                    const isNew = new Date(lead.created_at).getTime() > dayAgo
                    return (
                    <tr
                      key={lead.id}
                      className="border-t border-zinc-900 hover:bg-[#20070a]/50 transition"
                    >
                      <td className="px-3 py-3 font-semibold truncate">
                        <span className="inline-flex items-center gap-2 max-w-full">
                          <span className="truncate">{lead.company}</span>
                          {isNew && <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-green-500/15 text-green-400 border border-green-500/40 flex-shrink-0">New</span>}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-zinc-400 truncate">{lead.sector || '-'}</td>
                      <td className="px-3 py-3">
                        <span className={`inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded border ${offeringStyles[lead.offering] ?? offeringStyles.unclear}`}>
                          {offeringLabels[lead.offering] ?? 'Unclear'}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <StageSelect leadId={lead.id} current={lead.stage} />
                      </td>
                      <td className="px-3 py-3 text-zinc-400 text-xs truncate">
                        {lead.signal || '-'}
                      </td>
                      <td className="px-2 py-3 text-right">
                        <form action={deleteLead}>
                          <input type="hidden" name="id" value={lead.id} />
                          <button
                            type="submit"
                            title="Delete this lead"
                            className="text-zinc-500 hover:text-[#FF3333] hover:bg-[#FF3333]/10 transition text-lg leading-none w-7 h-7 rounded inline-flex items-center justify-center"
                          >
                            ×
                          </button>
                        </form>
                      </td>
                    </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-zinc-500 text-sm bg-[#20070a] border border-zinc-900 rounded p-8 text-center">
              {allLeads.length === 0 ? 'No leads yet. Add one above.' : 'No leads match the current filter.'}
            </div>
          )}
        </section>

        <div className="mt-16 text-xs text-zinc-600 tracking-wide">
          Next: edit and move leads between stages · contacts + activity log · Gmail ingestion.
        </div>
      </div>
    </main>
  )
}
