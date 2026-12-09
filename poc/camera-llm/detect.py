#!/usr/bin/env python3
"""Runda 3: detector dedicat de persoane (YOLO) vs LLM vs numărare manuală.

Moduri: plain (o singură inferență), tiled (stil SAHI: felii suprapuse + NMS), ROI (doar în zona cozii din roi.json).
Utilizare: python detect.py images/*.jpg --models yolo11n.pt yolo11x.pt --out detector_counts.json
"""
import argparse, json, os, time
import numpy as np, torch, torchvision
from PIL import Image, ImageDraw
from matplotlib.path import Path as MplPath
from ultralytics import YOLO

def detect_plain(model, img, conf, imgsz=1280):
    r = model.predict(img, conf=conf, classes=[0], imgsz=imgsz, verbose=False)[0]
    return r.boxes.xyxy.cpu().numpy(), r.boxes.conf.cpu().numpy()

def detect_tiled(model, img, conf, tile=480, overlap=0.25, iou=0.5):
    W, H = img.size
    step = int(tile * (1 - overlap))
    boxes, scores = [], []
    xs = list(range(0, max(1, W - tile) + 1, step)) + [max(0, W - tile)]
    ys = list(range(0, max(1, H - tile) + 1, step)) + [max(0, H - tile)]
    for y in sorted(set(ys)):
        for x in sorted(set(xs)):
            crop = img.crop((x, y, x + tile, y + tile))
            r = model.predict(crop, conf=conf, classes=[0], imgsz=640, verbose=False)[0]
            b = r.boxes.xyxy.cpu().numpy()
            if len(b):
                b[:, [0, 2]] += x; b[:, [1, 3]] += y
                boxes.append(b); scores.append(r.boxes.conf.cpu().numpy())
    # + o trecere pe toată imaginea, pentru oamenii mari tăiați de felii
    b, s = detect_plain(model, img, conf)
    boxes.append(b); scores.append(s)
    B = np.concatenate(boxes) if boxes else np.zeros((0, 4)); S = np.concatenate(scores) if scores else np.zeros(0)
    if not len(B):
        return B, S
    keep = torchvision.ops.nms(torch.tensor(B), torch.tensor(S), iou).numpy()
    B, S = B[keep], S[keep]
    # elimină cutiile conținute aproape complet în alta (fragmente de la marginea feliilor)
    keep2 = []
    for i, bi in enumerate(B):
        ai = (bi[2]-bi[0])*(bi[3]-bi[1]); contained = False
        for j, bj in enumerate(B):
            if i == j: continue
            ix = max(0, min(bi[2], bj[2]) - max(bi[0], bj[0])); iy = max(0, min(bi[3], bj[3]) - max(bi[1], bj[1]))
            aj = (bj[2]-bj[0])*(bj[3]-bj[1])
            if aj > ai and ix*iy > 0.8*ai: contained = True; break
        if not contained: keep2.append(i)
    return B[keep2], S[keep2]

def in_roi(boxes, poly):
    if poly is None or not len(boxes): return np.ones(len(boxes), bool)
    path = MplPath(poly)
    # punctul de referință: centrul cutiei pe orizontală, la 70% pe verticală (corp/picioare)
    pts = np.stack([(boxes[:, 0] + boxes[:, 2]) / 2, boxes[:, 1] + 0.7 * (boxes[:, 3] - boxes[:, 1])], 1)
    return path.contains_points(pts)

def annotate(img, boxes, mask, poly, title, out):
    im = img.copy(); d = ImageDraw.Draw(im)
    if poly: d.polygon([tuple(p) for p in poly], outline=(255, 255, 0), width=3)
    for b, m in zip(boxes, mask):
        d.rectangle(b.tolist(), outline=(0, 255, 0) if m else (255, 0, 0), width=2)
    d.rectangle((0, 0, 900, 34), fill=(0, 0, 0)); d.text((8, 8), title, fill=(255, 255, 255))
    im.save(out, quality=88)

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("images", nargs="+")
    ap.add_argument("--models", nargs="+", default=["yolo11n.pt", "yolo11x.pt"])
    ap.add_argument("--conf", type=float, default=0.25)
    ap.add_argument("--roi", default="roi.json")
    ap.add_argument("--out", default="detector_counts.json")
    ap.add_argument("--annotate-model", default="yolo11x.pt")
    a = ap.parse_args()
    rois = json.load(open(a.roi)) if os.path.exists(a.roi) else {}
    res = {}
    for mname in a.models:
        model = YOLO(mname)
        for p in a.images:
            name = os.path.basename(p); img = Image.open(p).convert("RGB"); poly = rois.get(name)
            t = time.time(); bp, _ = detect_plain(model, img, a.conf); tp = time.time() - t
            t = time.time(); bt, _ = detect_tiled(model, img, a.conf); tt = time.time() - t
            mt = in_roi(bt, poly); mp = in_roi(bp, poly)
            r = res.setdefault(name, {})
            r[mname] = {"plain": int(len(bp)), "plain_roi": int(mp.sum()), "tiled": int(len(bt)), "tiled_roi": int(mt.sum()),
                        "sec_plain": round(tp, 2), "sec_tiled": round(tt, 2)}
            print(name, mname, r[mname], flush=True)
            if mname == a.annotate_model:
                annotate(img, bt, mt, poly, f"{mname} tiled: total {len(bt)} | in ROI (verde) {int(mt.sum())}",
                         os.path.join(os.path.dirname(p), "det_" + name))
    json.dump(res, open(a.out, "w"), indent=2)

if __name__ == "__main__":
    main()
