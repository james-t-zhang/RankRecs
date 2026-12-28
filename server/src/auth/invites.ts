// Private-beta invites, handed out in waves. Each code can be capped (25 sign-ups) and set to
// expire, so a code that leaks runs out on its own. Managed with `npm run invite` (scripts/invite.ts).

import { randomInt } from 'node:crypto';
import type { Db } from '../db/prisma';
import type { Invite, Prisma } from '../generated/prisma/client';
import { HttpError } from '../lib/errors';

/** No 0/o, 1/l/i: codes get read aloud and retyped. */
const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';
const RANDOM_LENGTH = 8;

export function normalizeInvite(invite: unknown): string {
  return typeof invite === 'string' ? invite.trim().toLowerCase().slice(0, 64) : '';
}

/** e.g. "w2-k7m3x9qa": the wave up front so you can tell codes apart at a glance. */
export function generateInviteCode(wave: number): string {
  let random = '';
  for (let i = 0; i < RANDOM_LENGTH; i++) random += ALPHABET[randomInt(ALPHABET.length)];
  return `w${wave}-${random}`;
}

export interface NewInvites {
  wave: number;
  count?: number;
  maxUses?: number | null;
  expiresAt?: Date | null;
  note?: string | null;
}

export async function createInvites(db: Db, { wave, count = 1, maxUses = null, expiresAt = null, note = null }: NewInvites) {
  if (!Number.isInteger(wave) || wave < 1) throw new Error('Wave must be a whole number from 1');
  if (maxUses !== null && (!Number.isInteger(maxUses) || maxUses < 1)) throw new Error('Uses must be a whole number from 1');
  const data = Array.from({ length: count }, () => ({ code: generateInviteCode(wave), wave, maxUses, expiresAt, note }));
  await db.invite.createMany({ data });
  return db.invite.findMany({ where: { code: { in: data.map((d) => d.code) } }, orderBy: { code: 'asc' } });
}

export function listInvites(db: Db, wave?: number) {
  return db.invite.findMany({ where: wave ? { wave } : {}, orderBy: [{ wave: 'asc' }, { createdAt: 'asc' }] });
}

/** Stops a code (or a whole wave) from creating more accounts. Accounts already made keep working. */
export async function revokeInvites(db: Db, target: { code: string } | { wave: number }, now = new Date()) {
  const where = 'code' in target ? { code: normalizeInvite(target.code) } : { wave: target.wave };
  const { count } = await db.invite.updateMany({
    where: { ...where, OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] },
    data: { expiresAt: now },
  });
  return count;
}

export type InviteStatus = 'active' | 'expired' | 'used_up';

export function inviteStatus(invite: Invite, now = new Date()): InviteStatus {
  if (invite.expiresAt && invite.expiresAt <= now) return 'expired';
  if (invite.maxUses !== null && invite.uses >= invite.maxUses) return 'used_up';
  return 'active';
}

const required = () =>
  new HttpError(403, 'invite_required', 'RankRecs is in a private beta: creating an account needs an invite code.');

/** Throws a clear error unless `invite` can create an account right now. Returns the normalized code. */
export async function checkInvite(db: Db | Prisma.TransactionClient, invite: unknown, now = new Date()): Promise<string> {
  const code = normalizeInvite(invite);
  if (!code) throw required();
  const found = await db.invite.findUnique({ where: { code } });
  if (!found) throw new HttpError(403, 'invite_invalid', 'That invite code isn’t valid. Check it and try again.');
  const status = inviteStatus(found, now);
  if (status === 'expired') throw new HttpError(403, 'invite_expired', 'That invite has expired. Ask for a new one.');
  if (status === 'used_up') throw new HttpError(403, 'invite_used_up', 'That invite has already been used up. Ask for a new one.');
  return code;
}

/**
 * Uses up one sign-up from the invite, atomically: parallel sign-ups can't push it past its limit.
 * Call inside the transaction that creates the account, so a failed sign-up gives the use back.
 */
export async function claimInvite(tx: Prisma.TransactionClient, invite: unknown, now = new Date()): Promise<string> {
  const code = await checkInvite(tx, invite, now);
  const { count } = await tx.invite.updateMany({
    where: {
      code,
      AND: [
        { OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] },
        { OR: [{ maxUses: null }, { uses: { lt: tx.invite.fields.maxUses } }] },
      ],
    },
    data: { uses: { increment: 1 } },
  });
  // Lost the race for the last use: report it the same way as a check would.
  if (count === 0) await checkInvite(tx, invite, now);
  if (count === 0) throw new HttpError(403, 'invite_used_up', 'That invite has already been used up. Ask for a new one.');
  return code;
}
