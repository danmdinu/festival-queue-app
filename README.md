# Festival Queue App

Aplicație care reduce timpul petrecut la cozi în festivaluri de muzică mari (10.000–100.000 participanți/zi): intrare, baruri și food court, toalete, încărcare cashless, merchandise, shuttle, vestiare/lockere.

Constrângeri de bază: semnal mobil slab sau absent, vârfuri bruște de trafic, baterii descărcate, participanți obosiți care nu citesc instrucțiuni lungi.

## Etape

1. Cercetare și definirea problemei ✅ (în revizie)
2. Prototip clicabil și validare cu utilizatori
3. Design și arhitectură (offline-first, scalare la vârfuri, sincronizare)
4. Construcție MVP
5. Plan de pilot și lansare

## Reguli

- Nu se scrie cod de producție până când prototipul nu e validat de utilizatori.
- Nicio funcționalitate nu ajunge în MVP fără aprobarea QA; Securitate & GDPR are drept de veto.
- Fiecare decizie importantă vine cu motivul și alternativa respinsă (vezi `docs/decisions.md`).
- Prioritate: ce se poate testa la un festival real în maximum 6 luni.

## Structură

- `docs/` – cercetare, decizii, scenarii de test
- `prototype/` – prototipul clicabil (Etapa 2): demo NIBIRU cozi și venit (`npm install && npm run dev` în `prototype/`)
- `tech-poc/` – prototipul tehnic SlowNib pentru juriu (HACKSTAGE.AI): YOLO11x, ROI, legea lui Little (`npm install && npm run dev` în `tech-poc/`)
- `mobile/`, `backend/` – rezervate pentru MVP (Etapa 4)
