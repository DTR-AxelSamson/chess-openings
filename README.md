# chess-openings

Application pour stocker les variantes des ouvertures d'échecs que je joue.
PWA installable, fonctionne hors ligne, sans serveur : les données restent sur l'appareil.

## Fonctionnalités

- Plusieurs répertoires (avec les blancs / avec les noirs), échiquier orienté en conséquence.
- Saisie des coups à l'échiquier (glisser-déposer ou toucher la pièce puis la case).
- Arbre de variantes : ligne principale + variantes, « passer en ligne principale », suppression d'une branche.
- Un commentaire par coup.
- Flèches sur l'échiquier indiquant les suites déjà enregistrées.
- Export d'un répertoire en **PGN** (variantes et commentaires inclus, importable dans Lichess / ChessBase).
- Sauvegarde complète en **JSON** et réimport.

## Stockage

Les données sont dans le `localStorage` du navigateur de l'appareil. Rien n'est envoyé nulle part.
Penser à exporter régulièrement (bouton « Exporter » sur l'accueil) : effacer les données du
navigateur ou désinstaller l'app supprime le répertoire.

## Développement

```sh
npm install
npm run dev      # serveur de dev
npm run build    # build de production dans dist/
npm run preview  # sert dist/ (pour tester la PWA / le hors-ligne)
```

## Déploiement

Le workflow `.github/workflows/deploy.yml` publie l'app sur GitHub Pages à chaque push sur `main`
(à activer une fois : Settings → Pages → Source : **GitHub Actions**).
URL : https://dtr-axelsamson.github.io/chess-openings/
