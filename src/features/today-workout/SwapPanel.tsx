import { useState } from 'react'
import type { TreeGroup, WorkoutExercise } from '../../engine-client'
import { exercisesOf, musclesOf, pickGroup, pickMuscle, startChoice, type SwapChoice } from './swap-choice'

/** The user's tree, or what went wrong fetching it. */
export type LoadTree = () => Promise<readonly TreeGroup[] | string>
/** Resolves to null once the engine has swapped the slot, or to what went wrong. */
export type SwapSlot = (slot: number, exercise: string) => Promise<string | null>

interface SwapPanelProps {
  readonly row: WorkoutExercise
  /** The exercises in today's workout, this one included: none can be chosen twice. */
  readonly taken: readonly string[]
  readonly loadTree: LoadTree
  readonly onSwap: SwapSlot
}

type Panel =
  | { readonly state: 'closed' | 'loading' }
  | { readonly state: 'open'; readonly tree: readonly TreeGroup[]; readonly choice: SwapChoice; readonly busy: boolean }
type Open = Extract<Panel, { readonly state: 'open' }>

/** Swap through group → muscle → exercise, parked exercises included (REQ-FR-260006). */
export function SwapPanel({ row, taken, loadTree, onSwap }: SwapPanelProps) {
  const [panel, setPanel] = useState<Panel>({ state: 'closed' })
  const [problem, setProblem] = useState<string | null>(null)

  async function open() {
    setProblem(null)
    setPanel({ state: 'loading' })
    const tree = await loadTree()
    if (typeof tree === 'string') {
      setProblem(tree)
      setPanel({ state: 'closed' })
    } else {
      setPanel({ state: 'open', tree, choice: startChoice(tree, row.group, row.muscle, taken), busy: false })
    }
  }

  if (panel.state !== 'open') {
    return (
      <div className="swap">
        {problem && <p className="log__problem" role="alert">{problem}</p>}
        <button type="button" className="log__more" disabled={panel.state === 'loading'} onClick={() => void open()}>
          {panel.state === 'loading' ? 'Opening…' : 'Swap'}
        </button>
      </div>
    )
  }

  const opened: Open = panel
  const { tree, choice, busy } = opened
  const choose = (next: SwapChoice) => setPanel({ ...opened, choice: next })
  const exercises = exercisesOf(tree, choice)

  async function confirm() {
    setProblem(null)
    setPanel({ ...opened, busy: true })
    const result = await onSwap(row.slot, choice.exercise)
    setProblem(result)
    setPanel(result === null ? { state: 'closed' } : { ...opened, busy: false })
  }

  return (
    <fieldset className="swap swap--open">
      <legend>Swap {row.exercise.name}</legend>
      <label>
        Group
        <select value={choice.group} onChange={(e) => choose(pickGroup(tree, e.target.value, taken))}>
          {tree.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </select>
      </label>
      <label>
        Muscle
        <select value={choice.muscle} onChange={(e) => choose(pickMuscle(tree, choice, e.target.value, taken))}>
          {musclesOf(tree, choice.group).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
      </label>
      <label>
        Exercise
        <select value={choice.exercise} onChange={(e) => choose({ ...choice, exercise: e.target.value })}>
          {choice.exercise === '' && <option value="">Nothing else here</option>}
          {exercises.map((e) => (
            <option key={e.id} value={e.id} disabled={taken.includes(e.id)}>
              {e.name}{e.parked ? ' (parked)' : ''}{taken.includes(e.id) ? ' (in this workout)' : ''}
            </option>
          ))}
        </select>
      </label>
      {problem && <p className="log__problem" role="alert">{problem}</p>}
      <div className="swap__actions">
        <button type="button" className="log__more" onClick={() => setPanel({ state: 'closed' })}>Cancel</button>
        <button type="button" className="action" disabled={busy || choice.exercise === ''} onClick={() => void confirm()}>
          {busy ? 'Swapping…' : 'Swap in'}
        </button>
      </div>
    </fieldset>
  )
}
