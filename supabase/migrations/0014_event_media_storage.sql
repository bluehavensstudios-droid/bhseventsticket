insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('event-media','event-media',true,5242880,array['image/jpeg','image/png','image/webp'])
on conflict(id) do update set public=true,file_size_limit=5242880,allowed_mime_types=array['image/jpeg','image/png','image/webp'];

create policy "public can view event media" on storage.objects for select using(bucket_id='event-media');
create policy "organizer uploads own event media" on storage.objects for insert to authenticated
with check(
 bucket_id='event-media'
 and array_length(storage.foldername(name),1)>=2
 and exists(
  select 1 from public.events e
  join public.organizers o on o.id=e.organizer_id
  where e.id=(storage.foldername(name))[2]::uuid
   and o.id=(storage.foldername(name))[1]::uuid
   and o.owner_id=auth.uid()
 )
);
create policy "organizer updates own event media" on storage.objects for update to authenticated
using(
 bucket_id='event-media'
 and exists(
  select 1 from public.events e join public.organizers o on o.id=e.organizer_id
  where e.id=(storage.foldername(name))[2]::uuid and o.id=(storage.foldername(name))[1]::uuid and o.owner_id=auth.uid()
 )
)
with check(
 bucket_id='event-media'
 and exists(
  select 1 from public.events e join public.organizers o on o.id=e.organizer_id
  where e.id=(storage.foldername(name))[2]::uuid and o.id=(storage.foldername(name))[1]::uuid and o.owner_id=auth.uid()
 )
);
create policy "organizer deletes own event media" on storage.objects for delete to authenticated
using(
 bucket_id='event-media'
 and exists(
  select 1 from public.events e join public.organizers o on o.id=e.organizer_id
  where e.id=(storage.foldername(name))[2]::uuid and o.id=(storage.foldername(name))[1]::uuid and o.owner_id=auth.uid()
 )
);
