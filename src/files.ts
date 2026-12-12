import type { BackupFile, Repertoire } from './types'

/**
 * Propose le fichier à l'utilisateur. Sur mobile, ouvre la feuille de partage
 * (Fichiers, Drive, mail…) ; sinon, déclenche un téléchargement classique.
 */
export async function saveFile(filename: string, content: string, mime: string): Promise<boolean> {
  const file = new File([content], filename, { type: mime })
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: filename })
      return true
    } catch (e) {
      // L'utilisateur a fermé la feuille de partage : pas une erreur.
      if (e instanceof DOMException && e.name === 'AbortError') return false
      // Autre échec du partage : on retombe sur le téléchargement.
    }
  }
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return true
}

export function makeBackup(reps: Repertoire[]): string {
  const backup: BackupFile = { app: 'chess-openings', version: 1, exportedAt: Date.now(), repertoires: reps }
  return JSON.stringify(backup, null, 2)
}

/** Lit un fichier de sauvegarde. Lève une erreur lisible si le fichier n'est pas reconnu. */
export async function readBackup(file: File): Promise<Repertoire[]> {
  let data: unknown
  try {
    data = JSON.parse(await file.text())
  } catch {
    throw new Error("Ce fichier n'est pas un JSON valide.")
  }
  const b = data as Partial<BackupFile>
  if (b?.app !== 'chess-openings' || !Array.isArray(b.repertoires)) {
    throw new Error("Ce fichier n'est pas une sauvegarde de l'application.")
  }
  for (const r of b.repertoires) {
    if (!r?.id || !r.rootId || !r.nodes?.[r.rootId]) throw new Error('Sauvegarde corrompue.')
  }
  return b.repertoires
}

export const slug = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase() ||
  'repertoire'

export const today = () => new Date().toISOString().slice(0, 10)
