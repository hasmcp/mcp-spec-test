import test from 'node:test'
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { dirname, join } from 'node:path'

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const fixture = join(root, 'tests', 'fixtures', 'discover-stdio-server.mjs')
const probeURL = pathToFileURL(join(root, 'lib', 'probe.mjs')).href
const transportURL = pathToFileURL(join(root, 'lib', 'transport.mjs')).href

function runProbe() {
  return new Promise((resolve, reject) => {
    const script = `
      const { probe } = await import(${JSON.stringify(probeURL)})
      const result = await probe()
      console.log(JSON.stringify(result))
      const { shutdown } = await import(${JSON.stringify(transportURL)})
      shutdown()
    `

    execFile(
      process.execPath,
      ['--input-type=module', '-e', script],
      {
        env: {
          ...process.env,
          MCP_COMMAND: `"${process.execPath}" "${fixture}"`,
          MCP_SPEC_VERSION: '2026-07-28',
          MCP_URL: '',
        },
      },
      (error, stdout, stderr) => {
        if (error) {
          return reject(new Error(`probe subprocess failed: ${error.message}\n${stderr}`))
        }

        try {
          resolve(JSON.parse(stdout.trim()))
        } catch {
          reject(new Error(`probe subprocess did not print JSON: ${stdout}\n${stderr}`))
        }
      },
    )
  })
}

test('probe() sends required _meta in server/discover over STDIO', async () => {
  const result = await runProbe()

  assert.equal(result.ok, true, `expected STDIO discovery to succeed, got: ${result.reason}`)
  assert.deepEqual(result.supportedVersions, ['2026-07-28'])
  assert.equal(result.viaHandshake, false)
  assert.equal(result.discover?.serverInfo?.name, 'stdio-meta-fixture')
})
