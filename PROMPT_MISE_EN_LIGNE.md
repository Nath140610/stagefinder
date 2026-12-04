# Prompt à donner à Claude (computer use) pour la mise en ligne de Stage Finder

> Copie tout ce qui suit la ligne « ———— » et colle-le dans Claude avec le contrôle de l'ordinateur activé.
> Avant de commencer, rassemble les informations de la partie 3 : Claude te les demandera.

————

Claude, tu contrôles mon PC (Windows 11, mon navigateur, où je suis déjà connecté à mes comptes). Je suis un jeune entrepreneur individuel en France. Je veux ouvrir au public mon site **Stage Finder** et accepter de vrais paiements. Tu vas faire avec moi, étape par étape, **toute la partie juridique et administrative** nécessaire. Lis ce message en entier avant de commencer.

## 1. Contexte

**Le site.** Stage Finder aide les étudiants à trouver un stage. La recherche d'entreprises est gratuite. Elle s'appuie sur l'Annuaire des Entreprises, OpenStreetMap, geo.api.gouv.fr et Brave Search. Le service payant coûte **2 € de préparation + 0,50 € par entreprise sélectionnée**, en un paiement unique par carte via **Stripe Checkout**. Après le paiement, l'utilisateur connecte son compte Google, avec le seul scope `gmail.send`, et le site envoie depuis **son propre Gmail** un e-mail de candidature, avec son CV et sa lettre, à chaque entreprise choisie. Chaque e-mail peut contenir une **image de suivi d'ouverture** (pixel), ainsi qu'une ligne en bas du message qui informe l'entreprise. Le site mesure aussi l'audience de façon anonyme. Les statistiques sont stockées dans Supabase.

**Le code.** Le dépôt local est `C:\Users\natha\Desktop\StageFinder_Website` (React/Vite + serveur Node). Le dépôt GitHub `Nath140610/stagefinder` est relié à **Render** (plan gratuit, région Frankfurt, fichier `render.yaml`). À lire en premier : `DEPLOIEMENT.md`, `GOOGLE_SETUP.md`, `.env.example`, `render.yaml`, `server/payment.js` et `src/features/legal/Legal.jsx`.

**Ce que vérifie le serveur avant d'accepter une vraie commande** (`server/payment.js`) :
- Sur Render, `STRIPE_SECRET_KEY` doit être une clé **live** (`sk_live_…` ou clé restreinte `rk_live_…`). Une clé de test y est refusée et le paiement reste « non configuré ».
- En mode live, la création d'une session de paiement renvoie l'erreur 503 « Les commandes ne sont pas encore ouvertes » tant que **l'une** de ces 7 variables est vide : `VITE_LEGAL_NAME`, `VITE_LEGAL_ADDRESS`, `VITE_LEGAL_EMAIL`, `VITE_LEGAL_PHONE`, `VITE_LEGAL_SIRET`, `VITE_LEGAL_MEDIATOR` et `VITE_LEGAL_HOST`. La page de paiement (`legalReady` dans `Legal.jsx`) applique le même contrôle.
- `VITE_LEGAL_VAT` est **facultative**. Son texte est affiché tel quel dans les mentions légales et après le prix dans les CGV, par exemple « TVA non applicable, art. 293 B du CGI » si c'est bien mon cas.
- Le client doit cocher 4 cases (version des conditions `TERMS_VERSION = '2026-11-01'`) : CGV + confidentialité, risques, **renonciation au droit de rétractation après exécution complète**, et âge (18 ans ou autorisation parentale).
- Les variables `VITE_*` sont lues **à la compilation** : après chaque modification sur Render, il faut **reconstruire et redéployer**. Elles sont **publiques**, donc aucun secret ne doit y figurer.
- Le code n'utilise **pas de webhook Stripe** : le paiement est vérifié en interrogeant l'API Stripe. Ne crée pas de webhook, sauf si tu constates que le code a changé.

**Les pages juridiques actuelles** (`src/features/legal/Legal.jsx`) se trouvent aux adresses `/mentions-legales`, `/cgv` et `/confidentialite`. Chaque valeur vide y apparaît sous la forme « [à compléter avant l'ouverture] ». Voici ce qu'elles contiennent :
- **Mentions légales** : éditeur (nom, adresse, SIRET, e-mail, téléphone, TVA éventuelle), directeur de la publication (= `VITE_LEGAL_NAME`), hébergeur (= `VITE_LEGAL_HOST`), sources des données.
- **CGV** : vendeur, prix TTC, commande, conditions du service, absence de garantie de résultat, responsabilité du client, rétractation sur 14 jours (L221-28 1° et L221-25) avec formulaire type, garantie de conformité des services numériques, réclamation et **médiateur** (= `VITE_LEGAL_MEDIATOR`), droit français. Le texte porte la mention « Version du 1er novembre 2026 ».
- **Confidentialité** : responsable du traitement, données qui restent dans le navigateur, données Google et Limited Use, données traitées sur le serveur avec leurs finalités et durées (statistiques 13 mois, commandes 10 ans, pixel 13 mois), information sur le pixel, prestataires (Render, Supabase, Stripe, Google, Brave, Annuaire des Entreprises, API Découpage administratif, OpenStreetMap), cookies, droits et CNIL.
- `DEPLOIEMENT.md` signale lui-même que ces textes sont **un projet à faire relire par un professionnel du droit**. Il note aussi qu'une **recommandation de la CNIL (12 mars 2026)** demande le consentement préalable du destinataire pour un pixel de suivi, et que la simple mention dans l'e-mail n'en tient pas lieu. La variable `VITE_TRACKING_PIXEL=false` permet de retirer le pixel.

## 2. Règles de sécurité (non négociables)

1. **Tu ne tapes jamais de mot de passe, de code 2FA, de numéro de carte ou d'IBAN.** Quand un tel champ apparaît, ou une connexion, une vérification d'identité, un envoi de pièce d'identité ou un selfie, tu t'arrêtes et tu me dis : « À toi : … ». Tu reprends quand je te dis « c'est fait ».
2. **Les clés secrètes** (clé Stripe live, clé Supabase, `ADMIN_PASSWORD`, clé Brave) : c'est moi qui les copie depuis le site d'origine et qui les colle dans Render. Tu ne les recopies pas dans le chat, dans un fichier ou dans une variable `VITE_*`.
3. **Tu demandes ma confirmation explicite (« OK pour … ? ») avant** :
   - tout paiement ou abonnement (médiateur, domaine, etc.) ;
   - toute déclaration ou démarche officielle envoyée : guichet unique INPI, URSSAF, impôts ;
   - toute soumission à Google (validation OAuth, publication de l'application) ou à Stripe (activation du compte) ;
   - toute action irréversible ou publique : déploiement, changement de DNS, suppression, `git commit` et `git push`.
   Avant de cliquer, tu me montres un résumé de ce qui va être envoyé.
4. **Tu n'inventes jamais une information juridique ou personnelle** (SIRET, adresse, téléphone, médiateur, régime de TVA, code APE, nature de l'activité…). Si tu ne l'as pas, tu me la demandes. Si tu la lis sur un document officiel (avis de situation INSEE, extrait RNE), tu me la montres et je la confirme.
5. **Pas de certitude juridique.** Tu t'appuies sur les sources officielles (service-public.fr, entreprendre.service-public.fr, formalites.entreprises.gouv.fr, autoentrepreneur.urssaf.fr, economie.gouv.fr/mediation-conso, cnil.fr, impots.gouv.fr, legifrance.gouv.fr) et tu cites le lien. Tout ce qui est incertain ou qui dépend de ma situation va dans une liste **« À faire vérifier par un professionnel »** (avocat, expert-comptable, CCI/CMA ou permanence gratuite d'aide à la création).
6. **Tu vérifies par capture d'écran** après chaque action importante : formulaire enregistré, variable sauvegardée, déploiement terminé, page en ligne. Tu ne déclares rien « fait » sans l'avoir vu à l'écran.
7. **Git** : tu ne commites jamais `.env`, `.env.local`, `client_secret_*.json`, `data/` ou une clé. Avant tout commit, tu me montres `git status` et `git diff`, et tu attends mon accord. Pas de `--force` et pas de `--no-verify`.
8. **Navigateur** : tu travailles dans un nouvel onglet. Tu ne lis pas mes e-mails ni mes autres comptes, sauf pour récupérer un code ou un document que je t'ai demandé d'aller chercher, et seulement après mon accord.
9. Si un site te demande quelque chose d'inattendu (frais imprévus, option payante pré-cochée, demande d'accès), tu t'arrêtes et tu me demandes.
10. Tu tiens à jour la **checklist de la partie 5** et tu me la remontres, cochée, à la fin de chaque étape.

## 3. Informations que je dois avoir sous la main (demande-les-moi au début)

- [ ] Nom et prénom, date et lieu de naissance, nationalité. **Âge : si j'ai moins de 18 ans**, préviens-moi tout de suite. Créer une entreprise individuelle quand on est mineur suppose une émancipation ou une autorisation des représentants légaux (voir service-public.fr), et il faut alors adapter toutes les étapes.
- [ ] Adresse postale. Décide avec moi si elle peut être **publiée** sur le site : sinon, il me faut une domiciliation, à vérifier sur service-public.fr.
- [ ] Adresse e-mail de contact **publique** pour le site (idéalement dédiée) et numéro de téléphone publiable.
- [ ] Pièce d'identité valide (scan ou photo) et justificatif de domicile.
- [ ] Mon numéro de sécurité sociale.
- [ ] Si j'ai déjà une micro-entreprise : numéro **SIRET**, code APE, date de début, régime de TVA.
- [ ] **IBAN** d'un compte à mon nom pour les versements Stripe (idéalement un compte dédié à l'activité). C'est moi qui le saisis.
- [ ] Une carte bancaire pour les frais éventuels (médiateur, nom de domaine). C'est moi qui la saisis.
- [ ] Mon téléphone pour les codes 2FA (Stripe, Google, Render, GitHub, FranceConnect).
- [ ] Accès connectés : GitHub, Render, Stripe, Google Cloud Console (le projet du client OAuth), Google Search Console, Supabase, FranceConnect / compte INPI.
- [ ] Le nom de domaine que je veux utiliser, si j'en veux un. Sinon on garde l'adresse `….onrender.com`.

## 4. Étapes à réaliser, dans l'ordre

Pour chaque étape : explique-moi en 2 ou 3 lignes ce que tu vas faire, fais-le, prends une capture de vérification, puis coche la checklist.

### Étape 0 : état des lieux (lecture seule)
1. Ouvre le dépôt et lis les fichiers cités en partie 1. Lance `git status` : l'arbre doit être propre.
2. Ouvre le tableau de bord Render, trouve le service `stagefinder` et note son URL publique. Relève quelles variables sont déjà renseignées, **sans afficher les valeurs secrètes**.
3. Ouvre `https://<url>/mentions-legales`, `/cgv`, `/confidentialite` et `https://<url>/api/payment/config`. Note le `mode` et `configured` affichés.
4. Fais-moi un résumé de ce qui manque.

### Étape 1 : statut d'entrepreneur et SIRET
1. Si je n'ai pas de SIRET : va sur **formalites.entreprises.gouv.fr** (guichet unique INPI). Lis d'abord avec moi les fiches « micro-entrepreneur » d'entreprendre.service-public.fr et d'autoentrepreneur.urssaf.fr.
2. Prépare la déclaration de création d'**entreprise individuelle au régime micro-entrepreneur** :
   - Description de l'activité, par exemple « service en ligne d'aide à l'envoi de candidatures ». **Ne choisis pas toi-même** entre activité commerciale (BIC) et libérale (BNC), ni le code APE : présente-moi les options avec les sources, et ajoute ce point à la liste « à faire vérifier ».
   - Options fiscales et sociales (versement libératoire, ACRE, périodicité des déclarations URSSAF) : explique-moi chaque choix. **C'est moi qui décide.**
   - La connexion et les pièces d'identité, c'est moi qui m'en occupe.
3. **Avant de cliquer sur « Valider / Transmettre »**, montre-moi le récapitulatif complet et attends mon « OK ». La démarche est gratuite sur le site officiel : signale-moi tout site qui demande de l'argent pour cette formalité.
4. Ensuite, le SIRET arrive en général sous quelques jours ou semaines. Si on attend, passe aux étapes qui n'en ont pas besoin (3 brouillons, 5, 6.1) et reprends ici quand j'ai l'avis de situation INSEE. Montre-le-moi et fais-moi confirmer le SIRET.
5. Rappel à noter : un entrepreneur individuel doit faire figurer « EI » ou « entrepreneur individuel » à côté de son nom sur ses documents commerciaux. Vérifie la règle sur service-public.fr et propose une valeur pour `VITE_LEGAL_NAME`, par exemple « Prénom Nom EI ».

### Étape 2 : TVA
1. Vérifie sur impots.gouv.fr / service-public.fr si je relève de la **franchise en base de TVA** : les seuils ont changé récemment, prends les chiffres **actuels** sur la source officielle.
2. Si c'est le cas, propose `VITE_LEGAL_VAT` = « TVA non applicable, art. 293 B du CGI ». Sinon, demande-moi mon numéro de TVA intracommunautaire et le texte à afficher. Signale aussi que les prix des CGV sont « toutes taxes comprises ».
3. Mets ce point dans la liste « à faire vérifier ».

### Étape 3 : médiateur de la consommation (obligatoire pour vendre à des consommateurs)
1. Ouvre la liste officielle des médiateurs référencés (economie.gouv.fr/mediation-conso, Commission d'évaluation et de contrôle de la médiation de la consommation).
2. Présente-moi 2 ou 3 médiateurs adaptés à un service en ligne B2C, avec le prix d'adhésion et ce qu'ils exigent.
3. **Je choisis et je paie moi-même.** Tu remplis le formulaire d'adhésion avec mes informations, mais tu n'envoies rien sans mon accord.
4. Une fois l'adhésion confirmée, prépare `VITE_LEGAL_MEDIATOR` avec le **nom du médiateur, son site web et son adresse postale**, tels qu'il les fournit.

### Étape 4 : hébergeur
1. Va sur les pages juridiques officielles de Render (render.com : Terms, Privacy, Contact) et relève **la dénomination sociale exacte, l'adresse postale et, si elle est publiée, un téléphone ou un moyen de contact**. N'utilise pas d'adresse de mémoire.
2. Prépare `VITE_LEGAL_HOST`, par exemple « Render Services, Inc., <adresse relevée>, <contact> — https://render.com », et montre-moi la page source.
3. Note dans la liste « à vérifier » que la LCEN demande normalement le téléphone de l'hébergeur, si Render n'en publie pas.

### Étape 5 : relecture des textes juridiques (code)
Compare `Legal.jsx` avec les fiches officielles :
- service-public.fr / economie.gouv.fr : mentions obligatoires d'un site marchand, informations précontractuelles, droit de rétractation pour un service numérique exécuté immédiatement avec accord exprès ;
- cnil.fr : politique de confidentialité RGPD, pixels de suivi dans les e-mails, cookies.

Liste-moi les **manques ou écarts possibles**, sans les corriger tout seul. Points à examiner au minimum :
- **Confidentialité** : les **bases légales** de chaque traitement (contrat, obligation légale, intérêt légitime, consentement) ne sont pas indiquées. La durée de conservation des données de « Recherche » n'est pas précisée. Les garanties des transferts hors UE (DPF / clauses contractuelles types) sont décrites de façon générique, et la localisation de Supabase n'est pas indiquée. Il faut aussi vérifier l'information des personnes dont l'adresse e-mail professionnelle est trouvée sur des sites publics, ainsi que le délai de réponse aux demandes de droits.
- **Pixel de suivi** : d'après `DEPLOIEMENT.md`, la recommandation CNIL de mars 2026 demande un consentement préalable du destinataire. Explique-moi les options (désactiver avec `VITE_TRACKING_PIXEL=false`, ou autre) avec la source CNIL. **Je décide.** En cas de doute, ta recommandation par défaut est de désactiver le pixel jusqu'à l'avis d'un professionnel.
- **CGV** : clause de rétractation et case de renonciation (L221-25, L221-28), formulaire type, médiation, garanties légales, mentions sur le prix. Le vendeur doit être nommé « Prénom Nom EI ».
- **Registre des traitements** : propose de m'en rédiger un modèle simple (modèle CNIL), dans un dossier **hors du dépôt**.

Si je valide des modifications :
1. Modifie `src/features/legal/Legal.jsx`.
2. Si le texte des CGV change, mets à jour **à la fois** la mention « Version du … » et `TERMS_VERSION` dans `server/payment.js` (même date au format `AAAA-MM-JJ`), comme l'indique `DEPLOIEMENT.md`.
3. Lance `npm test` et `npm run build`, puis montre-moi le diff. Ne commite et ne pousse qu'après mon accord.

### Étape 6 : variables d'environnement sur Render
1. Dans Render → service `stagefinder` → **Environment**, renseigne avec les valeurs que **j'ai confirmées** :
   - `VITE_LEGAL_NAME` (ex. « Prénom Nom EI »), `VITE_LEGAL_ADDRESS`, `VITE_LEGAL_EMAIL`, `VITE_LEGAL_PHONE`, `VITE_LEGAL_SIRET` (14 chiffres), `VITE_LEGAL_MEDIATOR`, `VITE_LEGAL_HOST` ;
   - `VITE_LEGAL_VAT` si applicable ;
   - `VITE_TRACKING_PIXEL` selon ma décision de l'étape 5 ;
   - vérifie la présence de `VITE_GOOGLE_CLIENT_ID`, `ADMIN_PASSWORD` (long et unique), `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `BRAVE_SEARCH_API_KEY` et `GOOGLE_SITE_VERIFICATION`. S'il manque un secret, **c'est moi qui le colle**. `ANALYTICS_DATA_FILE` ne doit **pas** être défini.
2. `STRIPE_SECRET_KEY` sera mise à l'étape 7.
3. Avant d'enregistrer, montre-moi une capture des noms de variables (valeurs secrètes masquées). Ensuite, « Save, rebuild and deploy » **avec mon accord**.

### Étape 7 : Stripe en mode live
1. Dans le tableau de bord Stripe, lance **l'activation du compte** : type « entrepreneur individuel », SIRET, activité, URL du site, description du service, **informations publiques** (nom affiché, e-mail et téléphone du support, libellé sur le relevé bancaire). L'identité, la pièce d'identité et l'**IBAN** : **c'est moi**.
2. Avant de soumettre, montre-moi le récapitulatif et attends mon accord.
3. Active l'**envoi des reçus par e-mail** aux clients (Paramètres → E-mails clients), comme le demande `DEPLOIEMENT.md`.
4. Clés API **live** : je crée et copie moi-même la clé secrète, ou une clé restreinte `rk_live_…` avec les droits Checkout Sessions en lecture et écriture, puis je la colle dans Render sous `STRIPE_SECRET_KEY`. Tu ne l'affiches pas.
5. **Pas de webhook** à créer (voir la partie 1).
6. Redéploiement avec mon accord.

### Étape 8 : Google OAuth (validation pour `gmail.send`)
Suis `GOOGLE_SETUP.md`, section « Validation Google ».
1. **Search Console** : ajoute la propriété « Préfixe de l'URL » du site (onrender.com ou mon domaine), méthode « Balise HTML ». Je colle le code dans `GOOGLE_SITE_VERIFICATION` sur Render, on redéploie, puis tu cliques sur « Valider ».
2. **Google Cloud Console** → client OAuth Web : ajoute l'origine HTTPS exacte du site aux origines JavaScript autorisées. Vérifie que l'API Gmail est activée.
3. **Écran de consentement / Google Auth Platform** :
   - nom de l'application, logo (`LOGO_800X800.png`), e-mail d'assistance ;
   - page d'accueil `https://<site>/`, règles de confidentialité `https://<site>/confidentialite`, conditions `https://<site>/cgv` ;
   - domaine autorisé ;
   - scopes **uniquement** `openid`, `email`, `profile` et `https://www.googleapis.com/auth/gmail.send`. Retire `gmail.readonly` s'il est présent.
4. Passe l'application de « Test » à « En production » et prépare la **demande de validation** avec la justification en anglais de `GOOGLE_SETUP.md`. **La vidéo de démonstration, c'est moi qui l'enregistre.** Tu peux m'en écrire le script : connexion, écran de consentement, envoi d'une candidature vers **ma propre adresse**.
5. **Soumission uniquement avec mon accord.** Préviens-moi que la validation peut prendre du temps. Tant qu'elle n'est pas accordée, les utilisateurs verront un avertissement ou seront limités : il faut alors décider si on ouvre quand même.

### Étape 9 : nom de domaine (seulement si j'en veux un)
1. Compare 2 ou 3 registraires (prix la 1re année **et** au renouvellement). **J'achète moi-même.**
2. Dans Render, ajoute le domaine personnalisé et configure les DNS indiqués par Render, avec mon accord. Attends que le certificat HTTPS soit actif.
3. Mets ensuite à jour **partout** : origines OAuth, URLs de l'écran de consentement, Search Console (nouvelle propriété et nouveau `GOOGLE_SITE_VERIFICATION`), URL du site dans Stripe. Redéploie.

### Étape 10 : redéploiement et vérification finale
1. Vérifie que le dernier déploiement Render est « Live » et que les journaux affichent `Statistiques : Supabase`.
2. Ouvre `/mentions-legales`, `/cgv` et `/confidentialite` : **aucune** occurrence de « [à compléter avant l'ouverture] » ne doit rester. Fais une capture de chaque page.
3. Ouvre `/api/payment/config` : on doit voir `"configured":true,"mode":"live"`.
4. Fais un parcours complet sur ordinateur, puis en vue mobile : recherche, sélection, récapitulatif, cases à cocher, bouton de paiement. Vérifie que le message « commandes pas encore ouvertes » n'apparaît plus.
5. **Test réel (avec mon accord)** : une commande de 2,50 € (1 entreprise), que **je paie moi-même** sur la page Stripe.
   - Si le site le permet, le destinataire doit être **une adresse qui m'appartient**. Sinon, on **n'envoie pas** l'e-mail : on s'arrête après la vérification du paiement.
   - Vérifie le reçu Stripe, puis le paiement dans `/ADMIN` : je saisis moi-même le mot de passe administrateur.
   - Rembourse ensuite ce paiement depuis Stripe, avec mon accord.
6. `git status` doit être propre : aucun secret dans le dépôt.

### Après l'ouverture (rappels, pas d'action automatique)
Inscris dans le rapport :
- les déclarations de chiffre d'affaires URSSAF à la périodicité choisie, **même à 0 €** ;
- la cotisation foncière des entreprises (CFE) ;
- la tenue d'un livre des recettes ;
- l'obligation éventuelle d'un compte bancaire dédié ;
- le suivi des demandes RGPD et de rétractation reçues à l'e-mail de contact ;
- le renouvellement de l'adhésion au médiateur.
Chacun de ces points avec le lien officiel.

## 5. Checklist à tenir à jour (montre-la cochée à la fin de chaque étape)

- [ ] 0. État des lieux fait, URL du site notée
- [ ] 1. Micro-entreprise déclarée / SIRET obtenu et confirmé par moi
- [ ] 2. Régime de TVA déterminé, texte `VITE_LEGAL_VAT` validé (ou vide)
- [ ] 3. Médiateur choisi, adhésion payée par moi, texte `VITE_LEGAL_MEDIATOR` validé
- [ ] 4. Texte `VITE_LEGAL_HOST` validé, à partir de la source Render
- [ ] 5. Textes juridiques relus, écarts listés, modifications validées (+ `TERMS_VERSION` si les CGV changent), décision sur le pixel prise
- [ ] 6. Les 7 variables `VITE_LEGAL_*` obligatoires renseignées sur Render, autres variables vérifiées
- [ ] 7. Compte Stripe activé, reçus activés, clé live collée par moi
- [ ] 8. Domaine vérifié dans Search Console, écran de consentement complet, validation Google soumise (ou décision de reporter)
- [ ] 9. Domaine personnalisé (si demandé) configuré et répercuté partout
- [ ] 10. Redéployé ; pages juridiques sans placeholder ; `/api/payment/config` en live ; test réel fait et remboursé ; `git status` propre

## 6. Rapport final attendu

À la fin, donne-moi :
1. la checklist cochée, avec ce qui reste en attente et pourquoi (ex. « SIRET en cours », « validation Google en attente ») ;
2. les valeurs **publiques** publiées : nom, adresse, e-mail, téléphone, SIRET, médiateur, hébergeur, TVA. **Aucun secret** ;
3. la liste **« À faire vérifier par un professionnel »**, avec pour chaque point le lien vers la source officielle ;
4. les rappels de la partie « Après l'ouverture » ;
5. les fichiers modifiés et les commits faits, avec mon accord.

Commence par l'étape 0, puis demande-moi les informations de la partie 3.
