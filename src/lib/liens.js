const base = import.meta.env.BASE_URL.replace(/\/$/, '');
export const lien = (p = '/') => `${base}${p}`;
export const RUBRIQUES = {
  pretoire: 'Prétoire', nord: 'Grand Nord', france: 'France', europe: 'Europe', ailleurs: 'Ailleurs',
  ecrans: 'Écrans & scène', reel: 'Vrai crime', histoire: 'Histoire du polar',
};
export const resumer = (t, n = 155) => (t.length <= n ? t : `${t.slice(0, n - 1).replace(/\s+\S*$/, '').replace(/[\s,;:–-]+$/, '')}…`);
export const TIROIRS = {
  lois: 'Lois du polar', detectives: 'Détectives', enigmes: 'Énigmes & suspense', passions: 'Amour & famille', truands: 'Casses, mafias, escrocs',
  vrai: 'Vrais crimes', voyages: 'Polars du monde', epoque: 'Époque & société', lectures: 'Lectures criminelles', auteurs: 'Auteurs cultes', intrus: 'Polars par des intrus',
  livres: 'Livres à lire', pretoire: 'Prétoire', ecran: 'Cinéma noir', series: 'Séries & télé', podcasts: 'Podcasts', bd: 'Bande dessinée', scene: 'Théâtre', confreres: 'Confrères & revues',
};
export const dateFr = (d) => new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(d)).replace(/^1 /, '1er ');
