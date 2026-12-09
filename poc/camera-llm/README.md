# POC: cameră + LLM vizual pentru cozi

Întrebare: dintr-o poză de la camera de supraveghere, poate un LLM vizual să spună câți oameni stau la coadă și cât durează?

- `images/`: 6 imagini generate cu AI (intrare, bar noaptea, toalete, cashless, food truck, aglomerație în ploaie noaptea)
- `estimate.py`: trimite fiecare imagine la un LLM vizual (provider configurabil: `xai` implicit, `openai`) și primește JSON cu `people_in_queue`, `queue_type`, `servers_visible`, `confidence` și note despre ocluzie și lumină. Calculează așteptarea cu legea lui Little, W = L / λ.
- `llm_readings.json`: răspunsurile brute ale modelului
- `results.md`: tabelul de rezultate vs numărarea manuală, presupunerile și verdictul

Rulare:
```bash
export XAI_API_KEY=...        # sau OPENAI_API_KEY + --provider openai
python3 estimate.py images/*.jpg --out llm_readings.json
```
Fără dependențe externe (doar biblioteca standard Python).

GDPR: în producție, imaginea se procesează și se șterge imediat. Se trimite doar numărul (edge / fără stocare). Imaginile de aici sunt sintetice.
