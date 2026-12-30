import { Link } from 'react-router'

/** Where privacy and account questions go. Mail to it is forwarded (Cloudflare Email Routing). */
export const CONTACT_EMAIL = 'support@rankrecs.app'
const UPDATED = 'December 29, 2026'

const Contact = () => <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>

export function Privacy() {
  return (
    <article className="page legal">
      <h1>Privacy</h1>
      <p className="muted">Last updated {UPDATED}</p>
      <p>
        RankRecs lets you rank the games you play and get recommendations. This page explains what we store, why,
        and how to have it deleted. We don’t sell your data, show ads, or use tracking or analytics tools.
      </p>

      <h2>What we store</h2>
      <ul>
        <li>
          <strong>Your account:</strong> your email address (if you sign in with email, Google or Discord), the name
          and profile picture your Google, Steam or Discord account shares, and the IDs of the accounts you link, so
          you can sign in with them.
        </li>
        <li>
          <strong>Your password, only as a hash:</strong> if you set one, we store a one-way Argon2 hash, never the
          password itself.
        </li>
        <li>
          <strong>Your rankings:</strong> the games you rank, their order and scores, any review you write, and the
          hours played you chose to bring in from Steam.
        </li>
        <li>
          <strong>Sign-in data:</strong> hashed session tokens (so you stay signed in for up to 30 days), hashed
          one-time email codes (they expire after 10 minutes), and the invite code you joined with.
        </li>
      </ul>

      <h2>What we don’t store</h2>
      <ul>
        <li>
          Your Steam library. When you import it, we read it from Steam at that moment, hold it in memory for a few
          minutes, and keep only the games you choose to rank.
        </li>
        <li>Your IP address, beyond the short-lived counters that limit sign-in attempts.</li>
        <li>Anything from Google, Steam or Discord beyond what’s listed above.</li>
      </ul>

      <h2>How it’s used</h2>
      <ul>
        <li>To run your account and show you your rankings.</li>
        <li>
          To recommend games: your rankings are combined, anonymously, with other players’ to find games people with
          similar taste enjoy. Other players never see your list or your name.
        </li>
        <li>
          To show that you’re on RankRecs, only if you choose to: with “Show that I’m on RankRecs” turned on in your
          Account, anyone who looks up your Steam profile on the Players page sees that you have an account. It starts
          off, and while it’s off lookups show you as “Not listed”, the same as someone who never joined.
        </li>
        <li>To email you sign-in and confirmation codes. We don’t send marketing email.</li>
      </ul>

      <h2>Services we rely on</h2>
      <ul>
        <li>Railway hosts the server and database (in the US).</li>
        <li>Cloudflare serves the website and handles our domain.</li>
        <li>Resend delivers our emails.</li>
        <li>Steam provides game information and, if you connect it, your library.</li>
        <li>Google, Steam and Discord handle sign-in if you choose them.</li>
      </ul>
      <p>These services may keep their own short-term logs, such as IP addresses, under their own privacy policies.</p>

      <h2>Your browser</h2>
      <p>
        RankRecs uses no cookies. Your browser’s local storage keeps your sign-in token and small preferences, like
        your theme. Signing out removes the token.
      </p>

      <h2>Deleting your data</h2>
      <p>
        Delete your account any time from the Account page: your account, rankings, reviews and sign-in data are
        removed right away. If you can’t sign in, email <Contact /> from the address on your account (or tell us your
        Steam profile if you signed in with Steam) and we’ll delete it within 30 days.
      </p>

      <h2>Changes</h2>
      <p>If this policy changes, we’ll update the date above. Questions? Email <Contact />.</p>
      <p>
        <Link to="/terms">Terms of use</Link>
      </p>
    </article>
  )
}

export function Terms() {
  return (
    <article className="page legal">
      <h1>Terms of use</h1>
      <p className="muted">Last updated {UPDATED}</p>
      <p>By using RankRecs you agree to these terms.</p>

      <h2>A private beta</h2>
      <p>
        RankRecs is an early, invite-only beta. Features may change, break, or be removed, and data may be reset if
        something goes wrong. It’s provided as is, without warranties.
      </p>

      <h2>Your account</h2>
      <ul>
        <li>Keep your sign-in details to yourself. You’re responsible for what happens under your account.</li>
        <li>Invite codes are for the people they were given to; please don’t post them publicly.</li>
        <li>Don’t try to break, overload or get around the security of the service, or access others’ data.</li>
        <li>Reviews you write must not be unlawful, hateful or harassing.</li>
      </ul>
      <p>We may suspend accounts that break these rules.</p>

      <h2>Not affiliated with Valve</h2>
      <p>
        RankRecs is an independent project. It isn’t affiliated with, endorsed or sponsored by Valve or Steam. Game
        names, artwork and data belong to their owners and come from Steam’s public services.
      </p>

      <h2>Leaving</h2>
      <p>
        You can stop using RankRecs at any time and delete your account from the Account page; see the{' '}
        <Link to="/privacy">privacy page</Link>.
      </p>

      <h2>Contact</h2>
      <p>
        Questions about these terms? Email <Contact />.
      </p>
    </article>
  )
}
