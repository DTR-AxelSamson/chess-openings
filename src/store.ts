import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { DEFAULT_POSITION } from 'chess.js'
import type { MoveNode, Repertoire, Side } from './types'

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8)

interface State {
  repertoires: Record<string, Repertoire>
  lastExportAt: number | null

  createRepertoire: (name: string, side: Side) => string
  renameRepertoire: (repId: string, name: string) => void
  deleteRepertoire: (repId: string) => void
  /** Ajoute un coup sous `parentId` (ou réutilise l'enfant existant). Renvoie l'id du nœud. */
  addMove: (repId: string, parentId: string, san: string, fen: string) => string
  setComment: (repId: string, nodeId: string, comment: string) => void
  /** Nomme la variante qui commence à `nodeId` (nom vide = retour au nom automatique). */
  renameVariation: (repId: string, nodeId: string, name: string) => void
  /** Supprime le nœud et toute sa descendance. Renvoie l'id du parent. */
  deleteNode: (repId: string, nodeId: string) => string | null
  /** Fait du nœud la ligne principale parmi ses frères. */
  promoteNode: (repId: string, nodeId: string) => void
  importRepertoires: (reps: Repertoire[]) => void
  markExported: () => void
}

export const useStore = create<State>()(
  persist(
    (set, get) => {
      // Applique `fn` au répertoire `repId` et met à jour sa date de modification.
      const updateRep = (repId: string, fn: (rep: Repertoire) => Repertoire) =>
        set((s) => {
          const rep = s.repertoires[repId]
          if (!rep) return s
          return { repertoires: { ...s.repertoires, [repId]: { ...fn(rep), updatedAt: Date.now() } } }
        })

      return {
        repertoires: {},
        lastExportAt: null,

        createRepertoire: (name, side) => {
          const id = newId()
          const rootId = newId()
          const root: MoveNode = { id: rootId, parentId: null, san: '', fen: DEFAULT_POSITION, comment: '', children: [] }
          const now = Date.now()
          set((s) => ({
            repertoires: {
              ...s.repertoires,
              [id]: { id, name, side, rootId, nodes: { [rootId]: root }, createdAt: now, updatedAt: now },
            },
          }))
          return id
        },

        renameRepertoire: (repId, name) => updateRep(repId, (rep) => ({ ...rep, name })),

        deleteRepertoire: (repId) =>
          set((s) => {
            const { [repId]: _removed, ...rest } = s.repertoires
            return { repertoires: rest }
          }),

        addMove: (repId, parentId, san, fen) => {
          const rep = get().repertoires[repId]
          const parent = rep.nodes[parentId]
          const existing = parent.children.find((id) => rep.nodes[id].san === san)
          if (existing) return existing
          const id = newId()
          updateRep(repId, (r) => ({
            ...r,
            nodes: {
              ...r.nodes,
              [id]: { id, parentId, san, fen, comment: '', children: [] },
              [parentId]: { ...r.nodes[parentId], children: [...r.nodes[parentId].children, id] },
            },
          }))
          return id
        },

        setComment: (repId, nodeId, comment) =>
          updateRep(repId, (r) => ({ ...r, nodes: { ...r.nodes, [nodeId]: { ...r.nodes[nodeId], comment } } })),

        renameVariation: (repId, nodeId, name) =>
          updateRep(repId, (r) => ({
            ...r,
            nodes: { ...r.nodes, [nodeId]: { ...r.nodes[nodeId], name: name.trim() || undefined } },
          })),

        deleteNode: (repId, nodeId) => {
          const rep = get().repertoires[repId]
          const node = rep.nodes[nodeId]
          if (!node || node.parentId === null) return null
          const parentId = node.parentId
          updateRep(repId, (r) => {
            const nodes = { ...r.nodes }
            const stack = [nodeId]
            while (stack.length) {
              const id = stack.pop()!
              stack.push(...nodes[id].children)
              delete nodes[id]
            }
            nodes[parentId] = { ...nodes[parentId], children: nodes[parentId].children.filter((c) => c !== nodeId) }
            return { ...r, nodes }
          })
          return parentId
        },

        promoteNode: (repId, nodeId) =>
          updateRep(repId, (r) => {
            const parentId = r.nodes[nodeId].parentId
            if (parentId === null) return r
            const parent = r.nodes[parentId]
            const children = [nodeId, ...parent.children.filter((c) => c !== nodeId)]
            return { ...r, nodes: { ...r.nodes, [parentId]: { ...parent, children } } }
          }),

        // Les répertoires importés remplacent ceux qui ont le même id ; les autres sont conservés.
        importRepertoires: (reps) =>
          set((s) => ({
            repertoires: { ...s.repertoires, ...Object.fromEntries(reps.map((r) => [r.id, r])) },
          })),

        markExported: () => set({ lastExportAt: Date.now() }),
      }
    },
    { name: 'chess-openings', version: 1 },
  ),
)
