// Runs before `npm run dev`. On Windows, npm links the workspaces (node_modules/@rankrecs/*) with
// junctions that store absolute paths, so moving or renaming the repo folder leaves them pointing
// at the old location: imports of @rankrecs/shared fail and the page loads blank. If that happened,
// relink with `npm install` and clear Vite's cache now, before any server is watching files.

import { execSync } from 'node:child_process'
import { realpathSync, rmSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const workspaces = ['shared', 'server', 'client']

function linkedCorrectly(name) {
  try {
    return realpathSync(join(root, 'node_modules', '@rankrecs', name)) === realpathSync(join(root, name))
  } catch {
    return false
  }
}

const broken = workspaces.filter((name) => !linkedCorrectly(name))
if (broken.length > 0) {
  console.log(`Workspace links are stale (${broken.join(', ')}), probably after moving the folder. Relinking...`)
  for (const name of workspaces) rmSync(join(root, 'node_modules', '@rankrecs', name), { recursive: true, force: true })
  rmSync(join(root, 'client', 'node_modules', '.vite'), { recursive: true, force: true })
  execSync('npm install', { cwd: root, stdio: 'inherit' })
  const still = workspaces.filter((name) => !linkedCorrectly(name))
  if (still.length > 0) {
    console.error(`Still broken: ${still.join(', ')}. Delete node_modules and run npm install.`)
    process.exit(1)
  }
  console.log('Relinked. If the page was blank, hard refresh it (Ctrl+Shift+R).')
}
