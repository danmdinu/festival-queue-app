# Runda 2: cameră ÎN FAȚA cozii (la plată/scanare), orientată spre oameni

Data: 9 dec 2026 · Model: `xai:grok-4.3` · `python3 estimate.py --mode front images/front_*.jpg` · Răspunsuri brute: `llm_readings_front.json`

Imaginile sunt **generate cu AI**. Numărarea manuală am făcut-o uitându-mă la fiecare imagine, cu decupaje mărite. Unde capătul cozii nu se vede, numărarea manuală e o limită inferioară sau un interval, nu adevărul absolut.

## Rezultate

| Imagine | Intenționat | Numărare manuală | Capătul cozii (manual) | LLM: număr (interval) | LLM: marcaj / distanță | L din marcaj × densitate | Eroare număr | W din număr | W din marcaj | Note |
|---|---|---|---|---|---|---|---|---|---|---|
| front_a_bar_markere (sus 3,5 m, cu semne) | ~20 | **~20** pe culoarul central până la semnul „20 m” (+ un al doilea culoar cu ~10) | **nu se vede**: coada se contopește cu mulțimea după „20 m” | 115 (95–135) | „beyond_20m”, 35 m ghicit, 2 culoare | 122 | **+300–475%** | 76,7 min | 81,3 min | Generatorul a pus **două semne „20 m”**. LLM-ul a numărat tot publicul ca fiind la coadă. |
| front_b_fara_markere (sus 3,5 m, fără semne) | ~20 | **~30** (±3) | nu se vede, iese din cadru | 32 (interval 1–32 ‼️) | „unknown” | — | **+7%** | 5,3 min ⚠️ | — | Număr bun, dar tip greșit: `entry_scan` în loc de cashless. Cu λ cashless (1/min) ar fi fost ~32 min. |
| front_c_intrare_markere (sus 4 m, cu semne) | ~40 | **~53** (±8), coadă dublă | dincolo de ultimul semn („30 m”), iese din cadru | 48 (42–55) | „beyond_20 m”, distanță null | — | **−9%** | 8,0 min | — | Semne inconsistente (două „20 m”). LLM-ul a văzut dublura și n-a mai dat o distanță. |
| front_d_nivel_ochi (1,7 m) | ~20 | **~16** fețe distincte, restul ascunse | **imposibil de văzut** | 48 (40–55) | „unknown” | — | nemăsurabil (+200% față de ce se vede) | 32 min | — | Ocluzie totală după primii 3–4. LLM-ul **ghicește** lungimea cozii din mulțimea din fundal. Sunt fețe clar identificabile (GDPR). |

Ritmul de servire λ în runda 2 vine tot din presupunerile din runda 1 (scanare 6/min pe bandă, bar 1,5/min pe barman, cashless 1/min pe ghișeu). Densitatea pentru metoda cu marcaje: **1,75 persoane/m pe șir (presupunere, interval 1,5–2)**.

**Ce n-am testat:** măsurarea lui λ din două cadre la ~30 s distanță. Generatorul de imagini nu poate produce două cadre consistente ale aceleiași scene, deci testul cere video real (de exemplu cu un telefon, la hackathon).

## Comparație: runda 1 (sus/lateral, număr capete) vs runda 2 (în față + marcaje)

| Criteriu | Runda 1: sus / lateral | Runda 2: în fața cozii (+ marcaje) |
|---|---|---|
| Precizia numărării | Eroare medie ~14% (a–e). 0–9% pe șiruri clare, +15–27% pe aglomerație | Bună doar când coada e un șir clar (b: +7%, c: −9%). Eșec masiv când coada se contopește cu publicul (a: +300%+) sau la nivelul ochilor (d) |
| Precizia timpului de așteptare | Depinde de λ presupus. O eroare la numărul de puncte de servire (toalete: 0 cabine) a dat 57 min în loc de ~4 | Aceeași problemă, plus erori de tip de coadă (b: cashless citit ca scanare). Metoda cu marcaje n-a funcționat pe imagini generate |
| Poate măsura λ (ritmul de servire)? | Greu: punctul de servire e mic sau lateral | **Da, în principiu**: punctul de plată e chiar sub cameră și poți număra cine pleacă pe minut. Netestat aici (cere video real) |
| Robustețe la ocluzie / densitate | Medie: de sus se văd capetele, dar roiul de la bar e greu de delimitat | Slabă: de sus la 3,5–4 m e OK pentru primii ~20–30. La 1,7 m ocluzia e **mai rea decât ne așteptam**, se văd doar 3–4 persoane clar |
| Robustețe noapte / lumină | Slabă noaptea, cu lumini de scenă sau în ploaie (+27%) | Netestat noaptea. Camera îndreptată spre public riscă și contra-lumina de la scenă |
| Ce trebuie la montare | Cameră sus (4–6 m) lateral, o zonă desenată per cameră | Cameră sus (≥3,5 m) deasupra casei, **semne de distanță fizice, unice și lizibile**, calibrare culoar/benzi |
| Expunere GDPR | Mai mică: vezi capete și spate, fețele rar | **Mai mare**: fețe frontale, clar identificabile. Procesare obligatorie pe loc, fără stocare |
| Cost / complexitate | Mic: 1 cameră acoperă și coada, și zona din jur | Mic spre mediu: o cameră per punct de servire plus semne. Dar dă și λ, deci te scutește de integrarea cu POS |
| Potrivit pentru | Toalete, food court, zone largi, cozi în zigzag | Intrări, ghișee cashless, baruri cu culoar delimitat de garduri |

## Verdict
1. Camera din față plus marcaje **nu bate** numărarea capetelor de sus pe aceste imagini. Merge doar când coada e un culoar clar delimitat (b, c: eroare sub 10%). Când capătul cozii se pierde în mulțime, LLM-ul numără tot publicul (a: 115 în loc de ~20).
2. Metoda cu marcaje n-a putut fi testată cinstit, pentru că generatorul de imagini a pus semne duplicate („20 m” de două ori). Pe teren, semnele reale și unice sunt o condiție obligatorie, nu un detaliu.
3. La nivelul ochilor, ocluzia e chiar mai rea decât ne așteptam: se văd clar 3–4 oameni, iar LLM-ul inventează o lungime de ~48. Și sunt fețe în prim-plan, adică cea mai proastă variantă GDPR.
4. Avantajul real al camerei din față e că poate **măsura λ** (câți plătesc sau intră pe minut). Asta rezolvă cea mai mare problemă din runda 1, timpul de așteptare greșit din λ presupus.

## Recomandare pentru demo-ul de hackathon
**Hibrid:** camera **de sus / laterală** pentru lungimea cozii (runda 1, cu o zonă de interes desenată) și **ritmul de servire dintr-o sursă reală**, adică numărul de scanări sau plăți pe minut (POS/scanner simulat în demo, un buton „servit” apăsat de un coleg) sau o a doua cameră sus, deasupra casei, care numără doar plecările. În prompt intră configurarea per cameră: tipul cozii, numărul de puncte de servire și zona de interes, ca modelul să nu mai ghicească. Pe dashboard: interval plus nivel verde/galben/roșu. Fără cameră la nivelul ochilor.
