alter table public.projects
  add column if not exists status text not null default 'live';

alter table public.projects
  alter column status set default 'live',
  alter column status set not null;

do $$
begin
  alter table public.projects
    add constraint projects_status_check
    check (status in ('live', 'in_progress', 'planned'));
exception
  when duplicate_object then null;
end;
$$;

alter table public.projects enable row level security;

drop policy if exists portfolio_public_read_visible_projects on public.projects;
create policy portfolio_public_read_visible_projects
  on public.projects
  for select
  to anon, authenticated
  using (is_visible = true);

drop policy if exists portfolio_admin_manage_projects on public.projects;
create policy portfolio_admin_manage_projects
  on public.projects
  for all
  to authenticated
  using ((auth.jwt() ->> 'email') = 'radvanyi.tamas910105@gmail.com')
  with check ((auth.jwt() ->> 'email') = 'radvanyi.tamas910105@gmail.com');

insert into storage.buckets (id, name, public)
values ('project-images', 'project-images', true)
on conflict (id) do update set public = true;

drop policy if exists portfolio_admin_upload_project_images on storage.objects;
create policy portfolio_admin_upload_project_images
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'project-images'
    and (auth.jwt() ->> 'email') = 'radvanyi.tamas910105@gmail.com'
  );

drop policy if exists portfolio_admin_update_project_images on storage.objects;
create policy portfolio_admin_update_project_images
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'project-images'
    and (auth.jwt() ->> 'email') = 'radvanyi.tamas910105@gmail.com'
  )
  with check (
    bucket_id = 'project-images'
    and (auth.jwt() ->> 'email') = 'radvanyi.tamas910105@gmail.com'
  );

drop policy if exists portfolio_admin_delete_project_images on storage.objects;
create policy portfolio_admin_delete_project_images
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'project-images'
    and (auth.jwt() ->> 'email') = 'radvanyi.tamas910105@gmail.com'
  );
