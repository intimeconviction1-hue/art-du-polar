# L’Art du Polar

![La rue, la nuit](public/partage.jpg)

Des indices partout. Un seul point de vue.

Le site de David Castel sur les romans noirs, les films de procès et les vrais crimes.

- **L’intro** : on tombe des toits de Paris, les lettres du titre flottent en désordre dans la rue, puis s’alignent. Elles ne forment un mot que depuis un seul endroit.
- **Le tourniquet** : toutes les chroniques, rangées comme au kiosque de la gare.
- **L’affaire du jour** : un polar à deviner en cinq indices, un nouveau chaque jour.
- **La machine à titres** : 13 824 romans de gare que personne n’a osé écrire.
- **Le fichier** : 999 pistes de lecture, triées en 19 tiroirs.

## Ajouter une chronique

Tout est dans `src/data/articles.json`. Copier un bloc, changer le texte, garder un `n` plus grand que le dernier.
Pour la couverture, deux choix :

- une image : `public/couv/<slug>.webp` (560 × 718) et `<slug>-large.webp`, avec `"image": true` ;
- un dessin : `"scene": "nom"`, parmi ceux de `src/lib/scenes.js`.

Les énigmes sont dans `src/data/affaires.json`, les liens dans `src/data/fichier.json`.

## Lancer le site chez soi

```
npm install
npm run dev
```

La mise en ligne se fait toute seule à chaque envoi sur `main`, quand le dépôt est public.
Pour un nom de domaine à soi : `SITE=https://mondomaine.fr BASE=/ npm run build`.
