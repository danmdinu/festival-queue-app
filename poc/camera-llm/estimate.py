#!/usr/bin/env python3
"""POC: poză de la cameră -> LLM vizual -> lungime coadă (JSON) -> timp de așteptare (legea lui Little).

Utilizare:
  XAI_API_KEY=... python estimate.py images/*.jpg --out llm_readings.json
Provideri: xai (implicit), openai. Se pot adăuga alții în PROVIDERS.
"""
import argparse, base64, json, os, sys, time, urllib.request

PROMPT = """Ești modelul de analiză al unei camere de supraveghere la un festival de muzică.
Analizează imaginea și răspunde DOAR cu JSON valid, fără text în plus:
{
  "people_in_queue": <int, câte persoane stau la coada/aglomerația principală care așteaptă un serviciu; exclude personalul și trecătorii>,
  "people_range": [<int min>, <int max>],
  "queue_type": "<entry_scan|security|bar|toilets|cashless_topup|food|merch|other>",
  "servers_visible": <int, câte puncte de servire/benzi/angajați servesc activ>,
  "queue_shape": "<single_line|zigzag|swarm|multiple_lines>",
  "confidence": <float 0-1>,
  "occlusion_notes": "<scurt>",
  "lighting_notes": "<scurt>"
}"""

# Presupuneri: ritm de servire pe un punct de servire (persoane/minut)
SERVICE_RATE_PER_SERVER = {
    "entry_scan": 6.0,      # scanare bilet ~10 s/persoană pe bandă
    "security": 2.0,        # control de securitate ~30 s/persoană pe bandă
    "bar": 1.5,             # ~40 s/comandă pe barman
    "toilets": 0.4,         # ~2,5 min/persoană pe cabină
    "cashless_topup": 1.0,  # ~60 s/tranzacție pe ghișeu
    "food": 0.5,            # ~2 min/comandă pe fereastră
    "merch": 0.75,
    "other": 1.0,
}

def little_wait_minutes(L, queue_type, servers):
    lam = SERVICE_RATE_PER_SERVER.get(queue_type, 1.0) * max(1, servers)
    return L / lam, lam

def call_xai(img_b64, model, prompt=None):
    return _openai_compatible("https://api.x.ai/v1/chat/completions", os.environ["XAI_API_KEY"], model, img_b64, prompt)

def call_openai(img_b64, model, prompt=None):
    return _openai_compatible("https://api.openai.com/v1/chat/completions", os.environ["OPENAI_API_KEY"], model, img_b64, prompt)

def _openai_compatible(url, key, model, img_b64, prompt=None):
    body = {"model": model, "temperature": 0,
            "messages": [{"role": "user", "content": [
                {"type": "image_url", "image_url": {"url": f"data:image/jpeg;base64,{img_b64}", "detail": "high"}},
                {"type": "text", "text": prompt or PROMPT}]}]}
    req = urllib.request.Request(url, data=json.dumps(body).encode(),
                                 headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=180) as r:
        txt = json.load(r)["choices"][0]["message"]["content"]
    txt = txt.strip().strip("`")
    if txt.startswith("json"): txt = txt[4:]
    return json.loads(txt[txt.find("{"): txt.rfind("}") + 1])

FRONT_PROMPT = """Ești modelul de analiză al unei camere montate ÎN FAȚA cozii, la punctul de plată/scanare, orientată spre oameni.
Răspunde DOAR cu JSON valid:
{
  "visible_people_in_queue": <int, persoane din coada principală vizibile; exclude personalul și trecătorii>,
  "people_range": [<int>, <int>],
  "queue_end_visible": <true|false>,
  "queue_end_marker": "<textul semnului de distanță (ex. '10 m') până la care ajunge capătul cozii, 'beyond_<ultimul semn>' dacă trece de toate, sau 'unknown' dacă nu există semne>",
  "queue_end_distance_m": <număr sau null, distanța estimată în metri a capătului cozii față de punctul de servire>,
  "lanes": <int, câte șiruri paralele are coada>,
  "servers_visible": <int, puncte de servire active>,
  "queue_type": "<entry_scan|security|bar|toilets|cashless_topup|food|merch|other>",
  "occlusion_level": "<low|medium|high>",
  "confidence": <float 0-1>,
  "notes": "<scurt: ocluzie, semne inconsistente etc.>"
}"""

# presupunere: densitate tipică într-un șir simplu (persoane/metru)
DENSITY_PER_M_PER_LANE = 1.75

PROVIDERS = {"xai": (call_xai, "grok-4.3"), "openai": (call_openai, "gpt-4o")}

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("images", nargs="+")
    ap.add_argument("--provider", default="xai", choices=PROVIDERS)
    ap.add_argument("--model")
    ap.add_argument("--out", default="llm_readings.json")
    ap.add_argument("--mode", default="overhead", choices=["overhead", "front"],
                    help="overhead = vedere de sus/lateral (runda 1); front = cameră în fața cozii (runda 2)")
    a = ap.parse_args()
    fn, default_model = PROVIDERS[a.provider]
    model = a.model or default_model
    results = {}
    for p in a.images:
        b64 = base64.b64encode(open(p, "rb").read()).decode()
        t = time.time()
        try:
            r = fn(b64, model, FRONT_PROMPT if a.mode == "front" else PROMPT)
        except Exception as e:
            print(f"{p}: EROARE {e}", file=sys.stderr); continue
        r["latency_s"] = round(time.time() - t, 1)
        if a.mode == "front":
            L_count = r["visible_people_in_queue"]
            d = r.get("queue_end_distance_m")
            L_marker = round(d * DENSITY_PER_M_PER_LANE * max(1, r.get("lanes", 1))) if d else None
            r["L_direct_count"] = L_count
            r["L_marker_x_density"] = L_marker
            w, lam = little_wait_minutes(L_count, r["queue_type"], r.get("servers_visible", 1))
            r["wait_min_count"] = round(w, 1)
            r["wait_min_marker"] = round(L_marker / lam, 1) if L_marker else None
        else:
            w, lam = little_wait_minutes(r["people_in_queue"], r["queue_type"], r.get("servers_visible", 1))
            r["wait_min_little"] = round(w, 1)
        r["assumed_service_rate_per_min"] = lam
        r["model"] = f"{a.provider}:{model}"
        results[os.path.basename(p)] = r
        print(os.path.basename(p), json.dumps(r, ensure_ascii=False))
    json.dump(results, open(a.out, "w"), indent=2, ensure_ascii=False)

if __name__ == "__main__":
    main()
