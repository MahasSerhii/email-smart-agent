import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const UTILS = join(__dirname, '..', 'utils')
const TESTS = join(__dirname, 'utils')

const hasTest = (name: string): boolean =>
  ['.test.ts', '.test.tsx'].some((suffix) => existsSync(join(TESTS, `${name}${suffix}`)))

describe('utils coverage', () => {
  it('has a test file in tests/utils for every util', () => {
    const missing = readdirSync(UTILS)
      .filter((file) => /\.tsx?$/.test(file))
      .map((file) => file.replace(/\.tsx?$/, ''))
      .filter((name) => !hasTest(name))
    expect(missing).toEqual([])
  })
})
