import type { WorkoutExercise } from '../../engine-client'
import type { Picture, PictureLookup } from '../../pictures'
import { describeLogged } from './describe-logged'
import { describePrescription } from './describe-prescription'
import { LogForm, type SaveSlot } from './LogForm'
import { SwapPanel, type LoadTree, type SwapSlot } from './SwapPanel'

interface SlotCardProps {
  readonly row: WorkoutExercise
  readonly pictures: PictureLookup
  /** Load the pictures at once and ahead of the others: for the first exercise. */
  readonly eager: boolean
  readonly onSave: SaveSlot
  /** The exercises in today's workout: Swap offers none of them. */
  readonly taken: readonly string[]
  readonly loadTree: LoadTree
  readonly onSwap: SwapSlot
}

/** One of today's six: what to do, how it looks, and last time's set (REQ-FR-260003). */
export function SlotCard({ row, pictures, eager, onSave, taken, loadTree, onSwap }: SlotCardProps) {
  const { exercise } = row
  const text = describePrescription({
    sets: row.sets,
    reps: { min: row.reps, max: row.repsMax ?? row.reps },
    per: row.per ?? undefined,
  })
  return (
    <article className="exercise" aria-labelledby={`slot-${row.slot}`}>
      <h2 className="exercise__name" id={`slot-${row.slot}`}>{exercise.name}</h2>
      {row.light && <p className="exercise__load" data-testid="load">Light weight only</p>}
      <p className="prescription" data-testid="prescription">
        <span className="prescription__number" data-testid="sets">{text.sets}</span>
        {` ${text.setsUnit} × `}
        <span className="prescription__number" data-testid="reps">{text.reps}</span>
        {` ${text.repsUnit}`}
      </p>
      <p className="exercise__last" data-testid="last-time">
        {row.lastTime ? `Last time: ${describeLogged(row.lastTime.entries)}` : 'First time'}
      </p>
      {exercise.cue && <p className="exercise__cue" data-testid="cue">{exercise.cue}</p>}
      <div className="exercise__pictures">
        {[0, 1].map((index) => {
          const name = exercise.pictures[index]
          const picture = name === undefined ? null : pictures(name)
          return picture === null
            ? <p className="exercise__missing" key={index} data-testid="missing-picture">Photo {index + 1} missing</p>
            : <Photo key={index} picture={picture} alt={`${exercise.name}, photo ${index + 1}`} eager={eager} />
        })}
      </div>
      {/* A saved exercise keeps its place: a swap must never discard logged work. */}
      {!row.saved && <SwapPanel row={row} taken={taken} loadTree={loadTree} onSwap={onSwap} />}
      {/* Keyed by the exercise: a swap starts its logging afresh, anything else keeps what was typed. */}
      <LogForm key={exercise.id} row={row} onSave={onSave} />
    </article>
  )
}

function Photo({ picture, alt, eager }: { readonly picture: Picture; readonly alt: string; readonly eager: boolean }) {
  return (
    <figure className="exercise__picture">
      <img src={picture.src} alt={alt} width={400} height={400} loading={eager ? 'eager' : 'lazy'}
        fetchPriority={eager ? 'high' : undefined} decoding="async" />
      {picture.credit && (
        // Attribution licenses ask for the author, the license and the source next to the work.
        <figcaption className="exercise__credit" data-testid="picture-credit">
          <a href={picture.credit.source} target="_blank" rel="noreferrer">{picture.credit.author}</a>
          {' · '}
          <a href={picture.credit.licenseUrl} target="_blank" rel="noreferrer">{picture.credit.license}</a>
        </figcaption>
      )}
    </figure>
  )
}
