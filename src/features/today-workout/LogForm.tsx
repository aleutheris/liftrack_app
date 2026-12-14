import { useId, useState } from 'react'
import type { SetEntry, WorkoutExercise } from '../../engine-client'
import { describeLogged } from './describe-logged'
import { dropDraft, entriesOf, initialDrafts, MAX_ENTRIES, stepReps, stepWeight, type Draft } from './log-draft'

/** Resolves to null once the engine has stored the entries, or to what went wrong. */
export type SaveSlot = (slot: number, entries: SetEntry[]) => Promise<string | null>

/**
 * The last set of one exercise: reps and weight, an optional drop-set entry, and Save (REQ-FR-260004).
 * It shows "saved" only from the engine's answer, and keeps what was typed when a save fails
 * (REQ-FR-260005). While one save is on its way, Save waits, so two saves of one slot never cross.
 */
export function LogForm({ row, onSave }: { readonly row: WorkoutExercise; readonly onSave: SaveSlot }) {
  const [drafts, setDrafts] = useState<readonly Draft[]>(() => initialDrafts(row))
  const [saving, setSaving] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const entries = entriesOf(drafts)

  const change = (index: number, draft: Draft) => setDrafts(drafts.map((d, i) => (i === index ? draft : d)))

  // Save is disabled while the entries cannot be saved, so `entries` is set when it is pressed.
  async function save(ready: SetEntry[]) {
    setSaving(true)
    setProblem(null)
    setProblem(await onSave(row.slot, ready))
    setSaving(false)
  }

  return (
    <div className="log">
      {drafts.map((draft, index) => (
        <EntryFields key={index} draft={draft} drop={index > 0} step={row.weightStep} onChange={(d) => change(index, d)} />
      ))}
      {drafts.length < MAX_ENTRIES ? (
        <button type="button" className="log__more" onClick={() => setDrafts([...drafts, dropDraft(row, drafts[0]!)])}>
          Add a drop set
        </button>
      ) : (
        <button type="button" className="log__more" onClick={() => setDrafts(drafts.slice(0, 1))}>Remove the drop set</button>
      )}
      <p className="log__status" role="status" data-testid="save-status">
        {saving ? 'Saving…' : row.saved ? `Saved: ${describeLogged(row.saved.entries)}` : ''}
      </p>
      {problem && <p className="log__problem" role="alert">{problem}</p>}
      {!entries && <p className="log__problem">Reps must be 1 or more, and a weight above 0 or empty.</p>}
      <button type="button" className="action log__save" disabled={saving || !entries} onClick={() => entries && void save(entries)}>
        {row.saved ? 'Save again' : 'Save'}
      </button>
    </div>
  )
}

interface EntryFieldsProps {
  readonly draft: Draft
  readonly drop: boolean
  readonly step: number
  readonly onChange: (draft: Draft) => void
}

function EntryFields({ draft, drop, step, onChange }: EntryFieldsProps) {
  const of = drop ? ' (drop set)' : ''
  return (
    <div className="log__entry">
      <Stepper label={`Reps${of}`} value={draft.reps} inputMode="numeric"
        onType={(reps) => onChange({ ...draft, reps })}
        less={{ name: `Fewer reps${of}`, act: () => onChange({ ...draft, reps: stepReps(draft.reps, -1) }) }}
        more={{ name: `More reps${of}`, act: () => onChange({ ...draft, reps: stepReps(draft.reps, 1) }) }} />
      <Stepper label={`Weight in kg${of}`} value={draft.weight} inputMode="decimal" placeholder="none"
        onType={(weight) => onChange({ ...draft, weight })}
        less={{ name: `Less weight${of}`, act: () => onChange({ ...draft, weight: stepWeight(draft.weight, -1, step) }) }}
        more={{ name: `More weight${of}`, act: () => onChange({ ...draft, weight: stepWeight(draft.weight, 1, step) }) }} />
    </div>
  )
}

interface StepperProps {
  readonly label: string
  readonly value: string
  readonly inputMode: 'numeric' | 'decimal'
  readonly placeholder?: string
  readonly onType: (text: string) => void
  readonly less: { readonly name: string; readonly act: () => void }
  readonly more: { readonly name: string; readonly act: () => void }
}

function Stepper({ label, value, inputMode, placeholder, onType, less, more }: StepperProps) {
  // The label names the field alone: wrapping the buttons too would name the first button instead.
  const id = useId()
  return (
    <div className="stepper">
      <label className="stepper__label" htmlFor={id}>{label}</label>
      <div className="stepper__controls">
        <button type="button" aria-label={less.name} onClick={less.act}>−</button>
        <input id={id} value={value} inputMode={inputMode} placeholder={placeholder} onChange={(e) => onType(e.target.value)} />
        <button type="button" aria-label={more.name} onClick={more.act}>+</button>
      </div>
    </div>
  )
}
