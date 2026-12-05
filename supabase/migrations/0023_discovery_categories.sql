insert into public.event_categories(name,slug,sort_order) values
('Arts & Culture','arts-culture',14),
('Nightlife','nightlife',15)
on conflict(slug) do nothing;
