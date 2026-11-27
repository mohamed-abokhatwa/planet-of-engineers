# Universities

Two open lists, merged:

- `world_universities_and_domains.json`: *University Domains and Names* by Hipo
  (https://github.com/Hipo/university-domains-list), MIT licence (see `LICENSE.txt`).
  `scripts/gen-universities.ts` writes `supabase/migrations/0005_universities.sql`.
- The **ROR registry** (https://ror.org, CC0): every active organisation of type "education" (not faculties or
  departments of a listed university). Download the JSON dump from https://zenodo.org/communities/ror-data (not kept
  in the repo: 340 MB) and run `python3 scripts/gen-universities-ror.py path/to/ror-data.json`, which writes
  `supabase/migrations/0008_universities_ror.sql`. Entries that are already in the Hipo list (same name or web domain)
  only add their Arabic name and short names. Built from ROR v2.16 (19 Nov 2026): about 27,800 universities in 221 countries.

Both drop institutions that clearly teach no engineering (medical, nursing, dental, pharmacy, music, art, theology,
police and similar colleges, and schools). Search folds Arabic letter variants (أ إ آ = ا, ة = ه, ى = ي) and accents,
and matches names, Arabic names, short names and email domains. Missing universities can be requested in the app and
approved by a moderator.
