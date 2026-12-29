// A hook for the coding agent, run when it finishes a turn. Sends it back to fix anything `npm run check:quick` finds.
import { spawnSync } from 'node:child_process'
import { realpathSync } from 'node:fs'
import { text } from 'node:stream/consumers'
import { fileURLToPath } from 'node:url'

const BLOCK = 2
const root = fileURLToPath(new URL('../', import.meta.url))

/** Keeps only the lines from the checks that failed, because the agent is shown only the start of a long message. */
export function failedChecks(output) {
  const lines = output.split(/\r?\n/)
  const failed = lines.map((line) => line.match(/^(\[[^\]]+\]) .* exited with code [1-9]/)?.[1]).filter(Boolean)
  if (failed.length === 0) return output
  return lines.filter((line) => failed.some((name) => line.startsWith(name))).join('\n')
}

/** Returns what to send back to the agent, or null to let it stop. */
export function problemsFound({ stop_hook_active }, runChecks) {
  // The agent has already been sent back once. Doing it again could go on forever.
  if (stop_hook_active) return null
  const { status, stdout, stderr, error } = runChecks()
  if (status === 0) return null
  return `npm run check:quick failed. Fix the cause, without weakening a check.\n\n${error ?? failedChecks(stdout + stderr)}`
}

function runCheckQuick() {
  return spawnSync('npm run check:quick', { cwd: root, shell: true, encoding: 'utf8' })
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const problems = problemsFound(JSON.parse(await text(process.stdin)), runCheckQuick)
  if (problems) {
    console.error(problems)
    process.exitCode = BLOCK
  }
}
