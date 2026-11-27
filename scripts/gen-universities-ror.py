"""Builds supabase/migrations/0008_universities_ror.sql: adds the universities and colleges in the ROR registry
(https://ror.org, CC0) to the Hipo list already in the database, with Arabic names and short names (acronyms)
for searching. Duplicates of the Hipo list (same name, or same web domain) only add their Arabic name and aliases.

  1. Download the latest ROR data dump (JSON) from https://zenodo.org/communities/ror-data
  2. python3 scripts/gen-universities-ror.py path/to/vX-ror-data.json
"""
import json
import re
import sys
import unicodedata
from urllib.parse import urlparse

ROR = sys.argv[1]
HIPO = 'data/universities/world_universities_and_domains.json'
OUT = 'supabase/migrations/0008_universities_ror.sql'

# Same rule as scripts/gen-universities.ts, plus schools and hospitals that ROR also lists as "education".
NON_ENGINEERING = re.compile(
    r"\b(medical|medicine|nursing|dental|dentistry|pharmacy|pharmaceutical|health sciences?|allied health|veterinary|music|"
    r"conservatory|conservatoire|film|theolog\w*|seminary|bible|divinity|rabbinical|law school|school of law|culinary|"
    r"cosmetology|beauty|police|security college|dance|theatre|theater|fashion|hotel|tourism|hospitality|osteopath\w*|"
    r"chiropractic|midwifery|hospital|kindergarten|primary school|elementary school|middle school|high school|"
    r"secondary school|grammar school|sixth form|preparatory school|montessori)\b",
    re.I,
)
SCHOOL = re.compile(r"\bschool\b", re.I)
HIGHER = re.compile(r"universit|college|institut|polytechn|engineering|technolog|business school|graduate school|school of|academy|faculty|école|escuela|hochschule", re.I)


def fold(s: str) -> str:
    s = unicodedata.normalize('NFD', s)
    s = ''.join(ch for ch in s if not unicodedata.combining(ch) and ch != 'ـ')
    s = re.sub('[أإآٱ]', 'ا', s).replace('ة', 'ه').replace('ى', 'ي')
    s = re.sub(r"[^\w\s]", ' ', s.lower())
    return re.sub(r'\s+', ' ', s).strip()


def host(url):
    try:
        h = urlparse(url if '://' in url else 'http://' + url).hostname or ''
    except ValueError:
        return ''
    h = h.lower()
    return h[4:] if h.startswith('www.') else h


def clean(s):
    return re.sub(r'\s+', ' ', s.replace('‎', '').replace('‏', '')).strip()


# ── existing list (exactly as 0005 inserted it) ──
hipo_raw = json.load(open(HIPO))
existing = {}  # (country, lower name) -> record
by_domain = {}
for u in hipo_raw:
    name = clean(u['name'])
    cc = (u.get('alpha_two_code') or '').upper()
    if not re.fullmatch('[A-Z]{2}', cc) or not 3 <= len(name) <= 160 or NON_ENGINEERING.search(name):
        continue
    key = (cc, name.lower())
    if key in existing:
        continue
    rec = {'name': name, 'country': cc, 'ar': None, 'aliases': [], 'domains': [], 'web': None, 'new': False}
    existing[key] = rec
    for d in u.get('domains') or []:
        by_domain.setdefault((cc, d.lower().removeprefix('www.')), rec)
by_fold = {(r['country'], fold(r['name'])): r for r in existing.values()}

# ── ROR ──
added = {}
merged = 0
for o in json.load(open(ROR)):
    if 'education' not in o['types'] or o['status'] != 'active' or not o['locations']:
        continue
    if any(r['type'] == 'parent' for r in o.get('relationships', [])):
        continue  # faculties and departments of a university: the university itself is listed
    cc = o['locations'][0]['geonames_details'].get('country_code')
    names = o['names']
    en = next((n['value'] for n in names if 'ror_display' in n['types']), None)
    if not cc or not en:
        continue
    en = clean(en)
    if not 3 <= len(en) <= 160 or NON_ENGINEERING.search(en) or (SCHOOL.search(en) and not HIGHER.search(en)):
        continue
    ar = next((clean(n['value']) for n in names if n.get('lang') == 'ar' and 'label' in n['types']), None)
    aliases = []
    for n in names:
        v = clean(n['value'])
        if v != en and v != ar and n.get('lang') != 'ar' and ('acronym' in n['types'] or 'alias' in n['types'] or 'label' in n['types']):
            if 2 <= len(v) <= 120 and v not in aliases:
                aliases.append(v)
    aliases = aliases[:8]
    web = next((l['value'] for l in o['links'] if l['type'] == 'website'), None)
    if web and not re.match(r'^https?://', web, re.I):
        web = None
    hosts = {host(d) for d in (o.get('domains') or [])} | ({host(web)} if web else set())
    hosts.discard('')
    # Same university already in the list? Then only enrich it.
    twin = existing.get((cc, en.lower())) or by_fold.get((cc, fold(en))) or next((by_domain[(cc, h)] for h in hosts if (cc, h) in by_domain), None)
    if twin is None:
        twin = added.get((cc, en.lower()))
    if twin is not None:
        merged += 1
        if ar and not twin['ar']:
            twin['ar'] = ar
        for a in ([en] if en.lower() != twin['name'].lower() else []) + aliases:
            if a not in twin['aliases'] and len(twin['aliases']) < 10:
                twin['aliases'].append(a)
        continue
    rec = {'name': en, 'country': cc, 'ar': ar, 'aliases': aliases, 'domains': sorted(hosts)[:5], 'web': web, 'new': True}
    added[(cc, en.lower())] = rec
    by_fold[(cc, fold(en))] = rec
    for h in hosts:
        by_domain.setdefault((cc, h), rec)

enriched = [r for r in existing.values() if r['ar'] or r['aliases']]
new = sorted(added.values(), key=lambda r: (r['country'], r['name']))
countries = {r['country'] for r in existing.values()} | {r['country'] for r in new}


def q(s):
    return 'null' if s is None else "'" + s.replace("'", "''") + "'"


def arr(xs):
    return "'{}'::text[]" if not xs else 'array[' + ', '.join(q(x) for x in xs) + ']'


lines = [
    '-- Universities, part 2. GENERATED by scripts/gen-universities-ror.py from the ROR registry (CC0). Do not edit by hand.',
    f'-- Adds {len(new)} universities and colleges, and Arabic names / short names to {len(enriched)} already listed.',
    f'-- Together with 0005 the list covers {len(countries)} countries. Safe to run again.',
    '',
    'create schema if not exists extensions;',
    'create extension if not exists unaccent with schema extensions;',
    '',
    'alter table public.universities add column if not exists name_ar text check (char_length(name_ar) <= 200);',
    "alter table public.universities add column if not exists aliases text[] not null default '{}';",
    'alter table public.universities add column if not exists search_key text;',
    '',
    '/** Lower case, no accents, Arabic letter variants folded (أ إ آ = ا, ة = ه, ى = ي), no diacritics or tatweel. */',
    'create or replace function public.fold_text(t text)',
    'returns text language sql stable set search_path = public, extensions as $$',
    "  select btrim(regexp_replace(regexp_replace(lower(translate(extensions.unaccent(coalesce(t, '')), 'أإآٱةى', 'ااااهي')),",
    "    '[ً-ٰٕـ]', '', 'g'), '[^[:alnum:][:space:]]', ' ', 'g'));",
    '$$;',
    '',
    'create or replace function public.universities_search_key()',
    'returns trigger language plpgsql set search_path = public, extensions as $$',
    'begin',
    "  new.search_key := ' ' || fold_text(new.name || ' ' || coalesce(new.name_ar, '') || ' ' || array_to_string(new.aliases, ' ') || ' ' || array_to_string(new.domains, ' '));",
    '  return new;',
    'end $$;',
    'drop trigger if exists universities_search_key on public.universities;',
    'create trigger universities_search_key before insert or update of name, name_ar, aliases, domains on public.universities',
    '  for each row execute function public.universities_search_key();',
    '',
]
if enriched:
    for i in range(0, len(enriched), 500):
        rows = ',\n'.join(f"  ({q(r['country'])}, {q(r['name'].lower())}, {q(r['ar'])}, {arr(r['aliases'])})" for r in enriched[i:i + 500])
        lines += [
            'update public.universities u set name_ar = coalesce(u.name_ar, v.ar), aliases = (select coalesce(array_agg(distinct a), \'{}\') from unnest(u.aliases || v.al) a)',
            f'from (values\n{rows}\n) as v(cc, lname, ar, al)',
            'where u.country = v.cc and lower(u.name) = v.lname;',
        ]
for i in range(0, len(new), 500):
    rows = ',\n'.join(f"  ({q(r['name'])}, {q(r['country'])}, {q(r['ar'])}, {arr(r['aliases'])}, {arr(r['domains'])}, {q(r['web'])})" for r in new[i:i + 500])
    lines += [
        'insert into public.universities (name, country, name_ar, aliases, domains, web) values',
        rows,
        'on conflict (country, lower(name)) do update set name_ar = coalesce(public.universities.name_ar, excluded.name_ar);',
    ]
lines += [
    '',
    '-- search keys for rows that existed before this migration (and requested ones)',
    "update public.universities set name = name where search_key is null;",
    '',
    'create index if not exists universities_country_status_idx on public.universities (country, status);',
    '',
    '-- Search in English or Arabic, by name, short name or web domain. p_country = \'*\' searches every country',
    '-- (the app does that when nothing matches in the chosen country). Old apps keep the same call and columns.',
    'drop function if exists public.search_universities(text, text);',
    'create function public.search_universities(p_country text, p_query text)',
    'returns table (id int, name text, country char(2), members int, status text, name_ar text)',
    'language sql stable security definer set search_path = public, extensions as $$',
    "  with q as (select fold_text(p_query) as s)",
    '  select u.id, u.name, u.country, (select count(*)::int from profiles p where p.university_id = u.id), u.status, u.name_ar',
    '  from universities u, q',
    "  where (u.country = upper(p_country) or (p_country = '*' and char_length(q.s) >= 3))",
    '    and (u.status = \'approved\' or (u.status = \'pending\' and u.requested_by = auth.uid()))',
    "    and (q.s = '' or coalesce(u.search_key, ' ' || fold_text(u.name)) like '%' || q.s || '%')",
    '  order by (select count(*) from profiles p where p.university_id = u.id) desc,',
    "    (coalesce(u.search_key, '') like '% ' || q.s || '%') desc, u.name",
    '  limit 80;',
    '$$;',
    'revoke all on function public.search_universities(text, text) from public, anon;',
    'grant execute on function public.search_universities(text, text) to authenticated;',
    '',
]
open(OUT, 'w').write('\n'.join(lines))
print(f'{len(new)} new, {merged} ROR entries merged into existing rows ({len(enriched)} enriched), {len(countries)} countries,',
      f"{sum(1 for r in new if r['ar']) + sum(1 for r in enriched if r['ar'])} with Arabic names")
