-- =====================================================================
-- Team tasks: delay reasons (needed for the KPI tracker). Run ONCE in Supabase > SQL Editor.
-- =====================================================================

-- 1) Store the reason given when a task is late
alter table public.tasks add column if not exists delay_reason text not null default '';

-- 2) A task finished after its due date cannot be marked Done without a reason
create or replace function public.require_delay_reason() returns trigger
  language plpgsql as $$
begin
  if new.status = 'done'
     and (tg_op = 'INSERT' or old.status is distinct from 'done')
     and new.due is not null and new.done_at is not null and new.done_at > new.due
     and coalesce(btrim(new.delay_reason), '') = '' then
    raise exception 'A reason for the delay is required before marking this task done'
      using errcode = '23514';
  end if;
  return new;
end $$;

drop trigger if exists tasks_require_delay_reason on public.tasks;
create trigger tasks_require_delay_reason before insert or update on public.tasks
  for each row execute function public.require_delay_reason();
