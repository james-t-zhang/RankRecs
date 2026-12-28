// Private-beta invites from the command line. Uses DATABASE_URL, so against production run it
// with the production URL (e.g. `railway run npm run invite -- list`).
//
//   npm run invite -- create --wave 2 --uses 25 [--days 14] [--count 3] [--note "Discord friends"]
//   npm run invite -- list [--wave 2]
//   npm run invite -- revoke <code>        or        npm run invite -- revoke --wave 1

import { parseArgs } from 'node:util';
import { createInvites, inviteStatus, listInvites, revokeInvites } from '../auth/invites';
import { config } from '../config';
import { db } from '../db/prisma';

const USAGE = `Usage:
  npm run invite -- create --wave <n> [--uses <n>] [--days <n>] [--count <n>] [--note <text>]
  npm run invite -- list [--wave <n>]
  npm run invite -- revoke <code> | --wave <n>`;

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    wave: { type: 'string' },
    uses: { type: 'string' },
    days: { type: 'string' },
    count: { type: 'string' },
    note: { type: 'string' },
  },
});

const int = (value: string | undefined, name: string): number | undefined => {
  if (value === undefined) return undefined;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) throw new Error(`--${name} must be a whole number from 1`);
  return n;
};

const link = (code: string) => `${config.appUrl}/?invite=${code}`;
const day = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : 'never');

async function main() {
  const [command, target] = positionals;
  const wave = int(values.wave, 'wave');

  if (command === 'create') {
    if (!wave) throw new Error('create needs --wave');
    const days = int(values.days, 'days');
    const invites = await createInvites(db, {
      wave,
      count: int(values.count, 'count') ?? 1,
      maxUses: int(values.uses, 'uses') ?? null,
      expiresAt: days ? new Date(Date.now() + days * 86_400_000) : null,
      note: values.note ?? null,
    });
    for (const invite of invites) {
      console.log(`${invite.code}  (${invite.maxUses ?? 'unlimited'} uses, expires ${day(invite.expiresAt)})`);
      console.log(`  ${link(invite.code)}`);
    }
    if (!config.privateBeta) console.log('\nNote: PRIVATE_BETA is not "true" here, so sign-up is open and invites are ignored.');
    return;
  }

  if (command === 'list') {
    const invites = await listInvites(db, wave);
    if (invites.length === 0) return console.log('No invites yet. Create some with: npm run invite -- create --wave 1 --uses 25');
    console.table(
      invites.map((i) => ({
        wave: i.wave,
        code: i.code,
        used: i.maxUses === null ? `${i.uses}` : `${i.uses}/${i.maxUses}`,
        status: inviteStatus(i),
        expires: day(i.expiresAt),
        note: i.note ?? '',
      })),
    );
    return;
  }

  if (command === 'revoke') {
    if (!target && !wave) throw new Error('revoke needs a code or --wave');
    const count = await revokeInvites(db, target ? { code: target } : { wave: wave! });
    console.log(count ? `Revoked ${count} invite${count === 1 ? '' : 's'}. Accounts already made keep working.` : 'Nothing to revoke.');
    return;
  }

  console.log(USAGE);
  process.exitCode = 1;
}

main()
  .catch((err: unknown) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
