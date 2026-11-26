# L'Affaire du Bureau Parisien

**Jeu d'objets cachés dans un bureau de détective parisien.**

La scène montre un bureau éclairé à la lampe, une fenêtre sur la ville et une bibliothèque chargée. Dix objets sont à retrouver en trois minutes, avec trois indices. Chaque objet possède une zone cliquable dessinée sur la scène. Le jeu fonctionne à la souris et au doigt.

Joue ici : [games.hylst.fr/affaire-bureau-parisien/](https://games.hylst.fr/affaire-bureau-parisien/)

![L'Affaire du Bureau Parisien](public/og-image.png)

## Fonctionnalités

- Dix objets à retrouver, chacun avec un indice textuel.
- Chrono de trois minutes et trois indices.
- Progression, objets trouvés et retour visuel à chaque découverte.
- Mode calibrage pour afficher les zones de recherche.
- Interface responsive, souris et tactile.
- Aucune donnée conservée, aucun compte.

## Technique

- React 19, TypeScript, Vite 7 et Tailwind CSS 4.
- Scène unique en WebP, zones en pourcentage de l'image.
- Build en un seul fichier `index.html`, image de scène copiée dans `dist/images/`.
- Aucune requête réseau pendant la partie, aucun cookie.

```bash
npm ci
npm run build
```

Le build sort dans `dist/` et se sert sous `/affaire-bureau-parisien/`.

## Images

La scène `public/images/scene-bg.webp` est convertie depuis le PNG d'origine (2,3 Mo à 271 Ko). Les neuf images `item-*.png` de l'archive n'étaient référencées par aucun composant et ont été retirées.

## Licence

AGPL-3.0-or-later. Voir `LICENSE`.

Jeu créé par Geoffroy Streit (Hylst) avec l'aide d'une IA.
