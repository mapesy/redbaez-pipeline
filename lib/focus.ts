// Rule-based scoring for the "Focus today" panel.
// Inputs: a lead row. Output: a numeric score + the human-readable reasons that drove it.
// Pure function, no DB calls, easy to test and tune.

export type LeadForScoring = {
  id: string
  company: string
  stage: string
  offering: string
  source: string | null
  signal: string | null
  created_at: string
  updated_at: string
}

export type FocusReason = {
  label: string
  weight: number
}

const stageBaseScore: Record<string, number> = {
  meeting_set: 35,
  replied: 28,
  reached_out: 10,
  dormant: 8,
  won: 4,
  lost: 0,
}

function daysSince(iso: string): number {
  return Math.floor((Date.now() - new Date(iso).getTime()) / (1000 * 60 * 60 * 24))
}

export function scoreLead(lead: LeadForScoring): { score: number; reasons: FocusReason[] } {
  const reasons: FocusReason[] = []
  let score = stageBaseScore[lead.stage] ?? 0

  const ageInStage = daysSince(lead.updated_at)
  const ageOverall = daysSince(lead.created_at)

  // Stage-specific narrative reasons.
  if (lead.stage === 'meeting_set') {
    reasons.push({ label: 'Meeting set — prep needed', weight: 35 })
  } else if (lead.stage === 'replied') {
    reasons.push({ label: 'Replied — your move', weight: 28 })
  } else if (lead.stage === 'reached_out') {
    if (ageInStage >= 21) {
      const bump = 12
      score += bump
      reasons.push({ label: `Silent ${ageInStage} days — chase or drop`, weight: bump })
    } else if (ageInStage >= 7) {
      reasons.push({ label: `Awaiting reply ${ageInStage}d`, weight: 10 })
    } else {
      reasons.push({ label: 'Recently reached out', weight: 10 })
    }
  } else if (lead.stage === 'dormant') {
    if (lead.source === 'gmail_archive_sweep') {
      const bump = 10
      score += bump
      reasons.push({ label: 'Historic relationship — re-engage', weight: bump })
    } else {
      reasons.push({ label: 'Dormant', weight: 8 })
    }
  }

  // New-since-yesterday gets a small bonus so freshly added leads surface.
  if (ageOverall < 1) {
    score += 5
    reasons.push({ label: 'New today', weight: 5 })
  }

  // Offering clarity — clearer is better.
  if (lead.offering === 'unclear') {
    score -= 3
  } else {
    score += 2
  }

  // Maples6 explicit signal carries weight.
  if (lead.signal && /maples6/i.test(lead.signal)) {
    const bump = 6
    score += bump
    reasons.push({ label: 'Confirmed Maples6 client', weight: bump })
  }

  // Sort reasons by weight desc so the most important shows first.
  reasons.sort((a, b) => b.weight - a.weight)

  return { score, reasons }
}

export function pickFocus(leads: LeadForScoring[], n = 5) {
  return leads
    .map((lead) => ({ lead, ...scoreLead(lead) }))
    .filter((x) => x.lead.stage !== 'lost' && x.lead.stage !== 'won')
    .sort((a, b) => b.score - a.score)
    .slice(0, n)
}
