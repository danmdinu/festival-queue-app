# Runda 3: detector dedicat de persoane (YOLO) vs LLM vs numărare manuală

Data: 9 dec 2026 · Detector: Ultralytics 8.4 YOLO11n și YOLO11x (COCO, clasa „person”), CPU cu 8 nuclee, fără GPU · Script: `detect.py` · Zonele cozii: `roi.json` · Rezultate brute: `detector_counts.json` (conf 0,25) și `detector_counts_conf015.json` (conf 0,15) · Imagini adnotate: `images/det_*.jpg` (YOLO11x pe felii, conf 0,25; verde = în zona cozii, roșu = în afara ei, galben = zona cozii)

Metode:
- **simplu**: o singură inferență pe imagine (imgsz 1280)
- **felii**: inferență pe felii de 480 px suprapuse 25% (stil SAHI), plus o trecere pe toată imaginea; rezultatele se unesc cu NMS
- **ROI**: se numără doar persoanele al căror punct de referință (centrul corpului, spre picioare) cade în poligonul cozii din `roi.json`. Poligoanele le-am desenat o singură dată per imagine, cum s-ar face la montarea camerei.

## Rezultate per imagine (procentul = eroare față de numărarea manuală)

| Imagine | Manual | LLM (grok-4.3) | YOLO11x simplu | YOLO11x felii | YOLO11x felii+ROI | YOLO11x felii+ROI conf 0,15 | YOLO11n felii+ROI |
|---|---|---|---|---|---|---|---|
| a_intrare_zi | 35 | 32 (-9%) | 23 (-34%) | 27 (-23%) | 26 (-26%) | **30 (-14%)** | 27 (-23%) |
| b_bar_noapte | ~33 (±6) | 42 (+27%) | 30 (-9%) | 37 (+12%) | 28 (-15%) | **28 (-15%)** | 25 (-24%) |
| c_toalete_amurg | 19 | 23 (+21%) | 18 (-5%) | 25 (+32%) | 20 (+5%) | **20 (+5%)** | 19 (+0%) |
| d_cashless_topup | ~54 (±4) | 62 (+15%) | 38 (-30%) | 44 (-19%) | 33 (-39%) | **38 (-30%)** | 36 (-33%) |
| e_food_truck | 6 | 6 (+0%) | 20 (+233%) | 20 (+233%) | 6 (+0%) | **6 (+0%)** | 6 (+0%) |
| f_dens_ploaie_noapte | ~250–350 | 380 | 16 | 30 | 30 | **58** | 4 |
| front_a_bar_markere | ~20 pe culoar (capăt nevăzut) | 115 | 34 | 42 | 16 | **18** | 16 |
| front_b_fara_markere | ~30 (±3) | 32 (+7%) | 20 (-33%) | 26 (-13%) | 25 (-17%) | **27 (-10%)** | 22 (-27%) |
| front_c_intrare_markere | ~53 (±8) | 48 (-9%) | 27 (-49%) | 33 (-38%) | 26 (-51%) | **27 (-49%)** | 19 (-64%) |
| front_d_nivel_ochi | ~16 vizibili (restul ascunși) | 48 | 22 | 22 | 13 | **14** | 14 |

## Eroare medie absolută (MAE)

Pe cele **5 imagini cu adevăr de referință sigur** (a, c, d, e, front_b) și pe **7 imagini** (plus b și front_c, unde numărarea manuală are ±6–8):

| Metodă | MAE (5 sigure) | Bias (5) | MAE (7) | Bias (7) | Timp/imagine pe CPU |
|---|---|---|---|---|---|
| LLM grok-4.3 | **10,2%** | +6,8% | **12,5%** | +7,4% | ~12–16 s (API) |
| YOLO11n simplu | 64,9% | +23,2% | 59,2% | +3,7% | ~0,04 s |
| YOLO11n felii + ROI | 16,6% | −16,6% | 24,5% | −24,5% | ~0,2 s |
| YOLO11x simplu | 67,2% | +26,2% | 56,3% | +10,4% | ~0,5 s |
| YOLO11x simplu + ROI | 23,6% | −23,6% | 27,4% | −27,4% | ~0,5 s |
| YOLO11x felii | 63,9% | +42,0% | 52,8% | +26,4% | ~2,2 s |
| YOLO11x felii + ROI | 17,3% | −15,2% | 21,8% | −20,3% | ~2,2 s |
| **YOLO11x felii + ROI, conf 0,15** | **11,8%** | −9,7% | 17,6% | −16,1% | ~2,4 s |

Imaginile f, front_a și front_d nu intră în MAE, pentru că nu au un adevăr de referință numărabil.

## Stabilitatea LLM-ului (aceeași imagine, temperatura 0, 4 rulări)
- a_intrare_zi: 32, 32, 34, 38 (manual 35)
- d_cashless_topup: 62, 68, 52, 68 (manual ~54)
- c_toalete_amurg: 23, 24, 23, 22 (manual 19)

Detectorul dă **exact același număr** la fiecare rulare.

## Observații
- **Fără ROI, detectorul e inutilizabil**: numără trecătorii, personalul și publicul din fundal (food truck: 20 în loc de 6). Cu ROI, food truck iese exact 6, iar la intrare personalul de la scanare e exclus automat. Ideea cu „zona cozii desenată” se confirmă.
- **Detectorul subestimează sistematic** (bias −10…−16%): pierde oamenii parțial ascunși din spatele cozii (cashless −30%, intrare −14%). Pentru că eroarea are mereu același semn, se poate corecta cu un **factor de calibrare per cameră**. LLM-ul greșește în ambele direcții și variază de la o rulare la alta, deci nu se poate calibra la fel de bine.
- **Aglomerație densă (f, ploaie, noaptea): ambele eșuează.** YOLO găsește 30–58 din ~250–350, iar LLM-ul spune 380 fără ca cineva să poată verifica. Aici e nevoie de un model de crowd counting (hartă de densitate, de exemplu CSRNet/P2PNet). Nu l-am testat: nu există un pachet pip cu greutăți preantrenate care să se instaleze în ~5 min.
- **front_a**: cu ROI, YOLO dă 16–18 pe culoarul central (manual ~20), față de 115 la LLM. ROI-ul rezolvă exact problema „unde se termină coada”.
- **Nivelul ochilor (front_d)**: YOLO vede 13–14, cât se vede de fapt (~16). LLM-ul a ghicit 48.
- **Viteză**: YOLO11n rulează în ~0,2 s pe CPU, deci pe un Raspberry Pi sau Jetson, lângă cameră (offline-first, fără să trimiți imaginea, bine pentru GDPR). LLM-ul cere ~12–16 s per apel, rețea și trimiterea imaginii în cloud.

## Verdict
1. Pe numărul brut, pe imaginile cu adevăr sigur, LLM-ul a ieșit puțin mai bine (MAE 10,2%) decât cel mai bun detector (YOLO11x pe felii + ROI, conf 0,15: 11,8%). Pariul că „detectorul e mai precis” **nu s-a confirmat pe precizia brută**.
2. Detectorul câștigă însă la tot restul: e determinist, de ~5–60× mai rapid, rulează offline lângă cameră fără să trimită imagini, iar eroarea lui are mereu același semn (subestimare), deci se corectează cu un factor per cameră. LLM-ul variază cu până la ±16% între rulări și inventează oameni acolo unde nu-i vede (front_a: 115, front_d: 48).
3. ROI-ul e cea mai importantă îmbunătățire: fără el, ambele metode numără publicul din jur.
4. **Combinația recomandată pentru precizie maximă:** YOLO11x (sau 11n pe edge) pe felii, cu ROI desenat la montare și factor de calibrare per cameră, stabilit în prima oră cu numărări sau cronometrări manuale. Ritmul de servire vine din POS sau scanere. LLM-ul rămâne verificare periodică și alarmă de anomalie (de exemplu când detectorul și LLM-ul diferă cu peste 30%). Pentru zone foarte dense, model de crowd counting cu hartă de densitate.

Atenție: toate imaginile sunt generate cu AI, iar numărarea manuală pe cozile lungi are ±3–8 persoane. Cifrele de mai sus indică o direcție, nu o validare finală.
