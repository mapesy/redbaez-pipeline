'use client'

import { updateStage } from './actions'

const stageLabels: Record<string, string> = {
  reached_out: 'Reached out',
  replied: 'Replied',
  meeting_set: 'Meeting set',
  won: 'Won',
  lost: 'Lost',
  dormant: 'Dormant',
}

export function StageSelect({ leadId, current }: { leadId: string; current: string }) {
  return (
    <form action={updateStage} className="inline">
      <input type="hidden" name="id" value={leadId} />
      <select
        name="stage"
        defaultValue={current}
        onChange={(e) => e.currentTarget.form?.requestSubmit()}
        className="bg-transparent text-xs font-bold uppercase tracking-wider text-[#FF3333] cursor-pointer focus:outline-none"
      >
        {Object.entries(stageLabels).map(([value, label]) => (
          <option key={value} value={value} className="bg-[#20070a]">
            {label}
          </option>
        ))}
      </select>
    </form>
  )
}
