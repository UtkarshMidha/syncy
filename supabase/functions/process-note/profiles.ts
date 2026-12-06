import { entities, parseBlinq } from './blinq.ts';

// Public profile pages the app may read on the user's behalf. Fixed allowlist: this is not a generic URL fetcher.
const HOSTS = ['blinq.me', 's.blinq.me', 'github.com', 'api.github.com', 't.me'];
const UA = 'Mozilla/5.0 (compatible; Syncy)';
type Profile = { name: string; role: string; company: string; email: string; phone: string; address: string; extra: string };
const blank = (): Profile => ({ name: '', role: '', company: '', email: '', phone: '', address: '', extra: '' });

/** GET that follows redirects by hand so every hop stays on the allowlist (s.blinq.me redirects to blinq.me). */
async function get(url: URL, headers: Record<string, string> = {}) {
  for (let hop = 0; hop < 3; hop++) {
    if (url.protocol !== 'https:' || !HOSTS.includes(url.hostname)) throw new Error('This site is not supported.');
    const res = await fetch(url, { headers: { 'User-Agent': UA, ...headers }, redirect: 'manual', signal: AbortSignal.timeout(8000) });
    const next = res.headers.get('location');
    if (res.status >= 300 && res.status < 400 && next) { url = new URL(next, url); continue; }
    if (!res.ok) throw new Error(`${url.hostname} returned ${res.status}.`);
    return res;
  }
  throw new Error('Too many redirects.');
}
const meta = (html: string, prop: string) => entities(html.match(new RegExp(`property="${prop}" content="([^"]*)"`))?.[1] || '').replace(/[ \t]+/g, ' ').trim();

export async function fetchProfile(raw: string): Promise<Profile> {
  const url = new URL(raw);
  const handle = url.pathname.split('/').filter(Boolean)[0] || '';
  const profile = blank();
  if (url.hostname.endsWith('blinq.me')) {
    Object.assign(profile, parseBlinq((await (await get(url)).text()).slice(0, 1_500_000)));
  } else if (url.hostname === 'github.com' && /^[\w-]{1,39}$/.test(handle)) {
    const user = await (await get(new URL(`https://api.github.com/users/${handle}`), { Accept: 'application/vnd.github+json' })).json();
    profile.name = user.name || '';
    profile.company = String(user.company || '').replace(/^@/, '');
    profile.email = user.email || '';
    profile.address = user.location || '';
    profile.extra = [user.bio && `Bio: ${user.bio}`, user.blog && `Website: ${user.blog}`, user.twitter_username && `X: @${user.twitter_username}`].filter(Boolean).join('\n');
  } else if (url.hostname === 't.me' && /^\w{3,64}$/.test(handle)) {
    const html = (await (await get(new URL(`https://t.me/${handle}`))).text()).slice(0, 300_000);
    const title = meta(html, 'og:title');
    const bio = meta(html, 'og:description');
    profile.name = /^Telegram/i.test(title) ? '' : title;
    profile.extra = [bio && !/^You can contact/i.test(bio) && `Bio: ${bio}`, `Telegram: @${handle}`].filter(Boolean).join('\n');
  } else throw new Error('This site is not supported.');
  const trim = (v: string, n: number) => String(v || '').trim().slice(0, n);
  const out: Profile = { name: trim(profile.name, 200), role: trim(profile.role, 200), company: trim(profile.company, 200), email: trim(profile.email, 200), phone: trim(profile.phone, 100), address: trim(profile.address, 300), extra: trim(profile.extra, 1000) };
  if (!out.name && !out.email && !out.company && !out.extra.replace(/^Telegram: .*$/m, '').trim()) throw new Error('No profile data found on that page.');
  return out;
}
