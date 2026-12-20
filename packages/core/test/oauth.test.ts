import { describe, expect, it } from 'vitest'
import { androidOAuthRedirectUri } from '../src/oauth.js'

describe('Android OAuth redirect', () => {
  it('uses the reverse client ID custom scheme', () => {
    expect(androidOAuthRedirectUri('123-abc.apps.googleusercontent.com'))
      .toBe('com.googleusercontent.apps.123-abc:/oauth2redirect')
  })
})
