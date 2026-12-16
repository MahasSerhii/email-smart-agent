import { spawn } from 'node:child_process'
import { rmSync } from 'node:fs'

const BASE_DELAY_MS = 1000
const MAX_DELAY_MS = 10000
const HEALTHY_RUN_MS = 30000
const CLEAN_AFTER_CRASHES = 2
const GIVE_UP_AFTER_CRASHES = 8

const args = process.argv.slice(2)
const separator = args.indexOf('--')
const options = args.slice(0, separator)
const [command, ...commandArgs] = args.slice(separator + 1)
const cleanDir = options.find((option) => option.startsWith('--clean='))?.slice('--clean='.length)

if (separator < 0 || !command) {
  console.error('Usage: node supervise.mjs [--clean=<dir>] -- <command> [args...]')
  process.exit(2)
}

let child = null
let stopping = false
let crashes = 0

const stop = (signal) => {
  stopping = true
  child?.kill(signal)
}
process.on('SIGINT', () => stop('SIGINT'))
process.on('SIGTERM', () => stop('SIGTERM'))

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const run = () =>
  new Promise((resolve) => {
    const startedAt = Date.now()
    child = spawn(command, commandArgs, { stdio: 'inherit', shell: process.platform === 'win32' })
    child.on('error', (error) => {
      console.error(`[supervise] cannot start ${command}: ${error.message}`)
      resolve({ code: 1, ranMs: 0 })
    })
    child.on('exit', (code, signal) =>
      resolve({ code: code ?? (signal ? 1 : 0), signal, ranMs: Date.now() - startedAt }),
    )
  })

for (;;) {
  const { code, signal, ranMs } = await run()
  if (stopping || (code === 0 && !signal)) process.exit(code)
  crashes = ranMs >= HEALTHY_RUN_MS ? 1 : crashes + 1
  if (crashes >= GIVE_UP_AFTER_CRASHES) {
    console.error(`[supervise] ${command} crashed ${crashes} times in a row, giving up.`)
    process.exit(code || 1)
  }
  if (cleanDir && crashes >= CLEAN_AFTER_CRASHES) {
    console.error(`[supervise] clearing ${cleanDir} (a broken cache is a common cause)`)
    rmSync(cleanDir, { recursive: true, force: true })
  }
  const delay = Math.min(BASE_DELAY_MS * 2 ** (crashes - 1), MAX_DELAY_MS)
  console.error(
    `[supervise] ${command} stopped (${signal ?? `exit ${code}`}), restarting in ${delay / 1000}s...`,
  )
  await wait(delay)
}
