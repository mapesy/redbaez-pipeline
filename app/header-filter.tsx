'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { useState, useRef, useEffect } from 'react'

type Option = { value: string; label: string; count?: number }

export function HeaderFilter({
  label,
  paramKey,
  options,
}: {
  label: string
  paramKey: string
  options: Option[]
}) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const current = searchParams.get(paramKey)
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    if (open) document.addEventListener('mousedown', onClickOutside)
    return () => document.removeEventListener('mousedown', onClickOutside)
  }, [open])

  function pick(value: string | null) {
    const params = new URLSearchParams(searchParams.toString())
    if (value === null) params.delete(paramKey)
    else params.set(paramKey, value)
    router.push(`/?${params.toString()}`)
    setOpen(false)
  }

  const isActive = !!current

  return (
    <div ref={ref} className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`inline-flex items-center gap-1 text-[11px] uppercase tracking-[2px] font-semibold transition ${
          isActive ? 'text-[#FF3333]' : 'text-zinc-400 hover:text-white'
        }`}
      >
        {label}
        <span className="text-[10px] opacity-70">▾</span>
        {isActive && <span className="w-1.5 h-1.5 bg-[#FF3333] rounded-full ml-1"></span>}
      </button>
      {open && (
        <div className="absolute top-full left-0 mt-1 z-20 bg-[#20070a] border border-[#FF3333]/30 rounded shadow-xl min-w-[180px] py-1">
          <button
            type="button"
            onClick={() => pick(null)}
            className={`w-full text-left text-xs px-3 py-2 hover:bg-[#FF3333]/15 transition ${
              !current ? 'text-[#FF3333] font-bold' : 'text-zinc-300'
            }`}
          >
            All {options.length > 0 && <span className="text-zinc-500 ml-1">· {options.reduce((s, o) => s + (o.count ?? 0), 0)}</span>}
          </button>
          <div className="h-px bg-zinc-800 my-1" />
          {options.map((o) => (
            <button
              key={o.value}
              type="button"
              onClick={() => pick(o.value)}
              className={`w-full text-left text-xs px-3 py-2 hover:bg-[#FF3333]/15 transition flex items-center justify-between ${
                current === o.value ? 'text-[#FF3333] font-bold' : 'text-zinc-300'
              }`}
            >
              <span>{o.label}</span>
              {o.count !== undefined && <span className="text-zinc-500 text-[10px] ml-2">{o.count}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
