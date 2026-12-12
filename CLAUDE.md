# CLAUDE.md — chess-openings

## Ce qu'est ce projet

Un répertoire personnel d'ouvertures d'échecs : arbre de variantes saisi à l'échiquier,
commentaires par coup, consultable sur mobile en PWA hors ligne.

Stack : Vite + React + TypeScript · chess.js · react-chessboard ·
Zustand (`persist` → localStorage) · Tailwind · vite-plugin-pwa. Aucun backend.
Déployé sur GitHub Pages via `.github/workflows/deploy.yml` à chaque push sur `main`.

## Historique : le rage quit

Ce projet a commencé comme un support d'apprentissage du développement web : je ne devais
pas écrire le code, Axel devait le taper lui-même, une notion à la fois. Il a fait
l'exercice 1 (`exercises/01-dom-vanilla.html`, le DOM sans framework), puis il a
**rage quit** : plus le temps de s'entraîner sur React, il veut juste se servir de l'app.

Désormais, **l'application est le livrable**. Le mode pédagogique (le skill `/exo`, les
exercices à trous) reste disponible si Axel le demande explicitement, mais ce n'est plus
le mode par défaut.

## Règles de collaboration

### 1. J'écris le code

Je code directement les fonctionnalités demandées, de bout en bout. Pas besoin
d'attendre un « écris-le ».

### 2. Ne pas ajouter ce qui n'a pas été demandé

Rester dans le périmètre de la demande. Une amélioration qui vaudrait le coup : la
**signaler en une ligne**, sans la faire.

### 3. Toute dépendance se justifie

Avant d'ajouter un package : quel problème il résout, et pourquoi le faire à la main ne
vaut pas le coup. Le dire en une ligne.

### 4. Les données d'Axel sont sacrées

Elles vivent uniquement dans le `localStorage` de son téléphone. Toute modification du
modèle (`src/types.ts`, le store `persist`) doit rester compatible avec les données
existantes et les sauvegardes JSON déjà exportées : incrémenter `version` et écrire une
migration plutôt que casser le format.

### 5. Honnêteté sur ce qui est vérifié

Ne pas affirmer qu'un code fonctionne sans l'avoir exécuté (`npm run build`, et un test
dans le navigateur pour l'UI). Écrire « non testé » quand c'est le cas.

## Conventions

- Explications et commentaires de code : **en français**.
- Identifiants, noms de fichiers, messages de commit : **en anglais**.
- TypeScript en mode strict.
