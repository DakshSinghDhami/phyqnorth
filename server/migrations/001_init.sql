-- PhyQNorth database. Works on any PostgreSQL 14+ (Supabase, Neon, RDS) and on the embedded one used locally.
-- Money is stored in paise. Times are timestamptz.

create table users (
  id text primary key,
  name text not null,
  email text not null unique,
  mobile text unique,
  academic_status text,
  minor boolean not null default false,
  role text not null default 'student',
  password_hash text not null,
  verified_at timestamptz,
  disabled boolean not null default false,
  marketing boolean not null default false,
  consent_version text,
  consent_at timestamptz,
  created_at timestamptz not null default now()
);

create table sessions (
  token_hash text primary key,
  user_id text not null references users on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index on sessions (user_id);

-- One live code for each purpose. Only the hash of a code is kept.
create table codes (
  user_id text not null references users on delete cascade,
  purpose text not null, -- verify, reset, email
  code_hash text not null,
  target text,           -- the new address, when an email is being changed
  tries int not null default 0,
  sent_at timestamptz not null default now(),
  expires_at timestamptz not null,
  primary key (user_id, purpose)
);

create table settings (key text primary key, value jsonb not null);

-- Values set by staff. Anything missing falls back to src/data/catalogue.js.
create table prices (sku text primary key, price int not null check (price > 0));
create table offering_settings (
  offering_id text primary key,
  ready boolean not null default false,
  access_days int check (access_days > 0),
  pending jsonb
);

create table files (
  id text primary key,
  name text not null,
  type text not null,
  size int not null,
  complete boolean not null default false,
  owner_id text references users on delete set null,
  created_at timestamptz not null default now()
);
-- Files are stored in pieces, so large notes work on hosts that limit the size of one request.
create table file_parts (
  file_id text not null references files on delete cascade,
  part int not null,
  data bytea not null,
  primary key (file_id, part)
);

create table batches (
  id text primary key,
  offering_id text not null,
  name text not null,
  venue text,
  timings text,
  starts_on date,
  ends_on date,
  capacity int check (capacity > 0),
  open boolean not null default true,
  sample boolean not null default false,
  created_at timestamptz not null default now()
);

create table orders (
  id text primary key,
  user_id text not null references users,
  status text not null default 'created', -- created, pending, paid, failed, partial, refunded, abandoned
  base int not null,
  gst int not null,
  courier int not null default 0,
  courier_pending boolean not null default false,
  total int not null,
  details jsonb not null default '{}',
  terms_version text,
  terms_at timestamptz,
  invoice_no text,
  invoice_file text references files,
  provider text,
  note text,
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  refunded_at timestamptz
);
create index on orders (user_id);
create index on orders (status);

create table order_lines (
  id text primary key,
  order_id text not null references orders on delete cascade,
  sku text not null,
  offering_id text not null,
  name text not null,
  label text not null,
  printed boolean not null default false,
  base int not null,
  gst int not null,
  total int not null,
  batch_id text references batches on delete set null,
  access text not null default 'locked', -- locked, pending, ready, revoked
  ready_at timestamptz,
  expires_at timestamptz,
  dispatch text,                         -- waiting, dispatched, delivered, exception
  courier_name text,
  tracking text,
  ticket text unique,
  checked_in_at timestamptz
);
create index on order_lines (order_id);
create index on order_lines (offering_id, access);

-- Every attempt to pay. `provider_payment` is unique, so one payment can never be counted twice.
create table payments (
  id text primary key,
  order_id text not null references orders on delete cascade,
  provider text not null,
  provider_order text,
  provider_payment text unique,
  amount int not null,
  currency text not null default 'INR',
  status text not null default 'started', -- started, pending, paid, failed, mismatch, duplicate
  created_at timestamptz not null default now(),
  settled_at timestamptz
);
create index on payments (order_id);
create index on payments (provider_order);

create table payment_events (
  id text primary key,
  provider text not null,
  kind text,
  created_at timestamptz not null default now()
);

create table classes (
  id text primary key,
  offering_id text not null,
  batch_id text references batches on delete cascade,
  level text, -- xi, xii or null for everyone in the offering
  title text not null,
  description text,
  starts_at timestamptz not null,
  minutes int not null check (minutes > 0),
  join_url text,
  venue text,
  recording_url text,
  cancelled boolean not null default false,
  sample boolean not null default false
);
create index on classes (offering_id, starts_at);

create table attendance (
  class_id text not null references classes on delete cascade,
  user_id text not null references users on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (class_id, user_id)
);

create table materials (
  id text primary key,
  offering_id text not null,
  level text,
  chapter text,
  title text not null,
  description text,
  url text,
  file_id text references files on delete set null,
  published boolean not null default false,
  position int not null default 0,
  sample boolean not null default false,
  created_at timestamptz not null default now()
);
create index on materials (offering_id);

create table tests (
  id text primary key,
  offering_id text not null,
  level text,
  title text not null,
  instructions text,
  minutes int not null check (minutes > 0),
  marks_right numeric not null default 4,
  marks_wrong numeric not null default 1,
  attempts_allowed int not null default 1 check (attempts_allowed > 0),
  opens_at timestamptz,
  closes_at timestamptz,
  auto_release boolean not null default true,
  released_at timestamptz,
  published boolean not null default false,
  sample boolean not null default false,
  created_at timestamptz not null default now()
);

create table test_questions (
  id text primary key,
  test_id text not null references tests on delete cascade,
  position int not null,
  chapter text,
  question text not null,
  options jsonb not null,
  answer int not null,
  solution text
);
create index on test_questions (test_id);

create table attempts (
  id text primary key,
  test_id text not null references tests on delete cascade,
  user_id text not null references users on delete cascade,
  answers jsonb not null default '{}',
  started_at timestamptz not null default now(),
  due_at timestamptz not null,
  submitted_at timestamptz,
  score numeric,
  max_score numeric,
  correct int,
  wrong int,
  skipped int
);
-- A student can have only one test paper open at a time for each test.
create unique index attempts_open on attempts (test_id, user_id) where submitted_at is null;
create index on attempts (user_id);

create table saved (
  user_id text not null references users on delete cascade,
  slug text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, slug)
);

create table challenge_entries (
  user_id text not null references users on delete cascade,
  slug text not null,
  text text not null,
  feedback text,
  created_at timestamptz not null default now(),
  primary key (user_id, slug)
);

create table questions (
  id text primary key,
  user_id text not null references users on delete cascade,
  level text not null,
  chapter text not null,
  question text not null,
  attempt text not null,
  file_id text references files on delete set null,
  publish_consent boolean not null default false,
  priority boolean not null default false,
  status text not null default 'Received', -- Received, Under review, Answered, Closed
  assigned_to text references users on delete set null,
  answer text,
  answered_by text references users on delete set null,
  answered_at timestamptz,
  created_at timestamptz not null default now()
);
create index on questions (user_id);
create index on questions (status);

create table enquiries (
  id text primary key,
  user_id text references users on delete set null,
  category text not null,
  name text not null,
  email text not null,
  mobile text,
  message text not null,
  data jsonb not null default '{}',
  source text,
  status text not null default 'New', -- New, In progress, Resolved
  assigned_to text references users on delete set null,
  consent_at timestamptz,
  created_at timestamptz not null default now()
);
create index on enquiries (status);
create index on enquiries (email);

create table enquiry_messages (
  id text primary key,
  enquiry_id text not null references enquiries on delete cascade,
  author_id text references users on delete set null,
  kind text not null, -- reply, student, internal
  text text not null,
  created_at timestamptz not null default now()
);

-- Library items, FAQs and published answers written in the admin area. They add to, or replace, src/data.
create table content (
  id text primary key,
  type text not null,
  slug text not null,
  data jsonb not null,
  live jsonb,                          -- the approved version visitors see
  status text not null default 'draft', -- draft, review, approved, published, archived
  question_id text references questions on delete set null,
  author_id text references users on delete set null,
  reviewed_by text,
  updated_at timestamptz not null default now(),
  unique (type, slug)
);

create table notifications (
  id text primary key,
  user_id text not null references users on delete cascade,
  title text not null,
  body text,
  link text,
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index on notifications (user_id, created_at);

create table emails (
  id text primary key,
  recipient text not null,
  subject text not null,
  text text not null,
  status text not null default 'queued', -- queued, sent, failed, not set up
  error text,
  created_at timestamptz not null default now()
);

create table audit (
  id text primary key,
  staff_id text references users on delete set null,
  action text not null,
  target text,
  detail text,
  created_at timestamptz not null default now()
);
create index on audit (created_at);

-- Counts of recent attempts, so sign-in limits hold across several servers.
create table limits (key text primary key, hits int not null, resets_at timestamptz not null);
