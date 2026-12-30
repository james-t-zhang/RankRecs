import type { PlayerProfile } from '@rankrecs/shared';
import request from 'supertest';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app';
import { config } from '../src/config';
import { db } from '../src/db/prisma';
import { clearWebApiCaches } from '../src/steam/webApi';
import { mockFetch } from './helpers';

const hasDb = Boolean(process.env.TEST_DATABASE_URL);
const MEMBER = '76561197960287930';
const STRANGER = '76561197960287931';
const PRIVATE_MEMBER = '76561197960287932';

const originalKey = config.steamApiKey;
const setSteamApiKey = (key: string | null) => ((config as { steamApiKey: string | null }).steamApiKey = key);

describe.skipIf(!hasDb)('GET /api/players/:steamId', () => {
  const app = createApp();

  beforeEach(async () => {
    clearWebApiCaches();
    setSteamApiKey('test-key');
    await db.$executeRawUnsafe('TRUNCATE "Session", "EmailCode", "Ranking", "User" CASCADE');
    mockFetch((url) => ({
      body: {
        response: {
          players: [{ steamid: url.searchParams.get('steamids'), personaname: 'Someone', communityvisibilitystate: 3 }],
        },
      },
    }));
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    setSteamApiKey(originalKey);
  });
  afterAll(() => db.$disconnect());

  it('says the Steam account is on RankRecs only when its owner allows it', async () => {
    await db.user.create({ data: { steamId: MEMBER, displayName: 'Member', discoverable: true } });
    await db.user.create({ data: { steamId: PRIVATE_MEMBER, displayName: 'Private' } });

    const member = await request(app).get(`/api/players/${MEMBER}`);
    expect(member.status).toBe(200);
    expect(member.body).toMatchObject({ steamId: MEMBER, personaName: 'Someone', onRankRecs: true } satisfies Partial<PlayerProfile>);

    const stranger = await request(app).get(`/api/players/${STRANGER}`);
    expect(stranger.body).toMatchObject({ steamId: STRANGER, onRankRecs: false });

    // Not discoverable (the default): looks exactly like someone who never joined.
    const hidden = await request(app).get(`/api/players/${PRIVATE_MEMBER}`);
    expect(hidden.body).toMatchObject({ steamId: PRIVATE_MEMBER, onRankRecs: false });
  });
});
