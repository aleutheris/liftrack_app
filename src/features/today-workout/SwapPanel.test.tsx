import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import { SwapPanel, type LoadTree, type SwapSlot } from './SwapPanel'
import { row, TREE } from './test-support/fake-engine'

function show(loadTree: LoadTree = async () => TREE, onSwap: SwapSlot = vi.fn(async () => null), taken = ['upper-1', 'curl']) {
  render(<SwapPanel row={row(1, 'upper-1')} taken={taken} loadTree={loadTree} onSwap={onSwap} />)
  return { onSwap, user: userEvent.setup() }
}

const options = (label: string) =>
  within(screen.getByLabelText(label)).getAllByRole('option').map((o) => [o.textContent, (o as HTMLOptionElement).disabled])

describe('swapping an exercise', () => {
  it("opens on the slot's group and muscle, marks parked exercises and blocks those in the workout", async () => {
    const { user } = show()
    await user.click(screen.getByRole('button', { name: 'Swap' }))
    expect(screen.getByRole('group', { name: 'Swap Exercise upper-1' })).toBeInTheDocument()
    expect(screen.getByLabelText('Group')).toHaveValue('legs')
    expect(screen.getByLabelText('Muscle')).toHaveValue('quads')
    expect(screen.getByLabelText('Exercise')).toHaveValue('lunge')
    expect(options('Exercise')).toEqual([
      ['Exercise upper-1 (in this workout)', true], ['Goblet squat (parked)', false], ['Lunge', false]])
  })

  it('swaps to an exercise of another group and closes', async () => {
    const { onSwap, user } = show()
    await user.click(screen.getByRole('button', { name: 'Swap' }))
    await user.selectOptions(screen.getByLabelText('Group'), 'core')
    expect(screen.getByLabelText('Muscle')).toHaveValue('front')
    await user.click(screen.getByRole('button', { name: 'Swap in' }))
    expect(onSwap).toHaveBeenCalledWith(1, 'plank')
    expect(screen.getByRole('button', { name: 'Swap' })).toBeInTheDocument()
  })

  it('swaps to a parked exercise picked by hand', async () => {
    const { onSwap, user } = show()
    await user.click(screen.getByRole('button', { name: 'Swap' }))
    await user.selectOptions(screen.getByLabelText('Exercise'), 'goblet')
    await user.click(screen.getByRole('button', { name: 'Swap in' }))
    expect(onSwap).toHaveBeenCalledWith(1, 'goblet')
  })

  it('offers nothing to swap in when every exercise of the muscle is in the workout', async () => {
    const { user } = show()
    await user.click(screen.getByRole('button', { name: 'Swap' }))
    await user.selectOptions(screen.getByLabelText('Muscle'), 'hams')
    expect(screen.getByLabelText('Exercise')).toHaveValue('')
    expect(options('Exercise')).toEqual([['Nothing else here', false], ['Leg curl (in this workout)', true]])
    expect(screen.getByRole('button', { name: 'Swap in' })).toBeDisabled()
  })

  it('cancels without swapping', async () => {
    const { onSwap, user } = show()
    await user.click(screen.getByRole('button', { name: 'Swap' }))
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onSwap).not.toHaveBeenCalled()
    expect(screen.queryByLabelText('Group')).not.toBeInTheDocument()
  })

  it('says why the tree could not load, and stays closed', async () => {
    const { user } = show(async () => "Couldn't reach the engine. (UNREACHABLE)")
    await user.click(screen.getByRole('button', { name: 'Swap' }))
    expect(screen.getByRole('alert')).toHaveTextContent('(UNREACHABLE)')
    expect(screen.queryByLabelText('Group')).not.toBeInTheDocument()
  })

  it('shows the wait for the tree and for the swap', async () => {
    let tree: (t: typeof TREE) => void = () => undefined
    let swapped: (p: string | null) => void = () => undefined
    const { user } = show(() => new Promise((r) => { tree = r }), () => new Promise((r) => { swapped = r }))
    await user.click(screen.getByRole('button', { name: 'Swap' }))
    expect(screen.getByRole('button', { name: 'Opening…' })).toBeDisabled()
    tree(TREE)
    await user.click(await screen.findByRole('button', { name: 'Swap in' }))
    expect(screen.getByRole('button', { name: 'Swapping…' })).toBeDisabled()
    swapped(null)
    expect(await screen.findByRole('button', { name: 'Swap' })).toBeEnabled()
  })

  it('keeps the choice open and says why a swap failed', async () => {
    const { user } = show(async () => TREE, async () => 'The engine refused: taken (DUPLICATE_EXERCISE)')
    await user.click(screen.getByRole('button', { name: 'Swap' }))
    await user.click(screen.getByRole('button', { name: 'Swap in' }))
    expect(screen.getByRole('alert')).toHaveTextContent('(DUPLICATE_EXERCISE)')
    expect(screen.getByRole('button', { name: 'Swap in' })).toBeEnabled()
    await user.selectOptions(screen.getByLabelText('Exercise'), 'goblet')
    expect(screen.getByLabelText('Exercise')).toHaveValue('goblet')
  })
})
