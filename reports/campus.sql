-- Run read-only in an authorized reporting session. No individual identifiers in output.
-- Counts reflect retained rows. Cancellations removed from the database are excluded.
-- A confirmation is a host acceptance, not evidence that the meeting happened.
select date_trunc('week', created_at at time zone 'Asia/Kolkata')::date as week_start,
       kind, count(*) as posts,
       count(*) filter (where exists (select 1 from public.campus_post_responses r where r.post_id=p.id)) as requested,
       count(*) filter (where jsonb_array_length(coalesce(nullif(payload::jsonb->'accepted','null'::jsonb),'[]'::jsonb))>0) as confirmed
from public.campus_posts p
group by 1,2 order by 1 desc,2;

-- Week-to-week repeat participation among authors and requesters, not passive visitors.
with activity as (
  select user_id, date_trunc('week',created_at at time zone 'Asia/Kolkata')::date as wk from public.campus_posts
  union
  select user_id, date_trunc('week',created_at at time zone 'Asia/Kolkata')::date from public.campus_post_responses
)
select a.wk, count(*) as participants, count(b.user_id) as returned_next_week,
       round(100.0*count(b.user_id)/count(*),1) as return_pct
from activity a left join activity b on b.user_id=a.user_id and b.wk=a.wk+7
where a.wk+14 <= (current_timestamp at time zone 'Asia/Kolkata')::date
group by a.wk order by a.wk desc;
