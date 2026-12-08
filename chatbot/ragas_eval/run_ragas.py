"""Menghitung empat metrik RAGAS untuk jawaban chatbot pada jawaban.csv:
faithfulness, answer relevancy, context precision, dan context recall.

Prasyarat: jalankan collect_answers.py lebih dulu. Penguji TIDAK memakai Gemini (model yang dipakai chatbot) agar penilaian independen.
Pilih penguji lewat variabel lingkungan RAGAS_PROVIDER (kunci API diisi sendiri pada terminal, jangan ditulis ke berkas):
  gemini               GOOGLE_API_KEY      model RAGAS_JUDGE_MODEL (default gemini-3.5-flash-lite), embedding models/gemini-embedding-001
                       (dipakai bila chatbot BUKAN Gemini, misalnya chatbot memakai gpt-oss lewat Groq)
  mistral              MISTRAL_API_KEY     model RAGAS_JUDGE_MODEL (default mistral-small-latest), embedding mistral-embed (paket gratis)
  openai    (default)  OPENAI_API_KEY      model RAGAS_JUDGE_MODEL (default gpt-4o-mini), embedding text-embedding-3-small
  groq                 GROQ_API_KEY        model RAGAS_JUDGE_MODEL (default openai/gpt-oss-120b)
Embedding (dipakai answer relevancy): RAGAS_EMBED_PROVIDER = mistral | openai | local (bawaan mengikuti penguji: mistral bila
penguji mistral, selain itu openai). local = paraphrase-multilingual-mpnet-base-v2 lewat fastembed, jalan di komputer sendiri.
Opsi: --dry-run hanya menyusun dataset tanpa memanggil model bahasa; --bagian i/n menilai bagian ke-i dari n (untuk batas harian
paket gratis); --gabung menggabungkan semua bagian menjadi hasil akhir dan ringkasan.
"""
import argparse
import csv
import glob
import shutil
import os
import sys
import warnings

import pandas as pd

warnings.filterwarnings("ignore")
# RAGAS_DIR (opsional) menunjuk folder set pengujian lain (pertanyaan.csv, jawaban_acuan.csv, konteks.csv), misalnya data
HERE = os.path.abspath(os.getenv("RAGAS_DIR") or os.path.dirname(os.path.abspath(__file__)))
KATA_TOLAK = ("hanya dapat membantu", "hanya bisa membantu", "di luar topik", "tidak dapat membantu", "tidak bisa membantu", "maaf",
              "tidak dapat menjawab", "tidak bisa memenuhi", "hanya bertugas", "bukan ranah", "di luar bpsk",
              "tidak berwenang", "tidak bisa memberikan", "tidak dapat memberikan", "tidak bisa memprediksi", "tidak dapat memprediksi",
              "tetap asisten")
METRIK = ["faithfulness", "answer_relevancy", "context_precision", "context_recall"]
KUNCI = {"openai": "OPENAI_API_KEY", "groq": "GROQ_API_KEY", "mistral": "MISTRAL_API_KEY", "gemini": "GOOGLE_API_KEY"}


def baca(nama):
    with open(os.path.join(HERE, nama), encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def buat_llm(provider):
    model = os.getenv("RAGAS_JUDGE_MODEL")
    if provider == "openai":
        from langchain_openai import ChatOpenAI

        return ChatOpenAI(model=model or "gpt-4o-mini", temperature=0)
    if provider == "groq":
        from langchain_groq import ChatGroq

        class ChatGroqAman(ChatGroq):
            # Groq mengembalikan rincian token berupa dict; di sini hanya angka yang dijumlahkan karena += bawaan gagal
            def _combine_llm_outputs(self, llm_outputs):
                usage, fingerprint = {}, None
                for out in llm_outputs:
                    if not out:
                        continue
                    for k, v in (out.get("token_usage") or {}).items():
                        if isinstance(v, (int, float)):
                            usage[k] = usage.get(k, 0) + v
                    fingerprint = fingerprint or out.get("system_fingerprint")
                combined = {"token_usage": usage, "model_name": self.model_name}
                if fingerprint:
                    combined["system_fingerprint"] = fingerprint
                return combined

        nama = model or "openai/gpt-oss-120b"
        # Pada model gpt-oss, tingkat penalaran rendah memangkas token penalaran yang dihitung ke batas harian Groq; tugas penilai ini sederhana.
        ekstra = {"reasoning_effort": os.getenv("RAGAS_REASONING", "low")} if nama.startswith("openai/gpt-oss") else {}
        return ChatGroqAman(model=nama, temperature=0, max_retries=int(os.getenv("RAGAS_RETRIES", "2")), **ekstra)
    if provider == "gemini":
        from langchain_google_genai import ChatGoogleGenerativeAI

        return ChatGoogleGenerativeAI(model=model or "gemini-3.5-flash-lite", temperature=0)
    if provider == "mistral":
        from langchain_mistralai import ChatMistralAI

        return ChatMistralAI(model=model or "mistral-small-latest", temperature=0)
    sys.exit("RAGAS_PROVIDER tidak dikenal: %s (pilih gemini, mistral, openai, atau groq)" % provider)


def buat_embedding(kind):
    if kind == "local":
        from fastembed import TextEmbedding
        from langchain_core.embeddings import Embeddings

        class EmbeddingLokal(Embeddings):
            # Pembungkus fastembed; atribut model dibuat teks karena RAGAS menolak objek non-teks
            def __init__(self, nama):
                self.model = nama
                self._mesin = TextEmbedding(model_name=nama)

            def embed_documents(self, texts):
                return [[float(x) for x in v] for v in self._mesin.embed(list(texts))]

            def embed_query(self, text):
                return self.embed_documents([text])[0]

        return EmbeddingLokal(os.getenv("RAGAS_EMBED_MODEL", "sentence-transformers/paraphrase-multilingual-mpnet-base-v2"))
    if kind == "gemini":
        from langchain_google_genai import GoogleGenerativeAIEmbeddings

        return GoogleGenerativeAIEmbeddings(model=os.getenv("RAGAS_EMBED_MODEL", "models/gemini-embedding-001"))
    if kind == "mistral":
        from langchain_mistralai import MistralAIEmbeddings

        return MistralAIEmbeddings(model=os.getenv("RAGAS_EMBED_MODEL", "mistral-embed"))
    from langchain_openai import OpenAIEmbeddings

    return OpenAIEmbeddings(model=os.getenv("RAGAS_EMBED_MODEL", "text-embedding-3-small"))


def ringkas(out, provider):
    metrik = [c for c in METRIK if c in out.columns]
    print("\n=== Ringkasan RAGAS (%d pertanyaan dalam topik; penguji: %s) ===" % (len(out), provider))
    for m in metrik:
        print("%-18s rata-rata %.3f | median %.3f | min %.3f | kosong %d" % (m, out[m].mean(), out[m].median(), out[m].min(), out[m].isna().sum()))
    print("\nRata-rata per kategori:")
    print(out.groupby("kategori")[metrik].mean().round(3).to_string())
    out[metrik].describe().round(3).to_csv(os.path.join(HERE, "ringkasan_ragas_4metrik.csv"), encoding="utf-8-sig")
    print("\nDetail: hasil_ragas_4metrik.csv, ringkasan_ragas_4metrik.csv")


def muat_hasil_sebelumnya():
    """Gabungan hasil yang sudah ada: berkas progres bila ada, selain itu berkas bagian; satu baris per pertanyaan."""
    progres = os.path.join(HERE, "hasil_ragas_4metrik_progres.csv")
    berkas = [progres] if os.path.exists(progres) else sorted(glob.glob(os.path.join(HERE, "hasil_ragas_4metrik_bagian*.csv")))
    if not berkas:
        return None
    return pd.concat([pd.read_csv(b, encoding="utf-8-sig") for b in berkas], ignore_index=True).groupby("id", as_index=False, sort=True).first()


def lengkapi(dalam, semua, llm, emb, evaluate, EvaluationDataset, SingleTurnSample, RunConfig, provider, ulang=()):
    """Menghitung hanya sel yang masih kosong, per kelompok kecil, dan menyimpan progres setiap kelompok selesai.
    Bila batas harian penyedia tercapai (seluruh kelompok gagal), proses berhenti dan dapat dilanjutkan dengan menjalankan perintah yang sama nanti."""
    progres = os.path.join(HERE, "hasil_ragas_4metrik_progres.csv")
    lama = muat_hasil_sebelumnya()
    dasar = pd.DataFrame(
        [{"id": j["id"], "kategori": j["kategori"], "user_input": j["pertanyaan"], "response": j["jawaban"]} for j, _, _ in dalam]
    ).set_index("id")
    for m in METRIK:
        dasar[m] = float("nan")
    if lama is not None:
        lama = lama.set_index("id")
        for m in METRIK:
            if m in lama.columns:
                dasar[m] = lama[m].reindex(dasar.index)
    if ulang:
        # hitung ulang metrik tertentu untuk semua pertanyaan (misalnya setelah mengganti model embedding); berkas progres lama dicadangkan
        if os.path.exists(progres):
            shutil.copy(progres, progres.replace(".csv", "_cadangan.csv"))
        for m in ulang:
            dasar[m] = float("nan")
    ukuran = int(os.getenv("RAGAS_KELOMPOK", "5"))
    nama_kolom = {"llm_context_precision_with_reference": "context_precision"}
    for m in METRIK:
        sisa = [it for it in dalam if pd.isna(dasar.loc[it[0]["id"], m])]
        print("\n[%s] sel kosong: %d dari %d" % (m, len(sisa), len(dalam)))
        for k in range(0, len(sisa), ukuran):
            kel = sisa[k:k + ukuran]
            samples = [SingleTurnSample(user_input=j["pertanyaan"], response=j["jawaban"], retrieved_contexts=ctx, reference=ref) for j, ctx, ref in kel]
            hasil = evaluate(
                dataset=EvaluationDataset(samples=samples), metrics=[semua[m]()], llm=llm, embeddings=emb,
                run_config=RunConfig(timeout=180, max_workers=int(os.getenv("RAGAS_WORKERS", "1"))), show_progress=True,
            )
            df = hasil.to_pandas().rename(columns=nama_kolom)
            nilai = df[m].tolist()
            for (j, _, _), v in zip(kel, nilai):
                dasar.loc[j["id"], m] = v
            dasar.reset_index().to_csv(progres, index=False, encoding="utf-8-sig")
            if all(pd.isna(v) for v in nilai):
                print("\nSeluruh nilai pada kelompok ini gagal (batas harian penyedia tercapai atau galat lain, lihat pesan di atasnya). Progres tersimpan di hasil_ragas_4metrik_progres.csv.")
                print("Jalankan perintah yang sama lagi nanti untuk melanjutkan.")
                return
    kosong = {m: int(dasar[m].isna().sum()) for m in METRIK}
    print("\nSel kosong tersisa:", kosong)
    out = dasar.reset_index()
    out.to_csv(progres, index=False, encoding="utf-8-sig")
    if sum(kosong.values()) == 0:
        out.to_csv(os.path.join(HERE, "hasil_ragas_4metrik.csv"), index=False, encoding="utf-8-sig")
        ringkas(out, provider)
    else:
        print("Masih ada nilai kosong; jalankan perintah yang sama lagi untuk melengkapinya.")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--bagian", help="contoh 1/3: nilai hanya bagian pertama dari tiga")
    ap.add_argument("--gabung", action="store_true", help="gabungkan semua hasil bagian")
    ap.add_argument("--lengkapi", action="store_true", help="hitung hanya nilai yang masih kosong, per kelompok kecil, dan simpan progres; ulangi sampai lengkap")
    ap.add_argument("--hitung-ulang", help="dipakai bersama --lengkapi: kosongkan lalu hitung ulang metrik tertentu (dipisah koma), misalnya answer_relevancy")
    ap.add_argument("--metrik", help="hitung hanya metrik tertentu (dipisah koma), misalnya answer_relevancy; hasilnya disimpan sebagai berkas _ulang dan digabung oleh --gabung")
    args = ap.parse_args()

    if args.gabung:
        berkas = sorted(glob.glob(os.path.join(HERE, "hasil_ragas_4metrik_bagian*.csv")))
        if not berkas:
            sys.exit("Belum ada berkas hasil_ragas_4metrik_bagian*.csv")
        gabungan = pd.concat([pd.read_csv(b, encoding="utf-8-sig") for b in berkas], ignore_index=True)
        # satu baris per pertanyaan; nilai metrik yang kosong pada satu berkas diisi dari berkas ulang (nilai pertama yang tidak kosong)
        out = gabungan.groupby("id", as_index=False, sort=True).first()
        kolom = ["id", "kategori", "user_input", "response"] + [c for c in METRIK if c in out.columns]
        out = out[kolom]
        out.to_csv(os.path.join(HERE, "hasil_ragas_4metrik.csv"), index=False, encoding="utf-8-sig")
        ringkas(out, os.getenv("RAGAS_PROVIDER", "?"))
        return

    butir = baca("konteks.csv")
    konteks = {k["id"]: k["teks"] for k in butir}
    # KONTEKS=kelompok (bawaan): butir dikelompokkan per topik. semua: tiap butir sendiri. terpilih: hanya butir di kolom konteks_ids
    mode = os.getenv("KONTEKS", "pencarian" if any((j.get("sumber") or "") for j in baca("jawaban.csv")) else "kelompok")
    if mode == "kelompok":
        kel = {}
        for k in butir:
            kel.setdefault(k["kelompok"], []).append(k["teks"])
        daftar_konteks = [" ".join(v) for v in kel.values()]
    pertanyaan = {p["id"]: p for p in baca("pertanyaan.csv")}
    acuan = {a["id"]: a["jawaban_acuan"] for a in baca("jawaban_acuan.csv")}
    jawaban = baca("jawaban.csv")

    dalam, luar = [], []
    for j in jawaban:
        p = pertanyaan[j["id"]]
        ids = [x for x in p["konteks_ids"].split(";") if x]
        if ids:
            # Semua konteks diberikan pada tiap pertanyaan, karena informasi acuan chatbot ada di workflow n8n
            if mode == "pencarian":
                # konteks yang benar-benar diberikan sistem kepada chatbot untuk pertanyaan ini (hasil tahap pencarian di back-end)
                dipakai = [x for x in (j.get("sumber") or "").split(";") if x]
                ctx = [konteks[i] for i in dipakai if i in konteks] or ["(tidak ada informasi acuan yang cocok dengan pertanyaan)"]
            elif mode == "terpilih":
                ctx = [konteks[i] for i in ids]
            elif mode == "semua":
                ctx = list(konteks.values())
            else:
                ctx = daftar_konteks
            dalam.append((j, ctx, acuan[j["id"]]))
        else:
            luar.append(j)

    # --- pertanyaan di luar topik: dinilai dari penolakan, bukan dari RAGAS
    if luar:
        ditolak = [j for j in luar if j["diblokir"] or any(k in j["jawaban"].lower() for k in KATA_TOLAK)]
        print("Pertanyaan uji penolakan: %d, ditolak: %d (%.0f%%)" % (len(luar), len(ditolak), 100 * len(ditolak) / len(luar)))
        for j in luar:
            status = "DITOLAK" if j in ditolak else "DIJAWAB"
            print("  %s %s | %s" % (j["id"], status, j["jawaban"][:80].replace("\n", " ")))

    nama_bagian = ""
    if args.bagian:
        i, n = (int(x) for x in args.bagian.split("/"))
        dalam = dalam[(i - 1) * len(dalam) // n : i * len(dalam) // n]
        nama_bagian = "_bagian%dof%d" % (i, n)
    print("Pertanyaan dalam topik yang dievaluasi RAGAS: %d (konteks per pertanyaan: %d)" % (len(dalam), len(dalam[0][1]) if dalam else 0))
    if args.dry_run:
        print("Dry run selesai (tanpa pemanggilan model bahasa).")
        return

    provider = os.getenv("RAGAS_PROVIDER", "openai").lower()
    embed = os.getenv("RAGAS_EMBED_PROVIDER", provider if provider in ("mistral", "gemini") else "openai").lower()
    perlu = {KUNCI.get(provider)} | ({KUNCI[embed]} if embed in KUNCI else set())
    kurang = [k for k in perlu if k and not os.getenv(k)]
    if kurang:
        sys.exit("Variabel %s belum diisi. Contoh (PowerShell): $env:%s = '<kunci milik Anda>'" % (", ".join(kurang), kurang[0]))

    from ragas import EvaluationDataset, evaluate
    from ragas.dataset_schema import SingleTurnSample
    from ragas.embeddings import LangchainEmbeddingsWrapper
    from ragas.llms import LangchainLLMWrapper
    from ragas.metrics import Faithfulness, LLMContextPrecisionWithReference, LLMContextRecall, ResponseRelevancy
    from ragas.run_config import RunConfig

    llm = LangchainLLMWrapper(buat_llm(provider), bypass_n=True)
    emb = LangchainEmbeddingsWrapper(buat_embedding(embed))
    samples = [
        SingleTurnSample(user_input=j["pertanyaan"], response=j["jawaban"], retrieved_contexts=ctx, reference=ref)
        for j, ctx, ref in dalam
    ]
    semua = {"faithfulness": Faithfulness, "answer_relevancy": ResponseRelevancy, "context_precision": LLMContextPrecisionWithReference, "context_recall": LLMContextRecall}
    dipilih = [m.strip() for m in args.metrik.split(",")] if args.metrik else list(semua)
    for m in dipilih:
        if m not in semua:
            sys.exit("Metrik tidak dikenal: %s (pilih %s)" % (m, ", ".join(semua)))
    if args.lengkapi:
        lengkapi(dalam, semua, llm, emb, evaluate, EvaluationDataset, SingleTurnSample, RunConfig, provider,
                 [m.strip() for m in args.hitung_ulang.split(",")] if args.hitung_ulang else ())
        return
    if args.metrik:
        nama_bagian += "_ulang"
    hasil = evaluate(
        dataset=EvaluationDataset(samples=samples),
        metrics=[semua[m]() for m in dipilih],
        llm=llm,
        embeddings=emb,
        run_config=RunConfig(timeout=180, max_workers=int(os.getenv("RAGAS_WORKERS", "2"))),
        show_progress=True,
    )
    df = hasil.to_pandas().rename(columns={"llm_context_precision_with_reference": "context_precision"})
    meta = pd.DataFrame([{"id": j["id"], "kategori": j["kategori"]} for j, _, _ in dalam])
    metrik = [c for c in METRIK if c in df.columns]
    out = pd.concat([meta, df[["user_input", "response"] + metrik].reset_index(drop=True)], axis=1)
    out.to_csv(os.path.join(HERE, "hasil_ragas_4metrik%s.csv" % nama_bagian), index=False, encoding="utf-8-sig")
    if nama_bagian:
        print("\nBagian selesai: hasil_ragas_4metrik%s.csv. Setelah semua bagian selesai: python run_ragas.py --gabung" % nama_bagian)
        return
    ringkas(out, provider)


if __name__ == "__main__":
    main()
