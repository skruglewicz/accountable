// Runs before `npm run dev` and `npm test`. Installs anything missing, and says plainly what's wrong if it can't.
// Uses only Node.js itself, because on a new copy of the project nothing else is installed yet.
import { execSync, spawnSync } from 'node:child_process'
import { existsSync, readFileSync, realpathSync } from 'node:fs'
import { connect, createServer } from 'node:net'
import { fileURLToPath } from 'node:url'

const OLDEST_NODE = 24
const root = new URL('../', import.meta.url)

export function nodeProblem(version) {
  if (Number(version.slice(1).split('.')[0]) >= OLDEST_NODE) return null
  return `Accountable needs Node.js ${OLDEST_NODE} or later, and this computer has ${version.slice(1)}. Get it from https://nodejs.org`
}

export function uvProblem(command = 'uv') {
  if (spawnSync(command, ['--version']).status === 0) return null
  return 'uv is missing. Install it from https://docs.astral.sh/uv, open a new terminal and try again.'
}

export async function portProblem(port) {
  // Both checks are needed: on Windows, a port that another program holds on every address can still be listened on here.
  const free = !(await answers(port)) && (await canListen(port))
  return free
    ? null
    : `Port ${port} is already in use. Accountable may already be running; if not, close the program using it.`
}

function answers(port) {
  return new Promise((resolve) => {
    const socket = connect({ port, host: '127.0.0.1' })
    const finish = (result) => {
      socket.destroy()
      resolve(result)
    }
    socket.once('connect', () => finish(true))
    socket.once('error', () => finish(false))
    socket.setTimeout(1000, () => finish(false))
  })
}

function canListen(port) {
  return new Promise((resolve) => {
    const server = createServer()
    server.once('error', () => resolve(false))
    server.listen(port, '127.0.0.1', () => server.close(() => resolve(true)))
  })
}

/** Compares what package-lock.json asks for with npm's own record of what it installed. */
export function missingPackages(wanted, installed) {
  if (!installed) return true
  return Object.entries(wanted.packages).some(
    ([path, { version, optional }]) =>
      path.includes('node_modules/') && !optional && installed.packages[path]?.version !== version,
  )
}

function readLock(path) {
  const file = new URL(path, root)
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null
}

function run(command) {
  execSync(command, { cwd: root, stdio: 'inherit' })
}

function stopIf(problems) {
  const found = problems.filter(Boolean)
  if (found.length === 0) return
  console.error(`\n${found.join('\n')}\n`)
  process.exit(1)
}

async function main() {
  stopIf([nodeProblem(process.version), uvProblem()])
  if (process.argv.includes('--ports')) {
    const { ACCOUNTABLE_API_PORT: api = 8000, ACCOUNTABLE_WEB_PORT: web = 5173 } = process.env
    stopIf(await Promise.all([api, web].map((port) => portProblem(Number(port)))))
  }
  try {
    if (missingPackages(readLock('package-lock.json'), readLock('node_modules/.package-lock.json'))) {
      console.log('Installing what Accountable needs. This takes a minute or two, and only the first time.')
      run('npm ci --no-audit --no-fund')
    }
    run('uv sync --frozen --quiet')
  } catch {
    stopIf(['Something could not be installed. Check the internet connection and the messages above, then try again.'])
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) await main()
