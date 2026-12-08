"""Mengirim setiap pertanyaan pada pertanyaan.csv ke chatbot (POST /api/chat) dan menyimpan jawabannya ke jawaban.csv.

Prasyarat: back-end berjalan di lokal dan workflow n8n aktif.
Variabel lingkungan (opsional): CHAT_URL (default http://localhost:5000/api/chat), JEDA_DETIK (default 3).
"""
import csv
import os
import sys
import time

import requests

CHAT_URL = os.getenv("CHAT_URL", "http://localhost:5000/api/chat")
JEDA = float(os.getenv("JEDA_DETIK", "3"))
# memori percakapan n8n bertahan selama n8n hidup, jadi tiap pengumpulan jawaban pakai awalan sesi baru
SESI = time.strftime("%Y%m%d%H%M%S")
# RAGAS_DIR (opsional) menunjuk folder set pengujian lain yang berisi pertanyaan.csv, misalnya data
HERE = os.path.abspath(os.getenv("RAGAS_DIR") or os.path.dirname(os.path.abspath(__file__)))


def tanya(pertanyaan, session_id):
    mulai = time.time()
    for percobaan in range(1, 4):
        try:
            res = requests.post(CHAT_URL, json={"message": pertanyaan, "sessionId": session_id}, timeout=60)
            if res.status_code == 200:
                data = res.json().get("data") or {}
                return {
                    "jawaban": (data.get("reply") or "").strip(),
                    "diblokir": data.get("blocked") or "",
                    "fallback": "ya" if data.get("fallback") else "",
                    "sumber": ";".join(data.get("sumber") or []),
                    "galat": "",
                    "detik": round(time.time() - mulai, 2),
                }
            galat = "HTTP %s: %s" % (res.status_code, res.text[:200])
        except requests.RequestException as e:
            galat = str(e)[:200]
        time.sleep(3 * percobaan)
    return {"jawaban": "", "diblokir": "", "fallback": "", "sumber": "", "galat": galat, "detik": round(time.time() - mulai, 2)}


def main():
    with open(os.path.join(HERE, "pertanyaan.csv"), encoding="utf-8-sig", newline="") as f:
        baris = list(csv.DictReader(f))
    hasil = []
    for i, b in enumerate(baris, start=1):
        r = tanya(b["pertanyaan"], "ragas-%s-%s" % (SESI, b["id"]))
        print("[%d/%d] %s (%.1f dtk) %s" % (i, len(baris), b["id"], r["detik"], r["jawaban"][:70].replace("\n", " ") or r["galat"]))
        hasil.append({"id": b["id"], "kategori": b["kategori"], "pertanyaan": b["pertanyaan"], **r})
        time.sleep(JEDA)
    kolom = ["id", "kategori", "pertanyaan", "jawaban", "diblokir", "fallback", "sumber", "galat", "detik"]
    with open(os.path.join(HERE, "jawaban.csv"), "w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=kolom)
        w.writeheader()
        w.writerows(hasil)
    gagal = [h["id"] for h in hasil if not h["jawaban"]]
    print("Selesai. Jawaban tersimpan di jawaban.csv. Gagal: %s" % (", ".join(gagal) if gagal else "tidak ada"))
    if gagal:
        sys.exit(1)


if __name__ == "__main__":
    main()
