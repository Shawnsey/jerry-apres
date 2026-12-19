import { supabase } from './supabase';
import type { Database } from './database.types';

export const USERNAME = /^[a-z0-9_]{3,20}$/;

export async function saveProfile(id: string, patch: Database['public']['Tables']['profiles']['Update']) {
  const { error } = await supabase.from('profiles').update(patch).eq('id', id);
  if (error) throw new Error(error.code === '23505' ? 'That username is taken.' : error.message);
}

export async function savePreferences(id: string, patch: Database['public']['Tables']['preferences']['Update']) {
  const { error } = await supabase.from('preferences').update(patch).eq('user_id', id);
  if (error) throw error;
}

export const MOUNTAINS = [
  { value: 'blue', label: 'Blue Mountain' },
  { value: 'loon', label: 'Loon' },
];
