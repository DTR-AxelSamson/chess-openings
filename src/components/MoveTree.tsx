import type { ReactNode } from 'react'
import type { MoveNode, Repertoire } from '../types'
import { moveNumber } from '../tree'

interface Props {
  rep: Repertoire
  currentId: string
  onSelect: (id: string) => void
}

/** Affiche l'arbre façon PGN : ligne principale, variantes entre parenthèses, commentaires en italique. */
export function MoveTree({ rep, currentId, onSelect }: Props) {
  const root = rep.nodes[rep.rootId]
  if (root.children.length === 0) {
    return <p className="text-sm text-muted">Joue un coup sur l'échiquier pour commencer.</p>
  }

  const move = (node: MoveNode, force: boolean): ReactNode => (
    <span key={node.id}>
      <button
        onClick={() => onSelect(node.id)}
        className={`rounded px-1 font-mono ${node.id === currentId ? 'bg-accent text-white' : 'hover:bg-panel-hi'}`}
      >
        <span className={node.id === currentId ? 'text-white/75' : 'text-muted'}>{moveNumber(rep, node, force)}</span>
        {node.san}
      </button>
      {node.comment.trim() && <span className="px-1 text-sm italic text-comment">{node.comment.trim()}</span>}{' '}
    </span>
  )

  // Même logique que l'export PGN (voir tree.ts), mais produit des éléments React.
  const continueFrom = (node: MoveNode, force: boolean, depth: number): ReactNode[] => {
    if (node.children.length === 0) return []
    const [main, ...alts] = node.children.map((id) => rep.nodes[id])
    return [
      move(main, force),
      ...alts.map((alt) => (
        <span
          key={'v' + alt.id}
          className={depth === 0 ? 'my-1 block border-l-2 border-panel-hi pl-2 text-[0.95em]' : 'text-[0.95em]'}
        >
          <span className="text-muted">(</span>
          {alt.name && <span className="mr-1 rounded bg-accent/20 px-1.5 text-xs font-semibold text-accent">{alt.name}</span>}
          {move(alt, true)}
          {continueFrom(alt, !!alt.comment.trim(), depth + 1)}
          <span className="text-muted">)</span>{' '}
        </span>
      )),
      ...continueFrom(main, alts.length > 0 || !!main.comment.trim(), depth),
    ]
  }

  return (
    <div className="leading-8">
      {root.comment.trim() && <p className="mb-1 text-sm italic text-comment">{root.comment.trim()}</p>}
      {continueFrom(root, true, 0)}
    </div>
  )
}
