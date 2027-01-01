import pistes from '../data/fichier.json';
export const GET = () => new Response(JSON.stringify(pistes), { headers: { 'Content-Type': 'application/json' } });
