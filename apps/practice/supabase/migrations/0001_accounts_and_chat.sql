-- Accounts and chat for the practice platform.
--
-- Run once in the Supabase SQL editor (or `supabase db push`). Every rule a student could
-- get around in the browser is enforced here, not in the app:
--   * the global room is open to every signed-in student;
--   * a state room can only be read or written by students whose profile is in that state;
--   * the state on a profile can change once every 30 days, so nobody hops between rooms;
--   * messages are 1 to 500 characters, at most one every 3 seconds and 15 a minute;
--   * a student can delete their own messages; mentors and admins can delete any;
--   * three reports from different students hide a message until a moderator looks at it;
--   * a banned student can still read but cannot post.

-- ---------------------------------------------------------------------------------------
-- Profiles: one per account, created on the sign-up form (name and state).

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 2 and 40),
  state text not null check (state = any (array[
    'Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chhattisgarh',
    'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir',
    'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya',
    'Mizoram', 'Nagaland', 'Odisha', 'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura',
    'Uttar Pradesh', 'Uttarakhand', 'West Bengal'
  ])),
  role text not null default 'student' check (role in ('student', 'mentor', 'admin')),
  state_changed_at timestamptz not null default now(),
  banned_until timestamptz,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles are visible to signed-in students" on public.profiles
  for select to authenticated using (true);
create policy "a student creates their own profile" on public.profiles
  for insert to authenticated with check (id = auth.uid() and role = 'student' and banned_until is null);
create policy "a student edits their own profile" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- Students cannot promote themselves, unban themselves or skip the state cooldown.
create or replace function public.guard_profile() returns trigger
language plpgsql as $$
begin
  -- Changes made in the SQL editor or with the service key (making a mentor, a ban) pass.
  if current_user not in ('authenticated', 'anon') then return new; end if;
  new.role := old.role;
  new.banned_until := old.banned_until;
  new.created_at := old.created_at;
  new.name := btrim(new.name);
  if new.state is distinct from old.state then
    if old.state_changed_at > now() - interval '30 days' then
      raise exception 'state_cooldown' using hint = to_char(old.state_changed_at + interval '30 days', 'YYYY-MM-DD');
    end if;
    new.state_changed_at := now();
  else
    new.state_changed_at := old.state_changed_at;
  end if;
  return new;
end $$;

create trigger guard_profile before update on public.profiles
  for each row execute function public.guard_profile();

create or replace function public.my_state() returns text
language sql stable security definer set search_path = public as $$
  select state from profiles where id = auth.uid()
$$;

create or replace function public.state_room(s text) returns text
language sql immutable as $$
  select 'state:' || trim(both '-' from lower(regexp_replace(s, '[^A-Za-z]+', '-', 'g')))
$$;

create or replace function public.is_moderator() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select role in ('mentor', 'admin') from profiles where id = auth.uid()), false)
$$;

-- ---------------------------------------------------------------------------------------
-- Messages. room is 'global' or 'state:<state-slug>', e.g. 'state:uttar-pradesh'.

create table public.messages (
  id bigint generated always as identity primary key,
  room text not null check (room = 'global' or room ~ '^state:[a-z-]+$'),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) <= 500),
  reply_to bigint references public.messages (id) on delete set null,
  created_at timestamptz not null default now(),
  deleted_at timestamptz,
  hidden_at timestamptz
);

create index messages_room_time on public.messages (room, created_at desc);
create index messages_user_time on public.messages (user_id, created_at desc);

alter table public.messages enable row level security;

create or replace function public.can_use_room(r text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid())
     and (r = 'global' or r = public.state_room(public.my_state()))
$$;

create policy "read the rooms you belong to" on public.messages
  for select to authenticated
  using (public.can_use_room(room) and (hidden_at is null or user_id = auth.uid() or public.is_moderator()));

create policy "post in the rooms you belong to" on public.messages
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and public.can_use_room(room)
    and not exists (select 1 from profiles where id = auth.uid() and banned_until > now())
  );

create policy "delete your own messages, or any as a moderator" on public.messages
  for update to authenticated
  using (user_id = auth.uid() or public.is_moderator());

create or replace function public.guard_message_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.body := btrim(new.body);
  if char_length(new.body) = 0 then raise exception 'empty_message'; end if;
  new.created_at := now();
  new.deleted_at := null;
  new.hidden_at := null;
  if exists (select 1 from messages where user_id = new.user_id and created_at > now() - interval '3 seconds') then
    raise exception 'slow_down';
  end if;
  if (select count(*) from messages where user_id = new.user_id and created_at > now() - interval '1 minute') >= 15 then
    raise exception 'slow_down';
  end if;
  if new.reply_to is not null and not exists (select 1 from messages where id = new.reply_to and room = new.room) then
    new.reply_to := null;
  end if;
  return new;
end $$;

create trigger guard_message_insert before insert on public.messages
  for each row execute function public.guard_message_insert();

-- ---------------------------------------------------------------------------------------
-- Reports. Students cannot read them; moderators can.

create table public.reports (
  message_id bigint not null references public.messages (id) on delete cascade,
  reporter uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  reason text not null default 'other' check (reason in ('spam', 'abuse', 'off-topic', 'other')),
  created_at timestamptz not null default now(),
  primary key (message_id, reporter)
);

alter table public.reports enable row level security;

create policy "report a message you can see" on public.reports
  for insert to authenticated
  with check (reporter = auth.uid() and exists (select 1 from messages m where m.id = message_id and public.can_use_room(m.room) and m.user_id <> auth.uid()));
create policy "moderators read reports" on public.reports
  for select to authenticated using (public.is_moderator());

create or replace function public.hide_reported() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from reports where message_id = new.message_id) >= 3 then
    update messages set hidden_at = now() where id = new.message_id and hidden_at is null;
  end if;
  return new;
end $$;

create trigger hide_reported after insert on public.reports
  for each row execute function public.hide_reported();

-- The only edit is a deletion: it blanks the text so it cannot be read back. The automatic
-- hide after reports runs as the table owner, so it passes this guard.
create or replace function public.guard_message_update() returns trigger
language plpgsql as $$
begin
  if current_user not in ('authenticated', 'anon') then return new; end if;
  if new.deleted_at is null and old.deleted_at is null and new.hidden_at is not distinct from old.hidden_at then
    raise exception 'messages_cannot_be_edited';
  end if;
  new.room := old.room; new.user_id := old.user_id; new.reply_to := old.reply_to; new.created_at := old.created_at;
  if new.hidden_at is distinct from old.hidden_at and not public.is_moderator() then new.hidden_at := old.hidden_at; end if;
  if new.deleted_at is not null then
    new.deleted_at := coalesce(old.deleted_at, now());
    new.body := '';
  else
    new.body := old.body;
  end if;
  return new;
end $$;

create trigger guard_message_update before update on public.messages
  for each row execute function public.guard_message_update();

-- ---------------------------------------------------------------------------------------
-- Live updates: new and deleted messages reach open chats through Supabase Realtime,
-- which applies the read policy above, so a state room's messages only reach that state.

alter publication supabase_realtime add table public.messages;
