// A stand-in for Supabase, for tests only. The database is a real Postgres running the real files from supabase/.
// Sign-in is pretend: "Google" lets the test choose who comes back. Needs npm install and a disposable Postgres in PGURL.
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { createHash, createHmac, randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
const sql = f => readFileSync(new URL(`../supabase/${f}`, import.meta.url), 'utf8');
const b64 = v => Buffer.from(typeof v === 'string' ? v : JSON.stringify(v)).toString('base64url');

export async function startCloud(url = process.env.PGURL ?? 'postgres://postgres@127.0.0.1:5544/postgres') {
  const pg = createRequire(import.meta.url)('pg');
  const root = new pg.Client(url); await root.connect(); const name = 'irl_' + randomUUID().slice(0, 8); await root.query(`create database ${name}`);
  const db = new pg.Pool({ connectionString: Object.assign(new URL(url), { pathname: '/' + name }).href, max: 12 }); db.on('connect', k => k.on('error', () => {}));
  await db.query(`do $$ begin create role anon nologin; exception when duplicate_object then null; end $$; do $$ begin create role authenticated nologin; exception when duplicate_object then null; end $$;
    create schema auth; create table auth.users (id uuid primary key, email text); grant usage on schema auth, public to anon, authenticated;
    create function auth.uid() returns uuid language sql stable as $$ select (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')::uuid $$;
    alter default privileges in schema public grant all on tables to anon, authenticated; alter default privileges in schema public grant execute on functions to anon, authenticated;`); // Supabase's own open defaults
  for (let i = 0; i < 2; i++) { await db.query(sql('1-schema.sql')); await db.query(sql('2-catalog.sql')); } // twice: they must be safe to run again
  const users = {}, codes = new Map(), tokens = new Map(), state = { down: false, next: 'ada' };
  const user = async who => { if (!users[who]) { users[who] = randomUUID(); await db.query('insert into auth.users values ($1, $2)', [users[who], `${who}@example.test`]); } return users[who]; };
  // Runs one statement as a signed-in player (or as nobody), the way the Supabase API does.
  const as = async (uid, text, args = []) => { const c = await db.connect(); try { await c.query('begin'); await c.query(`select set_config('request.jwt.claims', $1, true)`, [uid ? JSON.stringify({ sub: uid }) : '']); await c.query(`set local role ${uid ? 'authenticated' : 'anon'}`); const r = await c.query(text, args); await c.query('commit'); return r.rows; } catch (e) { await c.query('rollback'); throw e; } finally { c.release(); } };
  const rpc = async (uid, fn, args = {}) => { const k = Object.keys(args); if (!/^[a-z_]+$/.test(fn) || !k.every(x => /^[a-z_]+$/.test(x))) throw new Error('bad call'); return (await as(uid, `select public.${fn}(${k.map((x, i) => `${x} => $${i + 1}`).join(', ')}) as r`, k.map(x => args[x] && typeof args[x] === 'object' ? JSON.stringify(args[x]) : args[x])))[0]?.r ?? null; };
  const session = uid => { const now = Math.floor(Date.now() / 1000), body = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: uid, role: 'authenticated', aud: 'authenticated', exp: now + 3600, iat: now })}`, refresh_token = randomUUID(); tokens.set(refresh_token, uid); return { access_token: `${body}.${createHmac('sha256', 'test-only').update(body).digest('base64url')}`, token_type: 'bearer', expires_in: 3600, expires_at: now + 3600, refresh_token, user: { id: uid, aud: 'authenticated', role: 'authenticated', app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString() } }; };
  const who = q => { const [h, b, sig] = (q.headers.authorization ?? '').slice(7).split('.'); return sig && createHmac('sha256', 'test-only').update(`${h}.${b}`).digest('base64url') === sig ? JSON.parse(Buffer.from(b, 'base64url')).sub : null; };
  const server = createServer(async (q, r) => {
    const u = new URL(q.url, 'http://x'), send = (code, v) => r.writeHead(code, { 'content-type': 'application/json', ...cors }).end(v === undefined ? '' : JSON.stringify(v)), cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*, authorization, apikey, content-type, x-client-info, x-supabase-api-version, content-profile, accept-profile', 'access-control-allow-methods': '*' };
    if (state.down) return q.socket.destroy(); if (q.method === 'OPTIONS') return r.writeHead(204, cors).end();
    let body = ''; for await (const c of q) body += c; const j = body ? JSON.parse(body) : {};
    if (u.pathname === '/auth/v1/authorize') { const back = new URL(u.searchParams.get('redirect_to')); if (state.next === null) back.searchParams.set('error', 'access_denied'); else { const code = randomUUID(); codes.set(code, { uid: await user(state.next), challenge: u.searchParams.get('code_challenge') }); back.searchParams.set('code', code); } return r.writeHead(302, { location: back.href }).end(); }
    if (u.pathname === '/auth/v1/token') { const g = u.searchParams.get('grant_type'), c = codes.get(j.auth_code); if (g === 'pkce') { codes.delete(j.auth_code); return c && createHash('sha256').update(j.code_verifier).digest('base64url') === c.challenge ? send(200, session(c.uid)) : send(400, { error_code: 'bad_code', msg: 'bad code' }); } const uid = tokens.get(j.refresh_token); return uid ? send(200, session(uid)) : send(400, { error_code: 'refresh_token_not_found', msg: 'no' }); }
    if (u.pathname === '/auth/v1/logout') return r.writeHead(204, cors).end();
    if (u.pathname === '/auth/v1/user') { const uid = who(q); return uid ? send(200, session(uid).user) : send(401, { msg: 'no' }); }
    if (u.pathname.startsWith('/rest/v1/rpc/')) { try { return send(200, await rpc(who(q), u.pathname.slice(13), j)); } catch (e) { return send(e.code === '42501' ? 403 : 400, { message: e.message, code: e.code }); } }
    send(404, {});
  }).listen(0, '127.0.0.1');
  await new Promise(ok => server.once('listening', ok));
  return { url: `http://127.0.0.1:${server.address().port}`, db, as, rpc, user, state, stop: async () => { server.closeAllConnections(); server.close(); await db.end(); while ((await root.query('select 1 from pg_stat_activity where datname = $1', [name])).rowCount) await new Promise(ok => setTimeout(ok, 50)); await root.query(`drop database ${name}`); await root.end(); } };
}
