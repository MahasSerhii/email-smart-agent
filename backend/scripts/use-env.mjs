import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const BASE_FILE = join(ROOT, '.env.example')
const FORCE_FLAG = '--force'
const OUT_FLAG = '--out'
const OFFLINE_PRESET = 'fake'
const VARIABLE = /^([A-Z][A-Z0-9_]*)=/

const fail = (message) => {
  process.stderr.write(`${message}\n`)
  process.exit(1)
}

const args = process.argv.slice(2)
const outIndex = args.indexOf(OUT_FLAG)
const outFile = outIndex >= 0 ? args[outIndex + 1] : join(ROOT, '.env')
const outValueIndex = outIndex >= 0 ? outIndex + 1 : -1
const preset = args.find((arg, index) => !arg.startsWith('--') && index !== outValueIndex)
const presetFile = preset ? join(ROOT, 'env', `${preset}.overrides.env`) : null

if (!preset || (preset !== OFFLINE_PRESET && !existsSync(presetFile))) {
  fail('Usage: node scripts/use-env.mjs <fake|ollama|openai> [--force]')
}
if (existsSync(outFile) && !args.includes(FORCE_FLAG) && outIndex < 0) {
  fail('.env already exists. Run again with --force to replace it (copy your API key first).')
}

const splitHeader = (text) => {
  const lines = text.split('\n')
  const end = lines.findIndex((line) => line.trim() === '')
  return { header: lines.slice(0, end), body: lines.slice(end + 1) }
}

const base = splitHeader(readFileSync(BASE_FILE, 'utf8'))
const overrides = new Map()
let header = base.header
if (preset !== OFFLINE_PRESET) {
  const parsed = splitHeader(readFileSync(presetFile, 'utf8'))
  header = parsed.header
  for (const line of parsed.body) {
    const match = VARIABLE.exec(line)
    if (match) overrides.set(match[1], line)
  }
}

const unknown = [...overrides.keys()].filter(
  (key) => !base.body.some((line) => line.startsWith(`${key}=`)),
)
if (unknown.length > 0) fail(`Unknown variables in the preset: ${unknown.join(', ')}`)

const body = base.body.map((line) => {
  const match = VARIABLE.exec(line)
  return match && overrides.has(match[1]) ? overrides.get(match[1]) : line
})
writeFileSync(outFile, `${[...header, '', ...body].join('\n')}`)
process.stdout.write(`${outFile} written from the ${preset} preset\n`)
