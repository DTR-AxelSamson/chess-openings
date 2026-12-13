import { useStore } from '../store'
import { branchPoint, listVariations, variationLabel } from '../tree'
import type { Repertoire } from '../types'

interface Props {
  rep: Repertoire
  currentStartId: string | null
  onSelect: (startId: string) => void
  onClose: () => void
}

/** Panneau qui monte du bas de l'écran : liste des variantes, indentées selon leur imbrication. */
export function VariationSheet({ rep, currentStartId, onSelect, onClose }: Props) {
  const renameVariation = useStore((s) => s.renameVariation)
  const variations = listVariations(rep)

  const rename = (startId: string) => {
    const name = prompt('Nom de la variante (vide = nom automatique)', rep.nodes[startId].name ?? '')
    if (name !== null) renameVariation(rep.id, startId, name)
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end bg-black/50" onClick={onClose}>
      <div
        className="mx-auto flex max-h-[80vh] w-full max-w-xl flex-col rounded-t-2xl bg-panel pb-[env(safe-area-inset-bottom)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center border-b border-panel-hi px-4 py-3">
          <h2 className="flex-1 font-semibold">Variantes ({variations.length})</h2>
          <button onClick={onClose} className="rounded px-2 py-1 text-xl text-muted" aria-label="Fermer">
            ✕
          </button>
        </div>

        <ul className="overflow-y-auto py-1">
          {variations.map((v) => {
            const isCurrent = v.startId === currentStartId
            const named = !!rep.nodes[v.startId].name
            return (
              <li
                key={v.startId}
                // Scrolle jusqu'à la variante courante à l'ouverture.
                ref={isCurrent ? (el) => el?.scrollIntoView({ block: 'center' }) : undefined}
                className={`flex items-center ${isCurrent ? 'bg-accent/20' : ''}`}
                style={{ paddingLeft: 8 + Math.min(v.depth, 6) * 14 }}
              >
                <button onClick={() => onSelect(v.startId)} className="min-w-0 flex-1 py-2 pl-2 pr-1 text-left">
                  <span className={`block truncate ${named ? 'font-semibold' : 'font-mono text-sm'}`}>
                    {v.depth > 0 && <span className="mr-1 text-muted">└</span>}
                    {variationLabel(rep, v.startId)}
                  </span>
                  <span className="block truncate text-xs text-muted">
                    {v.depth > 0 ? `${branchPoint(rep, v.startId)} · ` : ''}
                    {v.length} coup{v.length > 1 ? 's' : ''}
                  </span>
                </button>
                <button
                  onClick={() => rename(v.startId)}
                  className="shrink-0 px-4 py-3 text-muted hover:text-fg"
                  aria-label="Renommer la variante"
                >
                  ✎
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
