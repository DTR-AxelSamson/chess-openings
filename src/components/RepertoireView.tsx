import { useEffect, useMemo, useState } from 'react'
import { Chess, type Square } from 'chess.js'
import { Chessboard } from 'react-chessboard'
import type { Arrow, PieceDropHandlerArgs, SquareHandlerArgs } from 'react-chessboard'
import { useStore } from '../store'
import { listVariations, moveNumber, moveSquares, toPgn, variationLabel, variationStart } from '../tree'
import { saveFile, slug } from '../files'
import { MoveTree } from './MoveTree'
import { VariationSheet } from './VariationSheet'

export function RepertoireView({ repId, onBack }: { repId: string; onBack: () => void }) {
  const rep = useStore((s) => s.repertoires[repId])
  const { addMove, setComment, deleteNode, promoteNode, renameRepertoire, deleteRepertoire, renameVariation } =
    useStore.getState()

  const [currentId, setCurrentId] = useState(rep?.rootId ?? '')
  const [selected, setSelected] = useState<Square | null>(null)
  // Coup auquel on est en train d'ajouter une alternative (bouton « + Variante »).
  const [branchOf, setBranchOf] = useState<string | null>(null)
  const [sheetOpen, setSheetOpen] = useState(false)

  // Le nœud courant peut disparaître (suppression) : on retombe sur la racine.
  const node = rep?.nodes[currentId] ?? rep?.nodes[rep.rootId]
  const chess = useMemo(() => new Chess(node?.fen), [node?.fen])

  const goTo = (id: string) => {
    setCurrentId(id)
    setSelected(null)
    setBranchOf(null)
  }
  // Revient à la position d'avant ce coup, pour y jouer une alternative.
  const startVariation = (id: string) => {
    const parentId = rep.nodes[id].parentId
    if (parentId === null) return
    goTo(parentId)
    setBranchOf(id)
  }
  const back = () => node?.parentId && goTo(node.parentId)
  const forward = () => node?.children[0] && goTo(node.children[0])
  const toEnd = () => {
    let n = node
    while (n?.children[0]) n = rep.nodes[n.children[0]]
    if (n) goTo(n.id)
  }

  // Flèches du clavier (ordinateur), sauf pendant la saisie d'un commentaire.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLInputElement) return
      if (e.key === 'ArrowLeft') back()
      else if (e.key === 'ArrowRight') forward()
      else if (e.key === 'ArrowUp') goTo(rep.rootId)
      else if (e.key === 'ArrowDown') toEnd()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  if (!rep || !node) return null

  const tryMove = (from: string, to: string): boolean => {
    const c = new Chess(node.fen)
    try {
      const m = c.move({ from, to, promotion: 'q' })
      goTo(addMove(rep.id, node.id, m.san, c.fen()))
      return true
    } catch {
      return false
    }
  }

  const onPieceDrop = ({ sourceSquare, targetSquare }: PieceDropHandlerArgs) =>
    targetSquare ? tryMove(sourceSquare, targetSquare) : false

  // Jouer en touchant la pièce puis la case d'arrivée (plus pratique sur téléphone).
  const targets = selected ? chess.moves({ square: selected, verbose: true }).map((m) => m.to as string) : []
  const onSquareClick = ({ piece, square }: SquareHandlerArgs) => {
    if (selected && targets.includes(square)) {
      tryMove(selected, square)
      return
    }
    if (piece && piece.pieceType[0] === chess.turn() && square !== selected) setSelected(square as Square)
    else setSelected(null)
  }

  // Surlignage : dernier coup, pièce sélectionnée, cases jouables.
  const squareStyles: Record<string, React.CSSProperties> = {}
  const last = moveSquares(rep, node)
  if (last) {
    squareStyles[last.from] = { background: 'rgba(255, 213, 79, 0.45)' }
    squareStyles[last.to] = { background: 'rgba(255, 213, 79, 0.45)' }
  }
  if (selected) squareStyles[selected] = { background: 'rgba(129, 182, 76, 0.6)' }
  for (const t of targets) {
    squareStyles[t] = {
      ...squareStyles[t],
      backgroundImage: 'radial-gradient(circle, rgba(0,0,0,0.25) 22%, transparent 24%)',
    }
  }

  // Flèches : les suites enregistrées dans le répertoire depuis cette position.
  const arrows: Arrow[] = node.children.flatMap((id, i) => {
    const sq = moveSquares(rep, rep.nodes[id])
    return sq ? [{ startSquare: sq.from, endSquare: sq.to, color: i === 0 ? 'rgba(129,182,76,0.85)' : 'rgba(90,150,220,0.75)' }] : []
  })

  const varStart = variationStart(rep, node.id)
  const varCount = listVariations(rep).length

  const isMain = node.parentId !== null && rep.nodes[node.parentId].children[0] === node.id
  const parent = node.parentId !== null ? rep.nodes[node.parentId] : null
  const navBtn = 'flex-1 rounded bg-panel py-3 text-lg disabled:text-panel-hi'

  return (
    <div className="mx-auto max-w-5xl px-3 pb-10 pt-[max(0.75rem,env(safe-area-inset-top))]">
      <header className="mb-3 flex items-center gap-2">
        <button onClick={onBack} className="rounded px-2 py-1 text-xl hover:bg-panel" aria-label="Retour">
          ←
        </button>
        <h1 className="flex-1 truncate font-semibold">{rep.name}</h1>
        <button
          className="rounded px-2 py-1 text-sm text-muted hover:bg-panel"
          onClick={() => saveFile(`${slug(rep.name)}.pgn`, toPgn(rep), 'application/x-chess-pgn')}
        >
          PGN
        </button>
        <button
          className="rounded px-2 py-1 text-sm text-muted hover:bg-panel"
          onClick={() => {
            const n = prompt('Nouveau nom', rep.name)?.trim()
            if (n) renameRepertoire(rep.id, n)
          }}
        >
          Renommer
        </button>
        <button
          className="rounded px-2 py-1 text-sm text-danger hover:bg-panel"
          onClick={() => {
            if (confirm(`Supprimer définitivement « ${rep.name} » ?`)) {
              onBack()
              deleteRepertoire(rep.id)
            }
          }}
        >
          Supprimer
        </button>
      </header>

      {branchOf && rep.nodes[branchOf] && (
        <div className="mb-3 flex items-center gap-2 rounded-lg border border-accent bg-accent/15 px-3 py-2 text-sm">
          <span className="flex-1">
            Nouvelle variante : joue un coup à la place de{' '}
            <span className="font-mono font-semibold">
              {moveNumber(rep, rep.nodes[branchOf], true)}
              {rep.nodes[branchOf].san}
            </span>
          </span>
          <button className="rounded px-2 py-1 text-muted hover:bg-panel" onClick={() => goTo(branchOf)}>
            Annuler
          </button>
        </div>
      )}

      <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
        <div className="w-full lg:max-w-[560px] lg:flex-1">
          <Chessboard
            options={{
              id: 'repertoire',
              position: node.fen,
              boardOrientation: rep.side,
              onPieceDrop,
              onSquareClick,
              squareStyles,
              arrows,
              allowDrawingArrows: false,
              darkSquareStyle: { backgroundColor: '#779556' },
              lightSquareStyle: { backgroundColor: '#EBECD0' },
            }}
          />
          <div className="mt-2 flex gap-2">
            <button className={navBtn} onClick={() => goTo(rep.rootId)} disabled={!parent} aria-label="Début">⏮</button>
            <button className={navBtn} onClick={back} disabled={!parent} aria-label="Précédent">◀</button>
            <button className={navBtn} onClick={forward} disabled={node.children.length === 0} aria-label="Suivant">▶</button>
            <button className={navBtn} onClick={toEnd} disabled={node.children.length === 0} aria-label="Fin">⏭</button>
          </div>

          {varStart && (
            <div className="mt-2 flex items-stretch overflow-hidden rounded-lg bg-panel">
              <button onClick={() => setSheetOpen(true)} className="flex min-w-0 flex-1 items-center gap-2 px-3 py-2 text-left">
                <span className="text-lg text-muted">☰</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-xs text-muted">Variante ({varCount} au total)</span>
                  <span className={`block truncate ${rep.nodes[varStart].name ? 'font-semibold' : 'font-mono text-sm'}`}>
                    {variationLabel(rep, varStart)}
                  </span>
                </span>
                <span className="text-muted">›</span>
              </button>
              <button
                onClick={() => {
                  const name = prompt('Nom de la variante (vide = nom automatique)', rep.nodes[varStart].name ?? '')
                  if (name !== null) renameVariation(rep.id, varStart, name)
                }}
                className="border-l border-panel-hi px-4 text-muted hover:text-fg"
                aria-label="Renommer cette variante"
              >
                ✎
              </button>
            </div>
          )}
        </div>

        <div className="flex w-full flex-col gap-3 lg:flex-1">
          {node.children.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm text-muted">Suites :</span>
              {node.children.map((id, i) => (
                <button
                  key={id}
                  onClick={() => goTo(id)}
                  className={`rounded px-3 py-1 font-mono ${i === 0 ? 'bg-accent text-white' : 'bg-panel'}`}
                >
                  {rep.nodes[id].san}
                </button>
              ))}
              <span className="w-full text-xs text-muted">
                Joue un autre coup sur l'échiquier pour ajouter une variante depuis cette position.
              </span>
            </div>
          )}

          <textarea
            value={node.comment}
            onChange={(e) => setComment(rep.id, node.id, e.target.value)}
            placeholder={parent ? `Commentaire sur ${node.san}…` : 'Commentaire général sur ce répertoire…'}
            rows={3}
            className="w-full resize-y rounded bg-panel px-3 py-2 outline-none focus:ring-2 focus:ring-accent"
          />

          {parent && (
            <div className="flex flex-wrap gap-2 text-sm">
              <button
                className="rounded border border-accent px-3 py-1 text-accent"
                onClick={() => startVariation(node.id)}
              >
                + Variante à la place de {node.san}
              </button>
              {!isMain && (
                <button className="rounded bg-panel px-3 py-1" onClick={() => promoteNode(rep.id, node.id)}>
                  Passer en ligne principale
                </button>
              )}
              <button
                className="rounded bg-panel px-3 py-1 text-danger"
                onClick={() => {
                  if (confirm(`Supprimer ${node.san} et toutes les suites ?`)) {
                    const p = deleteNode(rep.id, node.id)
                    if (p) goTo(p)
                  }
                }}
              >
                Supprimer ce coup
              </button>
            </div>
          )}

          <div className="rounded-lg bg-panel/60 p-3">
            <MoveTree rep={rep} currentId={node.id} onSelect={goTo} />
          </div>
        </div>
      </div>
      {sheetOpen && (
        <VariationSheet
          rep={rep}
          currentStartId={varStart}
          onSelect={(id) => {
            goTo(id)
            setSheetOpen(false)
          }}
          onClose={() => setSheetOpen(false)}
        />
      )}
    </div>
  )
}

