import { useRef, useState } from 'react'
import { useStore } from '../store'
import { countMoves } from '../tree'
import { makeBackup, readBackup, saveFile, today } from '../files'
import type { Side } from '../types'

export function Home({ onOpen }: { onOpen: (id: string) => void }) {
  const repertoires = useStore((s) => s.repertoires)
  const lastExportAt = useStore((s) => s.lastExportAt)
  const createRepertoire = useStore((s) => s.createRepertoire)
  const importRepertoires = useStore((s) => s.importRepertoires)
  const markExported = useStore((s) => s.markExported)

  const [name, setName] = useState('')
  const [side, setSide] = useState<Side>('white')
  const fileInput = useRef<HTMLInputElement>(null)

  const list = Object.values(repertoires).sort((a, b) => a.name.localeCompare(b.name, 'fr'))

  const create = () => {
    const n = name.trim()
    if (!n) return
    setName('')
    onOpen(createRepertoire(n, side))
  }

  const exportAll = async () => {
    const ok = await saveFile(`ouvertures-${today()}.json`, makeBackup(list), 'application/json')
    if (ok) markExported()
  }

  const importFile = async (file: File | undefined) => {
    if (!file) return
    try {
      const reps = await readBackup(file)
      const overwritten = reps.filter((r) => repertoires[r.id]).length
      const msg =
        `Importer ${reps.length} répertoire(s) ?` +
        (overwritten ? `\n${overwritten} existant(s) seront remplacés par la version du fichier.` : '')
      if (confirm(msg)) importRepertoires(reps)
    } catch (e) {
      alert((e as Error).message)
    } finally {
      if (fileInput.current) fileInput.current.value = ''
    }
  }

  return (
    <main className="mx-auto max-w-xl px-4 pb-10 pt-[max(1.5rem,env(safe-area-inset-top))]">
      <h1 className="mb-6 text-xl font-semibold text-accent">Mes ouvertures</h1>

      <ul className="mb-6 space-y-2">
        {list.length === 0 && <li className="text-muted">Aucun répertoire pour l'instant.</li>}
        {list.map((r) => (
          <li key={r.id}>
            <button
              onClick={() => onOpen(r.id)}
              className="flex w-full items-center gap-3 rounded-lg bg-panel px-4 py-3 text-left hover:bg-panel-hi"
            >
              <span
                className={`h-4 w-4 shrink-0 rounded-sm border border-black/40 ${r.side === 'white' ? 'bg-white' : 'bg-black'}`}
              />
              <span className="flex-1 truncate">{r.name}</span>
              <span className="text-sm text-muted">{countMoves(r)} coups</span>
            </button>
          </li>
        ))}
      </ul>

      <section className="mb-8 rounded-lg bg-panel p-4">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">Nouveau répertoire</h2>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && create()}
          placeholder="ex. Italienne, Sicilienne Najdorf…"
          className="mb-3 w-full rounded bg-bg px-3 py-2 outline-none focus:ring-2 focus:ring-accent"
        />
        <div className="flex gap-2">
          {(['white', 'black'] as const).map((s) => (
            <button
              key={s}
              onClick={() => setSide(s)}
              className={`flex-1 rounded px-3 py-2 ${side === s ? 'bg-accent text-white' : 'bg-bg text-muted'}`}
            >
              {s === 'white' ? 'Avec les blancs' : 'Avec les noirs'}
            </button>
          ))}
        </div>
        <button
          onClick={create}
          disabled={!name.trim()}
          className="mt-3 w-full rounded bg-accent px-3 py-2 font-semibold text-white disabled:bg-panel-hi disabled:text-muted"
        >
          Créer
        </button>
      </section>

      <section className="rounded-lg bg-panel p-4">
        <h2 className="mb-1 text-sm font-semibold uppercase tracking-wide text-muted">Sauvegarde</h2>
        <p className="mb-3 text-sm text-muted">
          Les données sont stockées uniquement sur cet appareil.{' '}
          {lastExportAt
            ? `Dernière sauvegarde : ${new Date(lastExportAt).toLocaleDateString('fr-FR')}.`
            : 'Aucune sauvegarde exportée pour le moment.'}
        </p>
        <div className="flex gap-2">
          <button onClick={exportAll} disabled={list.length === 0} className="flex-1 rounded bg-bg px-3 py-2 disabled:text-muted">
            Exporter (JSON)
          </button>
          <button onClick={() => fileInput.current?.click()} className="flex-1 rounded bg-bg px-3 py-2">
            Importer
          </button>
          <input
            ref={fileInput}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => importFile(e.target.files?.[0])}
          />
        </div>
      </section>
    </main>
  )
}
