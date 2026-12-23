// A small site with a login: Node's own http, crypto and sqlite, nothing installed.
import http from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

const db = new DatabaseSync('site.db');
db.exec(`create table if not exists users (id integer primary key, name text unique, salt text, hash text);
         create table if not exists sessions (id text primary key, user_id integer, made text)`);
const hashOf = (password, salt) => scryptSync(password, salt, 32).toString('hex');
if (!db.prepare('select 1 from users').get()) {
  const salt = randomBytes(8).toString('hex');
  db.prepare('insert into users (name, salt, hash) values (?, ?, ?)').run('mina', salt, hashOf('blue-kettle-9', salt));
}
const log = (...x) => console.log(...x);
const body = async (req) => { let s = ''; for await (const c of req) s += c; return new URLSearchParams(s); };
const cookie = (req) => /(?:^|; )sid=([^;]+)/.exec(req.headers.cookie ?? '')?.[1];

// Who sent this request? Only the cookie can say.
const whoIs = (req) => {
  const sid = cookie(req);
  if (!sid) return;
  const user = db.prepare('select users.name from sessions join users on users.id = user_id where sessions.id = ?').get(sid);
  log('db: session', sid, '->', user);
  return user;
};

http.createServer(async (req, res) => {
  log(req.method, req.url, 'cookie:', req.headers.cookie ?? 'none');
  if (req.method === 'POST' && req.url === '/login') {
    const form = await body(req);
    const user = db.prepare('select * from users where name = ?').get(form.get('name'));
    log('db: user', user);
    const same = user && timingSafeEqual(Buffer.from(hashOf(form.get('password'), user.salt)), Buffer.from(user.hash));
    log('hash is the same:', same);
    if (!same) { res.writeHead(401).end('Wrong name or password\n'); return; }
    const sid = randomBytes(16).toString('hex');
    db.prepare('insert into sessions values (?, ?, ?)').run(sid, user.id, new Date().toISOString());
    res.writeHead(303, { 'Set-Cookie': `sid=${sid}; HttpOnly; SameSite=Lax; Path=/`, Location: '/' }).end();
    return;
  }
  const user = whoIs(req);
  if (!user) { res.writeHead(401).end('Who are you?\n'); return; }
  res.end(`Hello, ${user.name}\n`);
}).listen(4173, '127.0.0.1', () => log('ready'));
