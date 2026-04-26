'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

type Stage = 'reached_out' | 'replied' | 'meeting_set' | 'won' | 'lost' | 'dormant'
type Offering = 'aiden' | 'redbaez' | 'both' | 'maples6' | 'unclear'

export async function createLead(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const company = formData.get('company')?.toString().trim()
  if (!company) return

  const sector = formData.get('sector')?.toString().trim() || null
  const signal = formData.get('signal')?.toString().trim() || null
  const stage = (formData.get('stage')?.toString() || 'reached_out') as Stage
  const offering = (formData.get('offering')?.toString() || 'unclear') as Offering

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

export async function deleteLead(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const id = formData.get('id')?.toString()
  if (!id) return

  const { error } = await supabase.from('leads').delete().eq('id', id)
  if (error) {
    console.error('deleteLead error:', error)
    throw new Error(error.message)
  }
  // Cascade is configured on contacts and activities, so they go too.
  revalidatePath('/')
}

export async function updateStage(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const id = formData.get('id')?.toString()
  const stage = formData.get('stage')?.toString() as Stage | undefined
  if (!id || !stage) return

  const { error } = await supabase.from('leads').update({ stage }).eq('id', id)
  if (error) {
    console.error('updateStage error:', error)
    throw new Error(error.message)
  }
  revalidatePath('/')
}

export async function logLinkedinDm(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const company = formData.get('company')?.toString().trim()
  const personName = formData.get('person')?.toString().trim()
  const message = formData.get('message')?.toString().trim()
  if (!company || !personName || !message) return

  const direction = (formData.get('direction')?.toString() || 'outbound') as 'outbound' | 'inbound'
  const offering = (formData.get('offering')?.toString() || 'unclear') as Offering
  const linkedinUrl = formData.get('linkedin_url')?.toString().trim() || null

  // Find an existing lead by exact company name (case-insensitive).
  const { data: existing } = await supabase
    .from('leads')
    .select('id, stage')
    .ilike('company', company)
    .limit(1)
    .maybeSingle()

  let leadId: string

  if (existing) {
    leadId = existing.id
    // If we received a reply on an outbound-only lead, bump the stage.
    if (direction === 'inbound' && existing.stage === 'reached_out') {
      await supabase.from('leads').update({ stage: 'replied' }).eq('id', leadId)
    }
  } else {
    const { data: newLead, error: leadErr } = await supabase
      .from('leads')
      .insert({
        company,
        offering,
        stage: direction === 'outbound' ? 'reached_out' : 'replied',
        owner: user.email,
        source: 'linkedin',
        signal: 'First contact via LinkedIn',
      })
      .select('id')
      .single()

    if (leadErr || !newLead) {
      console.error('logLinkedinDm lead create error:', leadErr)
      throw new Error(leadErr?.message ?? 'lead create failed')
    }
    leadId = newLead.id
  }

  // Find or create the contact.
  const { data: existingContact } = await supabase
    .from('contacts')
    .select('id')
    .eq('lead_id', leadId)
    .ilike('full_name', personName)
    .limit(1)
    .maybeSingle()

  let contactId: string | null = null

  if (existingContact) {
    contactId = existingContact.id
    if (linkedinUrl) {
      await supabase.from('contacts').update({ linkedin: linkedinUrl }).eq('id', contactId)
    }
  } else {
    const { data: newContact } = await supabase
      .from('contacts')
      .insert({
        lead_id: leadId,
        full_name: personName,
        linkedin: linkedinUrl,
      })
      .select('id')
      .single()
    contactId = newContact?.id ?? null
  }

  // Log the DM as an activity.
  const { error: actErr } = await supabase.from('activities').insert({
    lead_id: leadId,
    contact_id: contactId,
    type: 'linkedin',
    direction,
    body: message,
    source: 'manual_paste',
  })

  if (actErr) {
    console.error('logLinkedinDm activity error:', actErr)
    throw new Error(actErr.message)
  }

  revalidatePath('/')
}
