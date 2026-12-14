// The pictures stay in the app (ADR-260009): the engine names a file, and this turns the name into the
// bundled file's URL and its credit. A name with no file is a missing picture, shown as such.

export interface PictureCredit {
  readonly author: string
  readonly license: string
  readonly licenseUrl: string
  readonly source: string
}

export interface Picture {
  readonly src: string
  readonly credit?: PictureCredit
}

export type PictureLookup = (fileName: string) => Picture | null

/** `modules` maps a bundled path (`…/content/pictures/leg-press-1.webp`) to its URL. */
export function createPictureLookup(
  modules: Readonly<Record<string, string>>,
  credits: Readonly<Record<string, PictureCredit>>,
): PictureLookup {
  const byName = new Map(Object.entries(modules).map(([path, url]) => [path.slice(path.lastIndexOf('/') + 1), url]))
  return (fileName) => {
    const src = byName.get(fileName)
    if (src === undefined) return null
    const credit = credits[fileName]
    return credit ? { src, credit } : { src }
  }
}
