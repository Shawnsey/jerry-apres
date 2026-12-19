// "Sam started sharing": pushes to accepted friends after the caller starts a
// live location session. Recipients are decided here, never by the client.
import { createClient } from 'jsr:@supabase/supabase-js@2';

const QUIET_MINUTES = 30; // one push per rider per half hour, however often they toggle

Deno.serve(async (req) => {
  const url = Deno.env.get('SUPABASE_URL')!;
  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const jwt = req.headers.get('Authorization')?.replace('Bearer ', '') ?? '';
  const { data: { user } } = await admin.auth.getUser(jwt);
  if (!user) return new Response('unauthorized', { status: 401 });

  const reply = (sent: number) => Response.json({ sent });

  const { data: live } = await admin.from('live_locations').select('user_id')
    .eq('user_id', user.id).gt('expires_at', new Date().toISOString()).maybeSingle();
  if (!live) return reply(0);

  const { data: state } = await admin.from('push_state').select('last_share_push_at')
    .eq('user_id', user.id).maybeSingle();
  if (state && Date.now() - Date.parse(state.last_share_push_at) < QUIET_MINUTES * 60_000) return reply(0);

  const { data: links } = await admin.from('friendships').select('requester_id, addressee_id')
    .eq('status', 'accepted').or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`);
  const friends = (links ?? []).map((l) => (l.requester_id === user.id ? l.addressee_id : l.requester_id));
  if (!friends.length) return reply(0);

  const { data: tokens } = await admin.from('push_tokens').select('token').in('user_id', friends);
  if (!tokens?.length) return reply(0);

  const { data: me } = await admin.from('profiles').select('display_name').eq('id', user.id).single();
  await admin.from('push_state').upsert({ user_id: user.id, last_share_push_at: new Date().toISOString() });

  // Expo accepts at most 100 messages per request.
  for (let i = 0; i < tokens.length; i += 100) {
    const res = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(tokens.slice(i, i + 100).map(({ token }) => ({
        to: token,
        title: 'Jerry Après',
        body: `${me?.display_name ?? 'A friend'} started sharing their spot.`,
      }))),
    });
    if (!res.ok) console.error('push failed', res.status, await res.text());
  }
  return reply(tokens.length);
});
