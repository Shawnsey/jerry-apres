-- Badges earned before there were packs get theirs now.
insert into public.user_packs (user_id, badge_id, pack_id)
select user_id, badge_id, 'first-tracks' from public.user_badges
on conflict do nothing;
