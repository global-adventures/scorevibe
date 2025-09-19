begin;
create extension if not exists pgcrypto;
do $$ begin if not exists (select 1 from pg_type where typname='league_code') then create type league_code as enum ('EPL','UCL','LALIGA','SERIEA'); end if; end $$;

create table if not exists users (id uuid primary key default gen_random_uuid(), email text unique not null, username text not null, referral_code text unique, vibes_balance int not null default 0, created_at timestamptz not null default now());
alter table users enable row level security; create policy users_admin on users for all to service_role using (true) with check (true);

create table if not exists referrals (id bigserial primary key, referrer_id uuid references users(id) on delete cascade, referred_id uuid references users(id) on delete cascade, created_at timestamptz not null default now());
alter table referrals enable row level security; create policy referrals_admin on referrals for all to service_role using (true) with check (true);

create table if not exists predictions (id bigserial primary key, user_id uuid references users(id) on delete cascade, league league_code not null, match_id bigint not null, predicted_home smallint not null, predicted_away smallint not null, created_at timestamptz not null default now(), unique(user_id,match_id));
alter table predictions enable row level security; create policy preds_admin on predictions for all to service_role using (true) with check (true);

create table if not exists results (id uuid primary key default gen_random_uuid(), match_id bigint not null unique, league league_code not null, home_score smallint not null, away_score smallint not null, created_at timestamptz not null default now());
alter table results enable row level security; create policy results_admin on results for all to service_role using (true) with check (true);
create policy results_read on results for select to anon, authenticated using (true);

create table if not exists vibes_transactions (id bigserial primary key, user_id uuid references users(id) on delete cascade, amount int not null, reason text not null, created_at timestamptz not null default now());
alter table vibes_transactions enable row level security; create policy vibes_tx_admin on vibes_transactions for all to service_role using (true) with check (true);

create table if not exists payout_contacts (user_id uuid primary key references users(id) on delete cascade, method text check (method in ('paypal','mobile_money')), paypal_email text, paypal_username text, mobile_number text, mobile_name text, updated_at timestamptz not null default now());
alter table payout_contacts enable row level security; create policy payout_contacts_admin on payout_contacts for all to service_role using (true) with check (true);

create table if not exists goal_votes (user_id uuid references users(id) on delete cascade, week_start date not null, video_index smallint not null check (video_index in (1,2,3)), created_at timestamptz not null default now(), primary key (user_id, week_start));
alter table goal_votes enable row level security; create policy goal_votes_admin on goal_votes for all to service_role using (true) with check (true);

create table if not exists fan_insights (id uuid primary key default gen_random_uuid(), user_id uuid references users(id) on delete cascade, league league_code not null, match_id bigint, text text check (char_length(text) <= 240), created_at timestamptz not null default now());
alter table fan_insights enable row level security; create policy fan_insights_admin on fan_insights for all to service_role using (true) with check (true);

create table if not exists fan_votes (user_id uuid references users(id) on delete cascade, insight_id uuid references fan_insights(id) on delete cascade, created_at timestamptz not null default now(), primary key (user_id, insight_id));
alter table fan_votes enable row level security; create policy fan_votes_admin on fan_votes for all to service_role using (true) with check (true);

create or replace function calc_prediction_points(pred_home int, pred_away int, res_home int, res_away int) returns int language plpgsql immutable as $$
begin
  if res_home is null or res_away is null then return 0; end if;
  if pred_home = res_home and pred_away = res_away then return 3; end if;
  if (pred_home - pred_away) * (res_home - res_away) > 0 or (pred_home = pred_away and res_home = res_away) then return 1; end if;
  return 0;
end; $$;

create or replace view user_accuracy as
select p.user_id,
       count(*) as total,
       sum(case when calc_prediction_points(p.predicted_home,p.predicted_away,r.home_score,r.away_score) > 0 then 1 else 0 end) as correct,
       sum(case when calc_prediction_points(p.predicted_home,p.predicted_away,r.home_score,r.away_score) = 3 then 1 else 0 end) as exact,
       round( (sum(case when calc_prediction_points(p.predicted_home,p.predicted_away,r.home_score,r.away_score) > 0 then 1 else 0 end)::numeric / nullif(count(*),0)) * 100, 1) as accuracy_percent,
       round( (sum(case when calc_prediction_points(p.predicted_home,p.predicted_away,r.home_score,r.away_score) = 3 then 1 else 0 end)::numeric / nullif(count(*),0)) * 100, 1) as exact_percent
from predictions p
left join results r on r.match_id = p.match_id
group by p.user_id;

create or replace view leaderboard_points as
select u.id as user_id, u.email, u.username, p.league,
       sum(calc_prediction_points(p.predicted_home, p.predicted_away, r.home_score, r.away_score)) as total_points,
       count(*) as games_predicted
from predictions p
join users u on u.id = p.user_id
left join results r on r.match_id = p.match_id
group by u.id, u.email, u.username, p.league;
commit;
