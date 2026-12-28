import { describe, expect, it } from 'vitest';
import { generateInviteCode, inviteStatus, normalizeInvite } from '../src/auth/invites';
import type { Invite } from '../src/generated/prisma/client';

const invite = (overrides: Partial<Invite> = {}): Invite => ({
  code: 'w1-abcdefgh',
  wave: 1,
  maxUses: null,
  uses: 0,
  expiresAt: null,
  note: null,
  createdAt: new Date(),
  ...overrides,
});

describe('invites', () => {
  it('generates readable codes that name their wave', () => {
    const codes = new Set(Array.from({ length: 200 }, () => generateInviteCode(3)));
    expect(codes.size).toBe(200);
    for (const code of codes) expect(code).toMatch(/^w3-[a-hjkmnp-z2-9]{8}$/);
  });

  it('normalizes what people type', () => {
    expect(normalizeInvite('  W2-AbC ')).toBe('w2-abc');
    expect(normalizeInvite(undefined)).toBe('');
    expect(normalizeInvite('x'.repeat(100))).toHaveLength(64);
  });

  it('works out whether an invite can still be used', () => {
    const now = new Date('2026-12-28T12:00:00Z');
    expect(inviteStatus(invite(), now)).toBe('active');
    expect(inviteStatus(invite({ maxUses: 2, uses: 1 }), now)).toBe('active');
    expect(inviteStatus(invite({ maxUses: 2, uses: 2 }), now)).toBe('used_up');
    expect(inviteStatus(invite({ expiresAt: now }), now)).toBe('expired');
  });
});
