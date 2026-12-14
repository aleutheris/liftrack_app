// Where the phone keeps the sign-in token: localStorage, so the lifter stays signed in across reloads
// (ADR-260009). The other Pages sites of the owner's account can read it; the owner accepted that.
// A browser that refuses storage (some private modes) still signs in, for as long as the tab lives.

export const TOKEN_KEY = 'liftrack.token'

export interface TokenStore {
  read(): string | null
  write(token: string): void
  clear(): void
}

export function browserTokenStore(storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>): TokenStore {
  return {
    read: () => attempt(() => storage.getItem(TOKEN_KEY), null),
    write: (token) => attempt(() => storage.setItem(TOKEN_KEY, token), undefined),
    clear: () => attempt(() => storage.removeItem(TOKEN_KEY), undefined),
  }
}

function attempt<T>(action: () => T, fallback: T): T {
  try {
    return action()
  } catch {
    return fallback
  }
}
