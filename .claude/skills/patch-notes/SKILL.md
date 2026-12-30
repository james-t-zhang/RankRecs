---
name: patch-notes
description: Draft or update RankRecs patch notes in CHANGELOG.md from the commits since the last release tag, and prepare a release (tag and GitHub release text). Use when the user asks for patch notes, a changelog entry, release notes, or to cut a new version.
---

# Patch notes for RankRecs

The patch notes live in `CHANGELOG.md` at the repo root. They're written for players and for people browsing the GitHub repo, not for developers.

## Versions

- Versions are named `Beta <major>.<minor>: <Name>`, for example "Beta 1.0: Basic" or "Beta 1.1: Social".
- Each released version has a git tag `beta-<major>.<minor>` (for example `beta-1.0`) on the commit that shipped it.
- A version still being built is listed as _In development_ with a **Planned** section.

## Steps

1. Find the last release tag: `git describe --tags --abbrev=0 --match "beta-*"`.
2. List what changed since then: `git log <tag>..HEAD --format="%h %s"`. Read the diffs of commits whose subject doesn't make the user-visible change clear.
3. Ask the user which version this is and its name, unless they already said.
4. Write the entry in `CHANGELOG.md`:
   - Put it above the older versions, and add a row to the table at the top.
   - Group the changes under the headings players care about, such as Ranking, Discovering games, Players, Accounts and privacy, Look and feel, Fixes, and Behind the scenes. Leave out empty groups.
   - Write one line per change, in plain words, saying what the player can now do or see. Bold the feature name when it helps the reader scan.
   - Leave out refactors, tests and tooling unless they change something for players. Group them as one line under Behind the scenes if they matter.
   - Never include secrets, private emails, internal URLs or names of testers.
5. When the version is released (not while it's in development), update `README.md`:
   - Change the "Current version" line under the intro to the new version and name, for example `**Current version: Beta 1.1 (Social).**`.
   - Check off its item in the Roadmap, and add the next version there if the user has named it.
6. Show the user the entry and the README changes, and wait for their approval before committing.
7. After approval, commit them together. Tag the release and push only when the user says so, then offer the GitHub release text: the same entry, with its heading as the release title.

## Style

- Keep it brief and use dashes sparingly in prose.
- Use the present tense: "Rank games…", not "Added the ability to rank games…".
- Fixes say what was wrong from the player's side: "Pages no longer jump when the sign-in button loads."
