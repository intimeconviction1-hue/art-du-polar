import articles from '../data/articles.json';
import { lien } from '../lib/liens.js';
const x = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const GET = ({ site }) => new Response(`<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>L’Art du Polar</title><link>${new URL(lien('/'), site)}</link><language>fr</language><description>Romans noirs, films de procès et vrais crimes, par David Castel.</description>
${articles.map((a) => { const u = new URL(lien(`/collection/${a.slug}/`), site); return `<item><title>${x(a.titre)}</title><link>${u}</link><guid>${u}</guid><pubDate>${new Date(a.date).toUTCString()}</pubDate><description>${x(a.extrait)}</description></item>`; }).join('\n')}
</channel></rss>`, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
