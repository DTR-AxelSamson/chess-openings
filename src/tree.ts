import { Chess } from 'chess.js'
import type { MoveNode, Repertoire } from './types'

/** Numéro de coup à afficher avant `node` ("5." pour les blancs, "5..." pour les noirs). */
export function moveNumber(rep: Repertoire, node: MoveNode, forceBlack: boolean): string {
  const parent = rep.nodes[node.parentId!]
  const [, turn, , , , fullmove] = parent.fen.split(' ')
  if (turn === 'w') return `${fullmove}.`
  return forceBlack ? `${fullmove}...` : ''
}

/** Cases de départ et d'arrivée du coup qui mène à `node`. */
export function moveSquares(rep: Repertoire, node: MoveNode): { from: string; to: string } | null {
  if (node.parentId === null) return null
  try {
    const m = new Chess(rep.nodes[node.parentId].fen).move(node.san)
    return { from: m.from, to: m.to }
  } catch {
    return null
  }
}

/** Ids des nœuds de la racine (exclue) jusqu'à `nodeId` (inclus). */
export function pathTo(rep: Repertoire, nodeId: string): string[] {
  const path: string[] = []
  let cur: MoveNode | undefined = rep.nodes[nodeId]
  while (cur && cur.parentId !== null) {
    path.unshift(cur.id)
    cur = rep.nodes[cur.parentId]
  }
  return path
}

export const countMoves = (rep: Repertoire) => Object.keys(rep.nodes).length - 1

const pgnComment = (c: string) => (c.trim() ? ` {${c.trim().replace(/[{}]/g, '')}}` : '')

/** Exporte le répertoire en PGN, variantes et commentaires inclus. */
export function toPgn(rep: Repertoire): string {
  const out: string[] = []

  // Écrit la suite de `node` (déjà écrit). `force` : il faut réécrire le numéro du prochain coup noir.
  const continueFrom = (node: MoveNode, force: boolean) => {
    if (node.children.length === 0) return
    const [main, ...alts] = node.children.map((id) => rep.nodes[id])
    out.push(`${moveNumber(rep, main, force)} ${main.san}${pgnComment(main.comment)}`.trim())
    for (const alt of alts) {
      out.push(`(${moveNumber(rep, alt, true)} ${alt.san}${pgnComment(alt.comment)}`)
      continueFrom(alt, !!alt.comment.trim())
      out.push(')')
    }
    continueFrom(main, alts.length > 0 || !!main.comment.trim())
  }

  const root = rep.nodes[rep.rootId]
  continueFrom(root, true)

  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '.')
  const headers = [
    `[Event "${rep.name.replace(/"/g, "'")}"]`,
    `[Site "?"]`,
    `[Date "${date}"]`,
    `[White "${rep.side === 'white' ? 'Moi' : '?'}"]`,
    `[Black "${rep.side === 'black' ? 'Moi' : '?'}"]`,
    `[Result "*"]`,
  ]
  const body = (pgnComment(root.comment).trim() + ' ' + out.join(' ')).trim().replace(/\( /g, '(').replace(/ \)/g, ')')
  return `${headers.join('\n')}\n\n${body} *\n`
}
