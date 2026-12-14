begin;
-- Existing tables and data are retained.
alter policy "Citizens can submit their own complaints" on public.complaints with check (citizen_id = auth.uid() and status = 'Submitted' and admin_response is null);
revoke update on public.notifications from public, anon, authenticated;
grant update (is_read) on public.notifications to authenticated;
create or replace function public.g7_poll_results(p_poll_id uuid)
returns table(option_text text, vote_count bigint)
language sql stable security definer set search_path = '' as $$
 select o.option_text, count(v.id) from public.polls p
 cross join lateral jsonb_array_elements_text(p.options) as o(option_text)
 left join public.votes v on v.poll_id=p.id and v.selected_option=o.option_text
 where p.id=p_poll_id and (p.is_published or public.is_admin())
 group by o.option_text order by o.option_text;
$$;
revoke all on function public.g7_poll_results(uuid) from public;
grant execute on function public.g7_poll_results(uuid) to anon, authenticated;
create or replace function public.g7_broadcast(p_title text,p_message text) returns bigint
language plpgsql security definer set search_path = '' as $$
declare n bigint;
begin
 if not coalesce(public.is_admin(),false) then raise exception 'Admin required'; end if;
 if p_title is null or p_message is null or length(trim(p_title)) not between 1 and 120 or length(trim(p_message)) not between 1 and 2000 then raise exception 'Invalid notification'; end if;
 insert into public.notifications(user_id,title,message,notification_type) select id,trim(p_title),trim(p_message),'general' from public.profiles where role='citizen';
 get diagnostics n = row_count; return n;
end; $$;
revoke all on function public.g7_broadcast(text,text) from public,anon;
grant execute on function public.g7_broadcast(text,text) to authenticated;
create or replace function public.g7_complaint_notice() returns trigger language plpgsql security definer set search_path = '' as $$
begin
 if new.status is distinct from old.status or new.admin_response is distinct from old.admin_response then
 insert into public.notifications(user_id,title,message,notification_type) values(new.citizen_id,'Complaint update',new.reference_number || ': ' || new.status || coalesce(' — ' || new.admin_response,''),'complaint');
 end if; return new;
end; $$;
revoke all on function public.g7_complaint_notice() from public,anon,authenticated;
drop trigger if exists g7_complaint_notice on public.complaints;
create trigger g7_complaint_notice after update on public.complaints for each row execute function public.g7_complaint_notice();
create or replace function public.g7_announcement_notice() returns trigger language plpgsql security definer set search_path = '' as $$
begin
 if not new.is_published then return new; end if;
 if tg_op='UPDATE' then if old.is_published then return new; end if; end if;
 insert into public.notifications(user_id,title,message,notification_type) select id,'New village announcement',new.title,'announcement' from public.profiles where role='citizen';
 return new;
end; $$;
revoke all on function public.g7_announcement_notice() from public,anon,authenticated;
drop trigger if exists g7_announcement_notice on public.announcements;
create trigger g7_announcement_notice after insert or update on public.announcements for each row execute function public.g7_announcement_notice();
-- Prevent changing answer choices after votes have been recorded.
create or replace function public.g7_lock_poll_options() returns trigger language plpgsql security definer set search_path = '' as $$
begin
 if new.options is distinct from old.options and exists(select 1 from public.votes where poll_id=old.id) then raise exception 'Cannot change options after voting begins'; end if;
 return new;
end; $$;
revoke all on function public.g7_lock_poll_options() from public,anon,authenticated;
drop trigger if exists g7_lock_poll_options on public.polls;
create trigger g7_lock_poll_options before update on public.polls for each row execute function public.g7_lock_poll_options();
commit;
