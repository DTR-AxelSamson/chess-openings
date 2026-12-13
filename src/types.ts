export type Side = 'white' | 'black'

/** Un nœud de l'arbre : une position atteinte par un coup. La racine a san === ''. */
export interface MoveNode {
  id: string
  parentId: string | null
  san: string
  /** FEN de la position après le coup. */
  fen: string
  comment: string
  /**
   * Nom donné à la variante qui commence à ce coup (facultatif : ajouté après la v1,
   * les anciennes données et sauvegardes restent valides sans lui).
   */
  name?: string
  /** Le premier enfant est la ligne principale, les suivants sont des variantes. */
  children: string[]
}

export interface Repertoire {
  id: string
  name: string
  side: Side
  rootId: string
  nodes: Record<string, MoveNode>
  createdAt: number
  updatedAt: number
}

/** Format du fichier de sauvegarde exporté / importé. */
export interface BackupFile {
  app: 'chess-openings'
  version: 1
  exportedAt: number
  repertoires: Repertoire[]
}
