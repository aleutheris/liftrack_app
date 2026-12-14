import { render, screen } from '@testing-library/react'
import { SlotCard } from './SlotCard'
import { row } from './test-support/fake-engine'

const noSave = async () => null
const noSwap = { taken: [], loadTree: async () => [], onSwap: async () => null }

const credit = { author: 'Ann', license: 'CC BY 4.0', licenseUrl: 'https://license', source: 'https://source' }
const pictures = (name: string) =>
  name === 'squat-1.webp' ? { src: '/squat-1.webp' } : name === 'squat-2.webp' ? { src: '/squat-2.webp', credit } : null

describe('an exercise of today', () => {
  it('shows the name, sets × reps, the cue and both pictures, the first loaded at once', () => {
    render(<SlotCard row={row(1, 'squat')} pictures={pictures} eager {...noSwap} onSave={noSave} />)
    expect(screen.getByRole('heading', { name: 'Exercise squat' })).toBeInTheDocument()
    expect(screen.getByTestId('prescription')).toHaveTextContent('4 sets × 10 reps')
    expect(screen.getByTestId('cue')).toHaveTextContent('Cue for squat')
    const images = screen.getAllByRole('img')
    expect(images.map((i) => i.getAttribute('alt'))).toEqual(['Exercise squat, photo 1', 'Exercise squat, photo 2'])
    expect(images[0]).toHaveAttribute('loading', 'eager')
    expect(screen.getByTestId('picture-credit')).toHaveTextContent('Ann · CC BY 4.0')
  })

  it('loads the pictures of a later exercise lazily', () => {
    render(<SlotCard row={row(2, 'squat')} pictures={pictures} eager={false} {...noSwap} onSave={noSave} />)
    expect(screen.getAllByRole('img')[0]).toHaveAttribute('loading', 'lazy')
  })

  it('says "First time" for an exercise never saved', () => {
    render(<SlotCard row={row(1, 'squat')} pictures={pictures} eager {...noSwap} onSave={noSave} />)
    expect(screen.getByTestId('last-time')).toHaveTextContent('First time')
  })

  it.each([
    [[{ reps: 10, weight: 60 }], 'Last time: 10 × 60 kg'],
    [[{ reps: 6, weight: 60 }, { reps: 4, weight: 50.5 }], 'Last time: 6 × 60 kg + 4 × 50.5 kg'],
    [[{ reps: 12, weight: null }], 'Last time: 12 reps'],
  ])('shows last time\'s set', (entries, text) => {
    render(<SlotCard row={row(1, 'squat', { lastTime: { date: '2026-12-11', entries } })} pictures={pictures} eager {...noSwap} onSave={noSave} />)
    expect(screen.getByTestId('last-time')).toHaveTextContent(text)
  })

  it('shows the light badge and leaves out an empty cue', () => {
    const light = row(1, 'squat', { light: true })
    render(<SlotCard row={{ ...light, exercise: { ...light.exercise, cue: '' } }} pictures={pictures} eager {...noSwap} onSave={noSave} />)
    expect(screen.getByTestId('load')).toHaveTextContent('Light weight only')
    expect(screen.queryByTestId('cue')).not.toBeInTheDocument()
  })

  it('shows a missing picture as missing, for an unknown file or no file named', () => {
    const one = row(1, 'bench', { exercise: { id: 'bench', name: 'Bench', cue: 'c', pictures: ['bench-1.webp'] } })
    render(<SlotCard row={one} pictures={pictures} eager {...noSwap} onSave={noSave} />)
    expect(screen.getAllByTestId('missing-picture').map((p) => p.textContent)).toEqual(['Photo 1 missing', 'Photo 2 missing'])
  })

  it('offers Swap on an exercise not yet saved, and none on a saved one', () => {
    const { unmount } = render(<SlotCard row={row(1, 'squat')} pictures={pictures} eager {...noSwap} onSave={noSave} />)
    expect(screen.getByRole('button', { name: 'Swap' })).toBeInTheDocument()
    unmount()
    const saved = row(1, 'squat', { saved: { date: '2026-12-14', entries: [{ reps: 10, weight: 60 }] } })
    render(<SlotCard row={saved} pictures={pictures} eager {...noSwap} onSave={noSave} />)
    expect(screen.queryByRole('button', { name: 'Swap' })).not.toBeInTheDocument()
  })
})

