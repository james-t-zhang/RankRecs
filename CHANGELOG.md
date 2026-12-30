# Patch notes

What changed in each version of [RankRecs](https://rankrecs.app), newest first.

Each version has a git tag (for example `beta-1.0`) and a matching [GitHub release](https://github.com/james-t-zhang/RankRecs/releases).

| Version | Name | Released |
| --- | --- | --- |
| [Beta 1.1](#beta-11-social) | Social | In development |
| [Beta 1.0](#beta-10-basic) | Basic | December 30, 2026 |

---

## Beta 1.1: Social

_In development._ RankRecs gets a social side, with profiles you can customize.

### Planned

- **Friends.** Find your Steam friends by name, send and accept friend requests.
- **Player pages.** Your favorite games, Steam achievement progress, stats and rankings, shared with friends only.
- **Friends' picks.** See what For You recommends for a friend.
- **Customization.** Choose the games and achievements you showcase, and write a short bio.

---

## Beta 1.0: Basic

_Released December 30, 2026._ The first closed beta, invite only.

### Ranking

- Rank games by picking a favorite in quick head-to-head matchups. Each game gets a score out of 100.
- Sort games into liked, okay and disliked first, so matchups start in the right place.
- Write a review and add hours played for any ranked game.
- **Rank Setup** imports your Steam library and ranks it a few games at a time. You can leave and resume later.

### Discovering games

- **Home** lists trending games and keeps loading more as you scroll.
- **Search** any game on Steam and open its page: screenshots, reviews, price, genres and platforms.
- **For You** recommends games loved by players with similar rankings, filled in with Steam's "More like this".
  - **Discover** rows suggest well-reviewed games from genres you rarely play.
  - **Filters** narrow picks by genre and price, including free games only.
- **Hover any game** for a quick preview with a screenshot slideshow, rating, summary, genres and a Rank it button.

### Players

- Look up any public Steam profile by link, custom name or SteamID, and browse its library.
- A badge shows whether the player is on RankRecs. Only members who turn on "Show that I'm on RankRecs" are shown as members; everyone else shows as "Not listed".
- A failed lookup shakes the button, shows the reason beside it and offers to try again.

### Accounts and privacy

- Sign in with email and password, a one-time email code, Google, Steam or Discord. Link several to one account.
- A privacy setting decides whether Players lookups show that you're on RankRecs. It starts off.
- Delete your account and all of its data from the Account page.
- [Privacy](https://rankrecs.app/privacy) and [Terms](https://rankrecs.app/terms) pages.

### Look and feel

- Light and dark themes, with a paint-pour wipe when switching.
- Pages slide left or right to follow the tab you pick.
- Loading content shows pulsing placeholders shaped like what's coming.
- Headers sit at the same height on every page.

### Behind the scenes

- Invite-only sign-up, with invites sent in waves.
- Rate limits on every route and security headers on the API.
- Nightly encrypted database backups.
