import { useEffect, useState } from 'react'
import { useStore } from './store'
import { Home } from './components/Home'
import { RepertoireView } from './components/RepertoireView'

// Navigation par le hash de l'URL (#/r/<id>) : le bouton « retour » du téléphone fonctionne.
let openedFromHome = false
const readHash = () => location.hash.match(/^#\/r\/(.+)$/)?.[1] ?? null

export default function App() {
  const [openId, setOpenId] = useState(readHash)
  const exists = useStore((s) => (openId ? !!s.repertoires[openId] : false))

  useEffect(() => {
    const onHash = () => setOpenId(readHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const open = (id: string) => {
    openedFromHome = true
    location.hash = `/r/${id}`
  }
  const close = () => {
    // Revenir en arrière dans l'historique si on vient de l'accueil, sinon remplacer l'entrée.
    if (openedFromHome) {
      openedFromHome = false
      history.back()
    } else {
      history.replaceState(null, '', location.pathname)
      setOpenId(null)
    }
  }

  if (openId && exists) return <RepertoireView key={openId} repId={openId} onBack={close} />
  return <Home onOpen={open} />
}
