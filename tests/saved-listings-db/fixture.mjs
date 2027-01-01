import {execFileSync} from "node:child_process";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {createServer} from "node:net";
import {randomBytes} from "node:crypto";
import {writeFileSync,mkdtempSync, readFileSync, rmSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {join} from "node:path";

const {Client} = createRequire(import.meta.url)("pg");
const root = fileURLToPath(new URL("../../", import.meta.url));
const baseline = file => readFileSync(join(process.env.SAVED_BASELINE || root,file), "utf8");
export const release = phase => readFileSync(join(root,"supabase/releases/saved-listings-v1",phase+".sql"),"utf8");

export async function withDatabase(run) {
  const bin = process.env.PG_BINDIR || execFileSync("pg_config", ["--bindir"], {encoding:"utf8"}).trim();
  const port = await new Promise((resolve,reject) => {
    const server = createServer().on("error", reject);
    server.listen(0,"127.0.0.1",()=>{const {port}=server.address();server.close(()=>resolve(port));});
  });
  const password=randomBytes(32).toString("base64");
  const temp = mkdtempSync("/tmp/selqiro-saved-");
  const sessions = new Set();
  const data = join(temp,"data");
  const invoke = (tool,args) => execFileSync(join(bin,tool), ["-D",data,...args], {
    env:{PATH:process.env.PATH,HOME:temp,LC_ALL:"C",TZ:"UTC"}, timeout:30000, stdio:["ignore","pipe","pipe"]
  });
  const connect = async () => {
    const db = new Client({host:"127.0.0.1", port, password, user:"postgres", database:"postgres", ssl:false});
    await db.connect();
    sessions.add(db);
    return db;
  };
  let started=false;
  try {
    writeFileSync(join(temp,"secret"),password+"\n",{mode:0o600});
    invoke("initdb", ["-U","postgres","-A","scram-sha-256","--pwfile="+join(temp,"secret"),"--no-locale","-E","UTF8"]);
    try { invoke("pg_ctl", ["start","-w","-l",join(temp,"server.log"),"-o", "-c listen_addresses=127.0.0.1 -c unix_socket_directories='' -p "+port]); } catch {throw new Error(readFileSync(join(temp,"server.log"), "utf8"));}
    started=true;
    const db = await connect();
    assert.equal((await db.query("SHOW listen_addresses")).rows[0].listen_addresses,"127.0.0.1");
    return await run({db,connect});
  } finally {
    await Promise.allSettled(Array.from(sessions, db=>db.end()));
    if(started) invoke("pg_ctl",["stop","-m","immediate","-w"]);
    rmSync(temp,{recursive:true,force:true});
  }
}

function declaration(file,name) {
  const sql = baseline(file);
  const marker = "FUNCTION "+name+"(";
  const start = sql.indexOf(marker);
  assert.ok(start>=0, marker);
  const body = sql.slice(start);
  const tag = /\bAS\s+(\$\w*\$)/i.exec(body);
  const end = body.indexOf(tag[1]+";",tag.index+tag[0].length);
  assert.ok(end>0, marker);
  return "CREATE "+body.slice(0,end+tag[1].length+1);
}

// Existing auth, profile, account and public detail routines, synthetic data only.
// This test does not exercise hosted JWT transport or the price tuple validator.
async function assertDisposable(db) {
  const check = (await db.query("SELECT inet_server_addr()='127.0.0.1' AND current_database()='postgres' AND current_user='postgres' AND current_setting('data_directory') ~ '^(/private)?/tmp/selqiro-saved-[A-Za-z0-9]{6}/data$' AS disposable")).rows[0];
  assert.ok(check.disposable);
}
export async function base(db) {
  await assertDisposable(db);
  await db.query(baseline("tests/profile-following-v1/sql-fixture.sql"));
  await db.query(`
    RESET search_path;
    ALTER TABLE public.identity_profiles ADD COLUMN display_name text, ADD COLUMN avatar_url text;
    CREATE TABLE provider_controls_private.hidden_providers(
      viewer_user_id uuid,provider_identity_id uuid,hidden_until timestamptz, PRIMARY KEY(viewer_user_id,provider_identity_id));
    CREATE SCHEMA listing_terms_private;
    CREATE TABLE listing_terms_private.listing_terms(listing_id bigint PRIMARY KEY,transaction_kind text,rental_period text);
    CREATE TABLE public.listings(
      id bigint PRIMARY KEY,identity_id uuid,user_id uuid,created_at timestamptz DEFAULT now(),status text,active_until timestamptz,
      title text,description text,price_kind text,price_amount numeric,currency text,price_revision bigint,price text,category text,
      manufacturer text,part_number text,oem_number text,vehicle_brand text,vehicle_model text,vehicle_year text,engine text,
      subcategory text,details jsonb DEFAULT '{}',condition text,country text,city text,image text);
    CREATE TABLE public.listing_images(id uuid PRIMARY KEY,listing_id bigint,is_primary boolean,sort_order integer,created_at timestamptz,
      thumb_url text,medium_url text,original_url text);
    CREATE FUNCTION public.listing_price_tuple_valid_v1(text,numeric,text,bigint,text) RETURNS boolean LANGUAGE sql IMMUTABLE AS $$SELECT true$$;
    CREATE FUNCTION public.listing_actor_uid_hosted_v1() RETURNS uuid LANGUAGE sql STABLE AS $$SELECT auth.uid()$$;
    REVOKE ALL ON SCHEMA listing_terms_private FROM PUBLIC,anon,authenticated,service_role;
  `);
  await db.query(declaration("supabase/releases/listing-offer-terms-v1/01_terms.sql","listing_terms_private.project_terms"));
  await db.query(declaration("supabase/labs/listing-public-read-v1/10_price_read_model.sql","public.listing_price_read_model_v1"));
  for (const name of ["public.public_listing_detail_field_spec_v1","public.public_listing_detail_values_v1"])
    await db.query(declaration("supabase/labs/listing-public-read-v1/12_public_detail_fields.sql",name));
  await db.query(baseline("supabase/releases/listing-offer-terms-v1/06_detail.sql"));
}
export async function fixture(db) {
  await base(db);
  await db.query(release("release"));
}

const uuid = n => "00000000-0000-4000-8000-"+String(n).padStart(12,"0");
export const ids = {user:uuid(1), identity:uuid(101), business:uuid(301), company:uuid(201),
  otherUser:uuid(2), otherIdentity:uuid(102), thirdUser:uuid(3), thirdIdentity:uuid(103)};
export async function seed(db) {
  await assertDisposable(db);
  const {user,identity,business,company,otherUser,otherIdentity,thirdUser,thirdIdentity}=ids;
  for (const [owner,profile,slug] of [[user,identity,"buyer"],[otherUser,otherIdentity,"seller"],[thirdUser,thirdIdentity,"third"]]) {
    await db.query("INSERT INTO auth.users(id,created_at) VALUES($1,now())",[owner]);
    await db.query("INSERT INTO public.profiles(id) VALUES($1)",[owner]);
    await db.query("INSERT INTO account_lifecycle_private.account_states(account_user_id) VALUES($1)",[owner]);
    await db.query("INSERT INTO public.identities(id,type,user_id) VALUES($1,'private',$2)",[profile,owner]);
    await db.query("INSERT INTO public.identity_profiles(identity_id,slug,created_by_user_id,display_name) VALUES($1,$2,$3,$2)",[profile,slug,owner]);
    await db.query("UPDATE public.profiles SET active_identity_id=$1 WHERE id=$2",[profile,owner]);
  }
  await db.query("INSERT INTO public.business_accounts(id,owner_user_id) VALUES($1,$2)",[company,user]);
  await db.query("INSERT INTO public.business_members(business_account_id,user_id) VALUES($1,$2)",[company,user]);
  await db.query("INSERT INTO public.identities(id,type,business_account_id) VALUES($1,'business',$2)",[business,company]);
  await db.query("INSERT INTO public.identity_profiles(identity_id,slug,created_by_user_id) VALUES($1,'company',$2)",[business,user]);
  await db.query(`INSERT INTO public.listings(id,identity_id,user_id,status,title,price_kind,price_amount,currency,price_revision,country,city)
    VALUES(206,$1,$2,'active','Example car','fixed',8900,'EUR',1,'EE','Tallinn')`,[otherIdentity,otherUser]);
}
export async function asUser(db, userId) {
  await db.query("SET ROLE authenticated");
  await db.query("SELECT set_config('request.jwt.claim.sub',$1,false),set_config('request.jwt.claim.role','authenticated',false)",[userId]);
}
