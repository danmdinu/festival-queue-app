# Dashboard Organizator NIBIRU

Prototipul de operațiuni pentru o zi de festival: cozi, vânzări, siguranța culoarelor și planul pentru ziua următoare.

```bash
cd prototype
npm install
npm run dev
```

Build: `npm run build`.

Numerele sunt **Date demo simulate**. `Resetează` readuce datele de bază.

În header: statusul senzorilor (`8/8 camere active · POS sincronizat`), cu ora live. Dacă o cameră pică, pill-ul trece imediat pe avertizare.

**Cadre live** deschide un flux simulat (status, zonă ROI, număr în coadă). Nu sunt fotografii reale.

La final de zi: **Decizii final de zi · Acțiuni pentru ziua următoare**, cu bifă „Aplică pentru mâine” și brief descărcabil pentru Ziua 2.

**Nibi** stă sus pe dashboard, cu avatar și balon „Nibi spune:”. Sfaturile `Sfat acum`, `Val Main Stage` și `Plan mâine` se schimbă din datele live. Întrebările din card sau din sertar primesc răspuns la persoana întâi, fără API extern.
