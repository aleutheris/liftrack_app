import { describeFailure, isSignInLost } from './engine-failure'
import { refusal } from './test-support/fake-engine'

describe('a failed call', () => {
  it('lets a programming error through rather than calling it an engine refusal', () => {
    expect(() => describeFailure(new TypeError('bug'), '2026-12-14')).toThrow('bug')
  })

  it('is a lost sign-in only for UNAUTHENTICATED from the engine', () => {
    expect(isSignInLost(refusal('UNAUTHENTICATED'))).toBe(true)
    expect(isSignInLost(refusal('BAD_DATE'))).toBe(false)
    expect(isSignInLost(new Error('UNAUTHENTICATED'))).toBe(false)
  })
})
