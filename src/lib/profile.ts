import { supabase } from './supabase';
import type { Database } from './database.types';

export const USERNAME = /^[a-z0-9_]{3,20}$/;

export async function saveProfile(id: string, patch: Database['public']['Tables']['profiles']['Update']) {
  const { error } = await supabase.from('profiles').update(patch).eq('id', id);
  if (!error) return;
  if (error.code === '23505' || error.message.includes('username_not_reserved')) throw new Error('That username is taken.');
  if (error.message.includes('display_name_readable')) throw new Error("That name has characters we can't show. Try a simpler one.");
  throw new Error(error.message);
}

export async function savePreferences(id: string, patch: Database['public']['Tables']['preferences']['Update']) {
  const { error } = await supabase.from('preferences').update(patch).eq('user_id', id);
  if (error) throw error;
}
