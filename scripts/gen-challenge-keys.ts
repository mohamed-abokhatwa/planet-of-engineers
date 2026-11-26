// Regenerates the Daily Challenge answer keys from src/data/challenges.ts:
//   supabase/migrations/0002_challenge_keys.sql   original 32-question bank (apps 1.0 and 1.1)
//   supabase/migrations/0007_challenge_keys2.sql  larger bank (apps 1.2+)
// Run after editing a question bank: npx tsx scripts/gen-challenge-keys.ts
import { writeFileSync } from 'fs';
import { CHALLENGES, CHALLENGES2 } from '../src/data/challenges';

function write(file: string, table: string, bank: { answer: number }[]) {
  const rows = bank.map((c, i) => `  (${i}, ${c.answer})`).join(',\n');
  writeFileSync(
    file,
    `-- Daily Challenge answer key. GENERATED from src/data/challenges.ts by scripts/gen-challenge-keys.ts. Do not edit by hand.
delete from public.${table};
insert into public.${table} (idx, answer) values
${rows};
`,
  );
  console.log(`${bank.length} keys written to ${file}`);
}
write('supabase/migrations/0002_challenge_keys.sql', 'challenge_keys', CHALLENGES);
write('supabase/migrations/0007_challenge_keys2.sql', 'challenge_keys2', CHALLENGES2);
