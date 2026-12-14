import { render, screen, within } from '@testing-library/react'
import { SetsGuidePanel } from './SetsGuidePanel'
import type { Guide } from '../../engine-client'

const guide: Guide = {
  title: 'How to do the sets',
  sections: [
    { heading: 'The sets', table: { columns: ['Set', 'Weight'], rows: [['1', '60%'], ['4', '100%']] }, items: null },
    { heading: 'Good to know', table: null, items: ['Round to the nearest weight.'] },
  ],
}

describe('the sets guide', () => {
  it('is closed until tapped, and shows every section when opened', () => {
    const { container } = render(<SetsGuidePanel guide={guide} />)
    const panel = container.querySelector('details')!
    expect(panel).not.toHaveAttribute('open')
    expect(within(panel).getByText('How to do the sets').tagName).toBe('SUMMARY')

    panel.open = true
    expect(within(panel).getByRole('table')).toBeInTheDocument()
    expect(within(panel).getByRole('columnheader', { name: 'Weight' })).toBeInTheDocument()
    expect(within(panel).getByRole('rowheader', { name: '4' })).toBeInTheDocument()
    expect(within(panel).getByRole('cell', { name: '100%' })).toBeInTheDocument()
    expect(within(panel).getByText('Round to the nearest weight.')).toBeInTheDocument()
  })

  it('shows a section with neither a table nor a list as its heading alone', () => {
    render(<SetsGuidePanel guide={{ title: 'Guide', sections: [{ heading: 'Rest', table: null, items: null }] }} />)
    expect(screen.getByRole('heading', { name: 'Rest' })).toBeInTheDocument()
    expect(screen.queryByRole('table')).toBeNull()
    expect(screen.queryByRole('list')).toBeNull()
  })
})
