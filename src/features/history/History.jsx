import { useState } from 'react'
import Logo from '../../components/Logo.jsx'
import { Button, Icon } from '../../components/ui.jsx'
import GoogleSignIn from '../../components/GoogleSignIn.jsx'
import { loadHistory } from '../../services/history.js'

// Coming back another day: the Google account says whose applications to show.
export default function History({ d }) {
  const [empty, setEmpty] = useState('')
  const open = account => {
    const applications = loadHistory(account.email)
    if (!applications.length) { setEmpty(account.email); return }
    d({ type:'openHistory', account, applications })
  }
  return <div className="flow">
    <header className="top"><Logo /></header>
    <main className="stage fwd">
      <div className="email-connect">
        <div className="mail-orbit"><Icon name="mail" size={22} /></div>
        <h2>Où en sont tes candidatures ?</h2>
        <p className="sub">Reconnecte le compte Google qui a envoyé tes candidatures. Tu retrouves chaque entreprise contactée, les ouvertures possibles et un lien vers la conversation dans Gmail pour voir si elle a répondu.</p>
        <GoogleSignIn label="Me reconnecter avec Google" onConnect={open} />
        {empty && <p className="notice" role="status">Aucune candidature enregistrée sur cet appareil pour <b>{empty}</b>. L’historique reste dans le navigateur qui a servi à l’envoi : ouvre Stage Finder sur le même appareil, ou vérifie tes réponses directement dans <a href={`https://mail.google.com/mail/?authuser=${encodeURIComponent(empty)}#sent`} target="_blank" rel="noreferrer">tes messages envoyés Gmail ↗</a>.</p>}
        <small>Stage Finder ne lit pas ta boîte mail : les réponses s’ouvrent dans Gmail. L’historique est gardé uniquement sur cet appareil.</small>
        <Button variant="ghost" onClick={() => d({ type:'home' })}>Retour à l’accueil</Button>
      </div>
    </main>
  </div>
}
