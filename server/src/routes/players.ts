import type { PlayerProfile, ResolvedProfile } from '@rankrecs/shared';
import { Router } from 'express';
import type { Db } from '../db/prisma';
import { badRequest } from '../lib/errors';
import { getOwnedGames, getPlayerSummary, isSteamId64, resolveSteamId } from '../steam/webApi';

function requireSteamId(value: string): string {
  if (!isSteamId64(value)) throw badRequest('steamId must be a 17-digit SteamID64');
  return value;
}

/** Public Steam profile data, for the Players page. */
export function playersRouter(db: Db) {
  const router = Router();

  // GET /api/players/resolve?q=https://steamcommunity.com/id/gabelogannewell
  // Accepts a SteamID64, a profile URL, or a custom profile name.
  router.get('/resolve', async (req, res) => {
    const q = req.query.q;
    if (typeof q !== 'string' || q.trim().length === 0 || q.length > 200) {
      throw badRequest('q is required (max 200 characters)');
    }
    res.json({ steamId: await resolveSteamId(q) } satisfies ResolvedProfile);
  });

  // GET /api/players/76561197960287930 -> the Steam profile, and whether it's on RankRecs. Only
  // users who chose to be discoverable say so: everyone else, member or not, looks the same.
  router.get('/:steamId', async (req, res) => {
    const steamId = requireSteamId(req.params.steamId);
    const [player, member] = await Promise.all([
      getPlayerSummary(steamId),
      db.user.findFirst({ where: { steamId, discoverable: true }, select: { id: true } }),
    ]);
    res.json({ ...player, onRankRecs: member !== null } satisfies PlayerProfile);
  });

  // GET /api/players/76561197960287930/games
  router.get('/:steamId/games', async (req, res) => {
    res.json(await getOwnedGames(requireSteamId(req.params.steamId)));
  });

  return router;
}
