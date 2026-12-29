// A hook for the coding agent, run before it edits a file or runs a command. Blocks any that would touch .env.
import { realpathSync } from 'node:fs'
import { text } from 'node:stream/consumers'
import { fileURLToPath } from 'node:url'

const BLOCK = 2

// Not process.env or .env.example. Any case, because Windows treats .ENV as the same file.
const ENV_FILE = /(?<![\w.-])\.env(?![\w-]|\.\w)/i

/** A command is blocked for naming .env at all, because there are too many ways to write a file to list them. */
export function touchesEnv({ file_path, notebook_path, command }) {
  return [file_path, notebook_path, command].some((value) => ENV_FILE.test(value ?? ''))
}

async function main() {
  const { tool_input } = JSON.parse(await text(process.stdin))
  if (!touchesEnv(tool_input)) return
  console.error('Blocked: .env holds secrets, so only the user edits it. Tell them what to change instead.')
  process.exitCode = BLOCK
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  // Any other exit code would let the edit through, so a fault in this script has to block too.
  await main().catch((error) => {
    console.error(`Blocked: scripts/protect-env.mjs failed. ${error.stack}`)
    process.exitCode = BLOCK
  })
}
