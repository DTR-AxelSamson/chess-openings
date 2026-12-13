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

/** Une variante = une branche de l'arbre (la ligne principale, ou chaque parenthèse du PGN). */
export interface Variation {
  /** Premier coup de la variante (là où elle s'écarte de la ligne dont elle part). */
  startId: string
  /** Niveau d'imbrication : 0 pour la ligne principale. */
  depth: number
  /** Nombre de coups (demi-coups) de la variante, sous-variantes exclues. */
  length: number
}

/** Liste les variantes dans l'ordre de lecture du PGN : chaque ligne, puis ses sous-variantes coup par coup. */
export function listVariations(rep: Repertoire): Variation[] {
  const out: Variation[] = []
  const root = rep.nodes[rep.rootId]
  if (root.children.length === 0) return out

  const visit = (startId: string, depth: number) => {
    const v: Variation = { startId, depth, length: 0 }
    out.push(v)
    if (depth === 0) for (const alt of root.children.slice(1)) visit(alt, 1) // alternatives au 1er coup
    // On suit la ligne ; à chaque position, les coups autres que le premier ouvrent une sous-variante.
    let n: MoveNode | undefined = rep.nodes[startId]
    while (n) {
      v.length++
      for (const alt of n.children.slice(1)) visit(alt, depth + 1)
      n = n.children[0] ? rep.nodes[n.children[0]] : undefined
    }
  }

  visit(root.children[0], 0)
  return out
}

/** Premier coup de la variante qui contient `nodeId`. */
export function variationStart(rep: Repertoire, nodeId: string): string | null {
  let n = rep.nodes[nodeId]
  if (!n || n.parentId === null) return rep.nodes[rep.rootId].children[0] ?? null
  while (n.parentId !== null) {
    const parent = rep.nodes[n.parentId]
    if (parent.children[0] !== n.id || parent.parentId === null) return n.id
    n = parent
  }
  return null
}

/** Nom affiché d'une variante : le nom donné, sinon ses premiers coups. */
export function variationLabel(rep: Repertoire, startId: string): string {
  const start = rep.nodes[startId]
  if (start.name) return start.name
  const root = rep.nodes[rep.rootId]
  if (root.children[0] === startId) return 'Ligne principale'
  const parts: string[] = []
  let n: MoveNode | undefined = start
  for (let i = 0; i < 3 && n; i++) {
    parts.push(`${moveNumber(rep, n, i === 0)}${n.san}`)
    n = n.children[0] ? rep.nodes[n.children[0]] : undefined
  }
  return parts.join(' ') + (n ? '…' : '')
}

/** Le coup après lequel la variante s'écarte, ex. « après 2...Qxd5 ». */
export function branchPoint(rep: Repertoire, startId: string): string {
  const parent = rep.nodes[rep.nodes[startId].parentId!]
  if (parent.parentId === null) return 'dès le 1er coup'
  return `après ${moveNumber(rep, parent, true)}${parent.san}`
}
