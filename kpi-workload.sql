-- =====================================================================
-- Team tasks: workload part of the KPI score. Run ONCE in Supabase > SQL Editor.
-- Returns only the team's AVERAGE number of scored tasks for a month
-- (tasks assigned by someone else, due in the month, due date passed or done),
-- so members can be compared with the team without seeing anyone else's tasks.
-- =====================================================================

create or replace function public.kpi_team_avg(p_start date, p_end date) returns numeric
  language sql stable security definer set search_path = public as $$
  select case when not public.is_team() then null else coalesce(avg(n), 0) end
  from (
    select m.id,
      (select count(*) from public.tasks t
        where t.who = m.id
          and t.created_by <> m.email
          and t.due between p_start and p_end
          and (t.due < (now() at time zone 'Asia/Kolkata')::date or t.status = 'done')) as n
    from public.members m
    where not m.is_admin
  ) x
$$;
grant execute on function public.kpi_team_avg(date, date) to authenticated;
