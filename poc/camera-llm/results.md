# Rezultate POC: cameră + LLM vizual → lungime coadă → timp de așteptare

Data: 9 dec 2026 · Model: `xai:grok-4.3` (apel real prin API, temperatura 0, câte un apel per imagine, ~12–16 s latență) · Script: `estimate.py` · Răspunsuri brute: `llm_readings.json`

Imaginile sunt **generate cu AI** (unghi de cameră de supraveghere), nu poze reale. Numărul „intenționat” e cel din prompt. Imaginile generate nu îl respectă exact, așa că referința e **numărarea manuală**, făcută uitându-ne la fiecare imagine, cu decupaje mărite.

| Imagine | Intenționat | Numărare manuală | LLM (interval) | Eroare LLM vs manual | Așteptare estimată (W = L/λ) | Note |
|---|---|---|---|---|---|---|
| a_intrare_zi (scanare bilet, zi) | ~30 | **35** (±3, spatele cozii e parțial ocluzat) | 32 (28–36) | −9% | **5,3 min** (1 bandă × 6/min) | Caz ușor: șir clar, lumină bună. |
| b_bar_noapte (bar, lumini de scenă) | ~25 | **~33** (±6, doar zona de la bar; fundalul e nenumărabil) | 42 (35–50) | +27% | **9,3 min** (3 barmani × 1,5/min) | Roi, nu șir. LLM-ul a inclus și oameni din fundal. Unde se termină „coada”? |
| c_toalete_amurg (toalete, amurg) | ~15 | **19** | 23 (21–25) | +21% | 57,5 min ⚠️ → **~4,4 min** corectat | LLM-ul a raportat 0 puncte de servire (cabinele nu sunt oameni). Corectat cu ~13 cabine vizibile (presupunere). |
| d_cashless_topup (zigzag, zi) | ~40 | **~54** (±4) | 62 (55–70) | +15% | **31 min** (2 ghișee × 1/min) | Zigzag cu bariere, ocluzie medie. |
| e_food_truck (coadă scurtă) | 6 | **6** | 6 (6–6) | 0% | **12 min** (1 fereastră × 0,5/min) | Perfect. |
| f_dens_ploaie_noapte (securitate, ploaie, noapte) | ~80 | **~250–350** (nenumărabil individual; extrapolare din densitatea unui eșantion) | 380 (320–450) | ~+27% față de mijlocul intervalului (300) | **21 min** (9 benzi presupuse de LLM × 2/min) | Aici nu există adevăr de referință. Și numărul, și numărul de benzi sunt ghicite. |

**Eroare medie absolută** (a–e, fără f): ~14%. Pe cozile în șir, la lumină bună (a, e): 0–9%.

## Presupuneri (ritm de servire per punct de servire)
- Scanare bilet: 6 pers/min pe bandă (~10 s) — *presupunere*
- Control de securitate: 2 pers/min pe bandă (~30 s) — *presupunere*
- Bar: 1,5 comenzi/min pe barman (~40 s) — *presupunere*
- Toaletă: 0,4 pers/min pe cabină (~2,5 min) — *presupunere*
- Încărcare cashless: 1 tranzacție/min pe ghișeu — *presupunere*
- Food truck: 0,5 comenzi/min pe fereastră (~2 min) — *presupunere*

Numărul de puncte de servire îl citește tot LLM-ul din imagine (`servers_visible`). În producție, λ trebuie luat din POS sau din scanere (tranzacții/min reale), nu presupus.

## Verdict
**Ce a mers:** pe cozile în șir, la lumină bună, LLM-ul numără aproape corect (0–9% eroare), recunoaște singur tipul cozii și forma ei și dă un JSON curat în ~12 s per imagine, deci poate fi folosit direct de aplicație.
**Unde a eșuat:** în aglomerația densă, noaptea și în ploaie supraestimează sistematic (+15–27%), pentru că nu știe unde se termină coada și unde începe publicul. Ocluziile și luminile de scenă îi cresc incertitudinea, iar numărul de puncte de servire îl poate greși grav (0 cabine la toalete, adică o așteptare de 57 de minute în loc de ~4).
**Concluzie:** LLM-ul e bun ca senzor de **nivel** (gol / mediu / aglomerat / critic) și ca număr aproximativ, nu ca numărătoare exactă. Timpul de așteptare e credibil doar dacă λ vine din date reale (POS/scanere).
**Pasul următor pentru demo:** fixăm zona de interes (ROI) pe fiecare cameră, desenată o singură dată și trimisă în prompt, ca să excludem fundalul. Numărul de puncte de servire devine o configurare per cameră, nu o ghicire. Afișăm intervalul și un nivel (verde/galben/roșu), nu un singur număr. Pentru demo: o cameră de laptop sau un telefon îndreptat spre o „coadă” de colegi la hackathon, poză la 30 s, apoi dashboard.
