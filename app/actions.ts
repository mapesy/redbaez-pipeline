'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

export async function createLead(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const company = formData.get('company')?.toString().trim()
  if (!company) return

  const sector = formData.get('sector')?.toString().trim() || null
  const signal = formData.get('signal')?.toString().trim() || null
  const stage = (formData.get('stage')?.toString() || 'reached_out') as
    | 'reached_out'
    | 'replied'
    | 'meeting_set'
    | 'won'
    | 'lost'
    | 'dormant'
  const offering = (formData.get('offering')?.toString() || 'unclear') as
    | 'aiden'
    | 'redbaez'
    | 'both'
    | 'unclear'

  const { error } = await supabase.from('leads').insert({
    company,
    sector,
    signal,
    stage,
    offering,
    owner: user.email,
    source: 'manual',
  })

  if (error) {
    console.error('createLead error:', error)
    throw new Error(error.message)
  }

  revalidatePath('/')
}
