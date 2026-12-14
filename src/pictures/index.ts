import credits from '../../content/picture-credits.json'
import { createPictureLookup, type PictureCredit } from './pictures'

export type { Picture, PictureCredit, PictureLookup } from './pictures'

/**
 * The bundled pictures. `no-inline` keeps every picture a file of its own, so a picture loads only
 * when it is shown (EPIC-260007).
 */
export const bundledPictures = createPictureLookup(
  import.meta.glob<string>('../../content/pictures/*', { eager: true, query: '?url&no-inline', import: 'default' }),
  credits as Record<string, PictureCredit>,
)
