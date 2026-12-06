// A Blinq card page embeds its data as escaped JSON inside the HTML (\"firstName\":\"Ada\"); read the fields we store.
export const entities = (s: string) => s.replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&');
const unescapeJson = (s: string) => { try { return JSON.parse(`"${s}"`) as string; } catch { return s; } };
const str = (html: string, key: string) => {
  const raw = html.match(new RegExp(String.raw`\\"${key}\\":\\"((?:[^\\"]|\\\\.)*?)\\"`))?.[1];
  return raw ? unescapeJson(raw.replace(/\\\\/g, '\\')).trim() : '';
};
const firstValue = (html: string, key: string) => {
  const raw = html.match(new RegExp(String.raw`\\"${key}\\":\[\{[^\]]*?\\"value\\":\\"((?:[^\\"]|\\\\.)*?)\\"`))?.[1];
  return raw ? raw.trim() : '';
};

export function parseBlinq(html: string) {
  const ogTitle = entities(html.match(/property="og:title" content="([^"]*)"/)?.[1] || '').replace(/['’]s Blinq Card$/, '');
  const [ogRole, ogCompany] = entities(html.match(/property="og:description" content="([^"]*)"/)?.[1] || '').split(/\s+@\s+/);
  const name = [str(html, 'firstName'), str(html, 'lastName')].filter(Boolean).join(' ') || ogTitle;
  return {
    name,
    role: str(html, 'jobTitle') || ogRole || '',
    company: str(html, 'orgName') || ogCompany || '',
    email: firstValue(html, 'emails'),
    phone: firstValue(html, 'phoneNumbers'),
  };
}
