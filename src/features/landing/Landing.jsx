import { useEffect, useState } from 'react'
import Logo from '../../components/Logo.jsx'
import { Button, Icon } from '../../components/ui.jsx'
import Constellation from './Constellation.jsx'
import { FREE_MODE } from '../../state/flow.js'
import { fetchPublicReviews } from '../../services/review.js'

const STEPS = [
  ['01', 'Pose ton épingle', 'Ton domaine, ta ville, ton rayon. On part de ce qui compte pour toi.'],
  ['02', 'Repère les bons spots', 'Des entreprises réelles, leur activité, leur distance et les contacts publiés.'],
  ['03', 'Passe à l’action', 'Choisis tes pistes, prépare ton message et garde la main sur chaque candidature.']
]

const Stars = ({ value }) => <span className="stars" role="img" aria-label={`${value} sur 5`}>{'★'.repeat(Math.round(value))}<span className="off">{'★'.repeat(5 - Math.round(value))}</span></span>
const day = value => new Intl.DateTimeFormat('fr-FR', { dateStyle:'long' }).format(new Date(value))

// Shown only when at least one author agreed to it. Every agreed review counts, good or bad.
function Reviews() {
  const [data, setData] = useState(null)
  useEffect(() => { let alive = true; fetchPublicReviews().then(value => { if (alive) setData(value) }).catch(() => {}); return () => { alive = false } }, [])
  if (!data?.count) return null
  return <section className="reviews-section" id="avis" aria-labelledby="avis-titre">
    <div className="reviews-head"><div className="section-intro"><span className="eyebrow">Avis des utilisateurs</span><h2 id="avis-titre">Ce qu’ils en disent</h2></div>
      <div className="reviews-score"><strong>{data.average.toFixed(1).replace('.', ',')}</strong><div><Stars value={data.average} /><span className="count">{data.count} avis</span></div></div></div>
    <ul className="reviews-grid">{data.items.map(item => <li key={`${item.createdAt}-${item.comment.slice(0, 16)}`}><Stars value={item.rating} /><p>{item.comment}</p><small>Avis du {day(item.createdAt)}</small></li>)}</ul>
    <p className="reviews-disclosure">Avis laissés après l’envoi de candidatures, en contrepartie de l’utilisation gratuite du service pendant le lancement. Seuls les avis dont l’auteur a accepté l’affichage apparaissent, tous, positifs comme négatifs, du plus récent au plus ancien et sans modification. Ils ne font pas l’objet d’une vérification de l’identité ou de l’utilisation ; un avis peut être retiré s’il est injurieux ou contient des données personnelles. La note moyenne porte sur l’ensemble des avis affichables des 24 derniers mois.</p>
  </section>
}

export default function Landing({ onStart, onHistory }) {
  const [privacy, setPrivacy] = useState(false)
  return (
    <div className="landing">
      <header className="top"><Logo /><nav aria-label="Navigation principale"><a href="#comment">Comment ça marche</a><button className="nav-link" onClick={() => onHistory()}>Mes candidatures</button><Button variant="ghost" onClick={() => onStart()}>Commencer</Button></nav></header>
      <main>
        <section className="hero">
          <Constellation />
          <div className="hero-copy">
            <h1>Ton prochain stage,<br /><span>juste au coin</span></h1>
            <p>Choisis ton domaine et ta ville. Stage Finder repère les entreprises autour de toi et t’aide à leur écrire.</p>
            <div className="hero-cta"><Button onClick={() => onStart()}>Trouver mon stage <Icon name="arrow" /></Button><Button variant="ghost" onClick={() => onHistory()}>Suivre mes candidatures</Button></div>
            <p className="hero-meta"><i className="dot" aria-hidden="true" />{FREE_MODE ? 'Gratuit pendant le lancement · un avis en échange' : 'Recherche gratuite · envoi dès 2,50 €'}</p>
          </div>
        </section>
        <section className="how-section" id="comment">
          <div className="section-intro"><span className="eyebrow">Comment ça marche</span><h2>Trois étapes, un vrai point de départ</h2></div>
          <div className="how-grid">{STEPS.map(([number, title, text]) => <article key={number}><span>{number}</span><h3>{title}</h3><p>{text}</p></article>)}</div>
        </section>
        <Reviews />
        <section className="closing-cta"><div><h2>Ton stage ne va pas se trouver tout seul</h2><p>Mais tu n’es plus tout seul pour le chercher.</p></div><Button onClick={() => onStart()}>Allez, on s’y met <Icon name="arrow" /></Button></section>
      </main>
      <footer className="site-footer"><Logo /><span>Des pistes locales. Un départ qui compte.</span><button onClick={() => setPrivacy(!privacy)} aria-expanded={privacy}>Données et confidentialité</button><a href="/mentions-legales">Mentions légales</a><a href="/cgv">CGV</a><a href="/confidentialite">Confidentialité</a></footer>
      {privacy && <section className="privacy-panel"><h3>Tes données restent entre tes mains</h3><p>Ton profil et tes documents restent dans ton navigateur. Lors du paiement, une copie temporaire du profil et des entreprises choisies est conservée dans cet onglet pour retrouver la commande après un rechargement ; elle est effacée avec les données de l’onglet. Les recherches transmettent ta zone et tes critères aux services publics de cartographie et d’annuaire. La recherche automatique d’e-mails consulte les sites publics indiqués pour les entreprises trouvées, sans envoyer de message.</p><p>Des statistiques anonymes comptent les visites, les étapes du formulaire, les paiements vérifiés et les visites arrivées par un lien de partage. Elles ne contiennent ni ton nom ni ton adresse e-mail. {FREE_MODE ? 'Pendant le lancement, la recherche et l’envoi automatique sont gratuits, en échange d’un avis après l’envoi (note et commentaire, sans ton nom).' : 'La recherche est gratuite. L’envoi automatique coûte 2 € + 0,50 € par entreprise sélectionnée et passe par Stripe avant la connexion Google.'} Aucun e-mail n’est envoyé sans ton action sur le bouton d’envoi. Stripe traite les données de paiement ; Stage Finder ne reçoit pas ton numéro de carte.</p><p>Sur un site public en HTTPS, les e-mails envoyés peuvent contenir une image de suivi unique. Son chargement signale une ouverture possible, sans garantir que le destinataire a lu le message. Les jetons et leurs dates de chargement restent sur le serveur ; aucun pixel n’est ajouté aux e-mails envoyés depuis localhost.</p><p>Sources : <a href="https://annuaire-entreprises.data.gouv.fr/" target="_blank" rel="noreferrer">Annuaire des Entreprises</a>, <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> et <a href="https://geo.api.gouv.fr/" target="_blank" rel="noreferrer">API Découpage administratif</a>.</p></section>}
    </div>
  )
}
