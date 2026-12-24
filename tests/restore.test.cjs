/* Backup and restore of this app's three tables, tried for real on a throwaway PostgreSQL (never the live database).
   Needs PostgreSQL's programs on the machine (the GitHub runner has them); without them the tests are skipped. */
const {test,before,after}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {spawnSync}=require('node:child_process');

const root=path.join(__dirname,'..');
const bins=[process.env.PG_BIN,...(fs.existsSync('/usr/lib/postgresql')?fs.readdirSync('/usr/lib/postgresql').sort((a,b)=>b-a).map(v=>`/usr/lib/postgresql/${v}/bin`):[])].filter(Boolean);
const bin=bins.find(b=>fs.existsSync(path.join(b,'initdb'))&&fs.existsSync(path.join(b,'psql')));
const skip=bin?false:'PostgreSQL is not installed here';
/* PostgreSQL refuses to run as root (some containers): use « nobody » there. */
const asUser=process.getuid?.()===0?{uid:65534,gid:65534}:{};
let dir,out;
const env=()=>({PATH:process.env.PATH,LC_ALL:'C',HOME:dir,PGHOST:dir,PGPORT:'54329',PGUSER:'postgres',PGDATABASE:'postgres'});
function run(cmd,args,opt={}){return spawnSync(path.join(bin,cmd),args,{encoding:'utf8',env:env(),cwd:out,...asUser,...opt})}
function ok(r){assert.equal(r.status,0,(r.stderr||'')+(r.error||''));return (r.stdout||'').trim()}
const sql=q=>ok(run('psql',['-X','-At','-v','ON_ERROR_STOP=1','-c',q]));
const file=(f,...a)=>run('psql',['-X',...a,'-f',path.join(root,f)],{env:{...env(),PGCLIENTENCODING:'WIN1252'}}); // as a Windows console starts
const A='00000000-0000-4000-8000-00000000000a',B='00000000-0000-4000-8000-00000000000b';
const OURS=['learner_state','study_events','tef_ai_questions'];
const print=t=>sql(`select coalesce(md5(string_agg(x::text,'|' order by x::text)),'') from ${t} x`);
const all=()=>OURS.map(t=>print('public.'+t));
const others=()=>[print('public.words'),print('escapade.trips'),print('auth.users')];

before(()=>{
  if(skip)return;
  dir=fs.mkdtempSync(path.join(os.tmpdir(),'pasko-pg-'));out=path.join(dir,'files');fs.mkdirSync(out);
  if(asUser.uid){fs.chownSync(dir,asUser.uid,asUser.gid);fs.chownSync(out,asUser.uid,asUser.gid)}
  ok(run('initdb',['-D',path.join(dir,'data'),'-U','postgres','-A','trust','-E','UTF8','--no-sync']));
  ok(run('pg_ctl',['-D',path.join(dir,'data'),'-w','-l',path.join(dir,'log'),'-o',`-p 54329 -c listen_addresses='' -c fsync=off -k ${dir}`,'start'],{stdio:'ignore'}));
  /* The few things Supabase brings, and two tables that stand for the other apps'. */
  sql(`create role anon; create role authenticated; create role service_role; create schema auth; create schema escapade;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
    grant usage on schema auth to anon,authenticated;
    alter default privileges in schema public grant all on tables to anon,authenticated,service_role;
    create table public.words(id int primary key,w text,user_id uuid references auth.users(id) on delete cascade);
    create table escapade.trips(id int primary key,name text);
    insert into auth.users values('${A}'),('${B}');
    insert into public.words values(1,'كتاب','${A}');insert into escapade.trips values(1,'Lyon');`);
  ok(file('supabase/migrations/001_init.sql','-v','ON_ERROR_STOP=1'));
  ok(file('supabase/migrations/004_tef_ai_questions.sql','-v','ON_ERROR_STOP=1'));
  sql(`insert into learner_state values('${A}','{"updatedAt":"2026-12-01T00:00:00.000Z","notes":"l’été, « ça »\\n\\"x\\""}','2026-12-01'),('${B}','{"updatedAt":"2026-12-02T00:00:00.000Z"}','2026-12-02');
    insert into study_events(user_id,kind,payload) values('${A}','quiz','{"n":1}'),('${B}','quiz','{}');
    insert into tef_ai_questions(user_id,topic_id,also,sig,q) select '${A}','g'||(1+n%43),case when n%2=0 then array['g1','g2'] else '{}'::text[] end,'h'||n,jsonb_build_object('type','qcm','prompt','Où, « '||n||' » ; l’élève\\n"dit"') from generate_series(1,40) n;
    insert into tef_ai_questions(user_id,topic_id,sig,q) values('${B}','g3','h1','{"type":"qcm"}');`);
});
after(()=>{if(!dir)return;run('pg_ctl',['-D',path.join(dir,'data'),'-m','immediate','stop'],{stdio:'ignore'});fs.rmSync(dir,{recursive:true,force:true})});

test('004 describes the live table, and running it again changes nothing',{skip},()=>{
  const look=()=>[
    sql(`select string_agg(attname||' '||format_type(atttypid,atttypmod)||' '||attnotnull||' '||attidentity::text||' '||coalesce(pg_get_expr(adbin,adrelid),''),'; ' order by attnum) from pg_attribute a left join pg_attrdef d on adrelid=attrelid and adnum=attnum where attrelid='tef_ai_questions'::regclass and attnum>0`),
    sql(`select string_agg(conname||': '||pg_get_constraintdef(oid),'; ' order by conname) from pg_constraint where conrelid='tef_ai_questions'::regclass and contype<>'n'`),
    sql(`select string_agg(indexdef,'; ' order by indexname) from pg_indexes where tablename='tef_ai_questions'`),
    sql(`select string_agg(policyname||' '||roles::text||' '||cmd||' '||coalesce(qual,'-')||' '||coalesce(with_check,'-'),'; ' order by policyname) from pg_policies where tablename='tef_ai_questions'`),
    sql(`select relrowsecurity::text||' anon='||has_table_privilege('anon',oid,'select')||' auth='||has_table_privilege('authenticated',oid,'select,insert') from pg_class where oid='tef_ai_questions'::regclass`)];
  /* Read from the live database's catalogue on 23 Dec 2026. */
  const live=[
    "id bigint true a ; user_id uuid true  auth.uid(); topic_id text true  ; also text[] true  '{}'::text[]; sig text true  ; q jsonb true  ; created_at timestamp with time zone true  now()",
    "tef_ai_questions_pkey: PRIMARY KEY (id); tef_ai_questions_q_check: CHECK ((pg_column_size(q) < 6000)); tef_ai_questions_sig_check: CHECK ((length(sig) <= 400)); tef_ai_questions_topic_id_check: CHECK ((topic_id ~ '^g[0-9]{1,3}$'::text)); tef_ai_questions_user_id_fkey: FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE; tef_ai_questions_user_id_sig_key: UNIQUE (user_id, sig)",
    'CREATE UNIQUE INDEX tef_ai_questions_pkey ON public.tef_ai_questions USING btree (id); CREATE INDEX tef_ai_questions_user_id_idx ON public.tef_ai_questions USING btree (user_id, id); CREATE UNIQUE INDEX tef_ai_questions_user_id_sig_key ON public.tef_ai_questions USING btree (user_id, sig)',
    'insert own tef ai questions {authenticated} INSERT - (( SELECT auth.uid() AS uid) = user_id); read own tef ai questions {authenticated} SELECT (( SELECT auth.uid() AS uid) = user_id) -',
    'true anon=false auth=true'];
  assert.deepEqual(look(),live);
  const rows=print('public.tef_ai_questions');
  ok(file('supabase/migrations/004_tef_ai_questions.sql','-v','ON_ERROR_STOP=1'));
  assert.deepEqual(look(),live);assert.equal(print('public.tef_ai_questions'),rows);
});

test('row rules: a learner sees and adds own questions only',{skip},()=>{
  const as=(q)=>run('psql',['-X','-At','-v','ON_ERROR_STOP=1','-c',`begin;set local role authenticated;set local request.jwt.claim.sub='${B}';${q};rollback`]);
  assert.match(ok(as('select count(*) from tef_ai_questions')),/^1$/m);
  assert.match(as(`insert into tef_ai_questions(user_id,topic_id,sig,q) values('${A}','g1','z','{}')`).stderr,/row-level security/);
});

test('backup, loss, rehearsal, restore: the three tables come back, the other apps do not move',{skip},()=>{
  const was=all(),them=others();
  ok(file('supabase/backup/backup.sql'));
  assert.deepEqual(fs.readdirSync(out).sort(),['pasko-learner_state.csv','pasko-study_events.csv','pasko-tef_ai_questions.csv']);
  assert.deepEqual(all(),was,'a backup only reads');
  sql('truncate learner_state,study_events,tef_ai_questions restart identity');
  const empty=all();
  assert.match(ok(file('supabase/backup/restore.sql')),/Rehearsal only/);
  assert.deepEqual(all(),empty,'a rehearsal changes nothing');
  const said=ok(file('supabase/backup/restore.sql','-v','commit=yes'));
  assert.match(said,/tef_ai_questions \|\s+41 \|\s+41 \|\s+0 \|\s+0 \|\s+0/);
  assert.deepEqual(all(),was,'every row is back, ids and dates included');
  assert.deepEqual(others(),them);
  /* The next question goes after the restored ones. */
  assert.match(sql(`insert into tef_ai_questions(user_id,topic_id,sig,q) values('${A}','g1','new','{}') returning id`),/^42$/m);
  ok(file('supabase/backup/restore.sql','-v','commit=yes'));
  assert.equal(sql('select count(*) from tef_ai_questions'),'42','a second restore adds nothing and deletes nothing');
});

test('newer progress is kept, unless one account is named; a deleted account is left out',{skip},()=>{
  sql(`update learner_state set state='{"updatedAt":"2026-12-20T00:00:00.000Z","bad":true}'`);
  ok(file('supabase/backup/restore.sql','-v','commit=yes'));
  assert.equal(sql(`select count(*) from learner_state where state?'bad'`),'2');
  ok(file('supabase/backup/restore.sql','-v','commit=yes','-v',`replace_user=${A}`));
  assert.equal(sql(`select user_id from learner_state where state?'bad'`),B);
  assert.equal(sql(`select (state->>'updatedAt')::timestamptz>now()-interval '1 minute' and state?'notes' from learner_state where user_id='${A}'`),'t','dated now, so a phone takes it');
  sql(`delete from auth.users where id='${B}'`);
  const them=others(),said=ok(file('supabase/backup/restore.sql','-v','commit=yes'));
  assert.match(said,/learner_state\s+\|\s+2 \|\s+0 \|\s+0 \|\s+1 \|\s+0/);
  assert.equal(sql(`select count(*) from learner_state where user_id='${B}'`),'0');
  assert.deepEqual(others(),them);
});

test('a damaged file stops the restore and leaves the tables as they were',{skip},()=>{
  const f=path.join(out,'pasko-tef_ai_questions.csv'),was=all();
  fs.writeFileSync(f,fs.readFileSync(f,'utf8').slice(0,-60));
  sql(`create table keep as select * from learner_state;delete from learner_state`);
  const gone=all(),r=file('supabase/backup/restore.sql','-v','commit=yes');
  assert.notEqual(r.status,0);assert.deepEqual(all(),gone);
  sql('insert into learner_state select * from keep;drop table keep');assert.deepEqual(all(),was);
});
