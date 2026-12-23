-- Each mountain's badges have their own art, named after the badge (src/pixel/badges.json).
update public.badges set sprite = id
where id in ('blue-base', 'blue-summit', 'blue-apres', 'loon-base', 'loon-summit', 'loon-apres');
