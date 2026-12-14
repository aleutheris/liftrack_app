import { useState } from 'react'
import type { EngineClient } from '../../engine-client'
import type { PictureLookup } from '../../pictures'
import { SetsGuidePanel } from './SetsGuidePanel'
import { SlotCard } from './SlotCard'
import { useToday } from './use-today'
import './workout.css'

interface TodayPageProps {
  readonly client: EngineClient
  /** Null while sign-in is asked again: the page keeps what it shows and asks nothing. */
  readonly token: string | null
  /** The phone's local date, YYYY-MM-DD. */
  readonly date: string
  readonly pictures: PictureLookup
  readonly onSignInLost: () => void
}

/** Today's workout: the filter, Generate, the six exercises and the sets guide (REQ-FR-260003). */
export function TodayPage({ client, token, date, pictures, onSignInLost }: TodayPageProps) {
  const { state, generating, generateProblem, generate, save, loadTree, swap, retry } = useToday(client, token, date, onSignInLost)
  const [chosen, setChosen] = useState<string | null>(null)

  if (state.status === 'loading') return <p role="status">Loading today's workout…</p>
  if (state.status === 'failed') {
    return (
      <div className="today-problem">
        <p role="alert">{state.message}</p>
        <button type="button" className="action" onClick={retry}>Try again</button>
      </div>
    )
  }
  const { today } = state
  const workout = today.workout
  const filter = chosen ?? workout?.filter ?? today.suggestedFilter
  const taken = workout?.exercises.map((r) => r.exercise.id) ?? []
  return (
    <>
      <h1 className="workout-name">Today</h1>
      {workout?.locked ? (
        <p className="today-filter" data-testid="locked-filter">
          {today.filters.find((f) => f.id === workout.filter)?.name ?? workout.filter}
        </p>
      ) : (
        <div className="today-filter">
          <label>
            Workout
            <select value={filter} onChange={(e) => setChosen(e.target.value)}>
              {today.filters.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
          </label>
          <button type="button" className="action" disabled={generating} onClick={() => generate(filter)}>
            {generating ? 'Generating…' : workout ? 'Generate again' : 'Generate'}
          </button>
        </div>
      )}
      {generateProblem && <p role="alert">{generateProblem}</p>}
      {workout && (
        <ol className="exercises" aria-label="Exercises">
          {workout.exercises.map((row) => (
            <li key={row.slot}>
              <SlotCard row={row} pictures={pictures} eager={row.slot === 1} onSave={save}
                taken={taken} loadTree={loadTree} onSwap={swap} />
            </li>
          ))}
        </ol>
      )}
      {today.guide && <SetsGuidePanel guide={today.guide} />}
    </>
  )
}
