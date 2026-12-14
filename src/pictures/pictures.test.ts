import { bundledPictures } from '.'
import { createPictureLookup } from './pictures'

const credit = { author: 'A', license: 'CC BY 4.0', licenseUrl: 'https://l', source: 'https://s' }

describe('the picture lookup', () => {
  const lookup = createPictureLookup(
    { '../../content/pictures/leg-press-1.webp': '/assets/leg-press-1-abc.webp', '../../content/pictures/plank-1.webp': '/p.webp' },
    { 'plank-1.webp': credit },
  )

  it('turns a file name into its bundled URL', () => {
    expect(lookup('leg-press-1.webp')).toEqual({ src: '/assets/leg-press-1-abc.webp' })
  })

  it('carries the credit of a picture taken from elsewhere', () => {
    expect(lookup('plank-1.webp')).toEqual({ src: '/p.webp', credit })
  })

  it('has nothing for a name with no file', () => {
    expect(lookup('leg-press-3.webp')).toBeNull()
  })

  it('holds the pictures in content/pictures', () => {
    expect(bundledPictures('leg-press-1.webp')?.src).toMatch(/leg-press-1/)
  })
})
