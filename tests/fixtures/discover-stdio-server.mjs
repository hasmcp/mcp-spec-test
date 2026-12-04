import readline from 'node:readline'

const rl = readline.createInterface({
  input: process.stdin,
  crlfDelay: Infinity,
})

rl.on('line', (line) => {
  let request

  try {
    request = JSON.parse(line)
  } catch {
    return
  }

  if (!request.id) return

  const meta = request.params?._meta ?? {}
  const protocolVersion = meta['io.modelcontextprotocol/protocolVersion']
  const clientCapabilities = meta['io.modelcontextprotocol/clientCapabilities']

  const response = {
    jsonrpc: '2.0',
    id: request.id,
  }

  if (
    request.method !== 'server/discover'
    || !protocolVersion
    || !clientCapabilities
  ) {
    response.error = {
      code: -32601,
      message: 'Method not found: server/discover (required _meta missing)',
    }
  } else {
    response.result = {
      resultType: 'DiscoverResult',
      supportedVersions: ['2026-07-28'],
      ttlMs: 60000,
      cacheScope: 'public',
      capabilities: { tools: {} },
      serverInfo: { name: 'stdio-meta-fixture', version: '1.0.0' },
    }
  }

  process.stdout.write(JSON.stringify(response) + '\n')
})
