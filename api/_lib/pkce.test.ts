// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { createCodeChallenge, createCodeVerifier } from './pkce'

describe('pkce', () => {
  it('creates a 43-char base64url verifier', () => {
    const v = createCodeVerifier()
    expect(v).toHaveLength(43)
    expect(v).toMatch(/^[A-Za-z0-9_-]+$/)
  })

  it('matches the RFC 7636 S256 example', () => {
    expect(createCodeChallenge('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk')).toBe(
      'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM',
    )
  })
})
