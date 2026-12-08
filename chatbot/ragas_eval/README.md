# Pengujian chatbot dengan RAGAS

> Set pengujian pada skripsi berada di `data/`: 25 pertanyaan dalam topik (`Q01`–`Q25`) dan 5 pertanyaan di luar topik (`X01`–`X05`). Penilai yang dipakai `openai/gpt-oss-120b` lewat Groq (penalaran rendah, suhu 0), embedding lokal `paraphrase-multilingual-mpnet-base-v2`, RAGAS 0.3.9. Jalankan skrip dengan `RAGAS_DIR=data`.

Folder ini berisi skrip untuk menilai jawaban chatbot Asisten BPSK dengan empat metrik RAGAS. Penguji bukan Gemini (model yang dipakai chatbot) supaya penilaiannya independen; penguji bisa Gemini (bila chatbot memakai model lain), Mistral, OpenAI, atau Groq lewat `RAGAS_PROVIDER`.

- **Faithfulness**: seberapa jauh pernyataan pada jawaban didukung oleh konteks acuan (`konteks.csv`).
- **Answer relevancy**: seberapa sesuai jawaban dengan pertanyaan.
- **Context precision**: seberapa banyak konteks yang diberikan benar-benar relevan terhadap jawaban acuan (`jawaban_acuan.csv`).
- **Context recall**: seberapa jauh jawaban acuan dapat ditelusuri ke konteks yang diberikan.

Semua metrik bernilai 0–1, makin tinggi makin baik. Pertanyaan di luar topik (`X01`–`X05`) dan satu pertanyaan yang meminta prediksi hasil sidang (`Q25`) tidak dinilai dengan RAGAS, melainkan dengan persentase penolakan oleh chatbot. Jadi 24 pertanyaan dinilai dengan RAGAS dan 6 menguji penolakan.

## Isi folder

| Berkas | Fungsi |
| --- | --- |
| `pertanyaan.csv` | 25 pertanyaan dalam topik (`Q01`–`Q25`) dan 5 pertanyaan di luar topik (`X01`–`X05`). Kolom `konteks_ids` kosong berarti uji penolakan |
| `konteks.csv` | Konteks acuan (`K01`–`K07`): tujuh bagian basis pengetahuan chatbot (ketentuan UU 8/1999 dan prosedur pada aplikasi), identik dengan teks pada node Code workflow n8n |
| `collect_answers.py` | Mengirim pertanyaan ke chatbot lalu menyimpan jawaban ke `jawaban.csv` |
| `jawaban_acuan.csv` | Jawaban acuan (*ground truth*) untuk `Q01`–`Q24`, disusun dari `konteks.csv`; dibutuhkan context precision dan recall |
| `run_ragas.py` | Menghitung empat metrik RAGAS, menyimpan `hasil_ragas_4metrik.csv` dan `ringkasan_ragas_4metrik.csv` |

## Langkah

1. **Siapkan lingkungan Python** (sekali saja), dari folder ini:

   ```powershell
   python -m venv .venv
   .\.venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   ```

2. **Cocokkan konteks acuan dengan chatbot.** Bandingkan isi `konteks.csv` dengan basis pengetahuan pada node Code "Pilih Konteks" di `../workflow/n8n-workflow-bpsk-chatbot.json` dan instruksi sistem pada node *AI Agent*. Faithfulness hanya bermakna apabila konteks acuan memang menjadi dasar jawaban chatbot.

3. **Jalankan layanan lokal**: MySQL, back-end (`npm run dev` di folder `Backend`, hanya sebagai pintu masuk `/api/chat` yang meneruskan pesan ke n8n), dan n8n dengan workflow chatbot aktif. Basis pengetahuan ada di workflow, bukan di back-end.

4. **Kumpulkan jawaban chatbot:**

   ```powershell
   python collect_answers.py
   ```

   Hasilnya `jawaban.csv`. Periksa kolom `galat`; bila ada pertanyaan yang gagal, jalankan ulang.

5. **Isi kunci API penguji milik Anda**, hanya pada terminal yang sedang dipakai (jangan ditulis ke berkas atau dikirim ke orang lain). Paket gratis Mistral:

   ```powershell
   $env:RAGAS_PROVIDER = "mistral"
   $env:MISTRAL_API_KEY = "<kunci Mistral>"
   ```

   Penguji lain: `$env:RAGAS_PROVIDER = "openai"` (butuh `OPENAI_API_KEY`), atau `"groq"` (butuh `GROQ_API_KEY`); embedding lokal tanpa API: `$env:RAGAS_EMBED_PROVIDER = "local"`. Bila terkena batas harian, jalankan per bagian: `python run_ragas.py --bagian 1/3`, `2/3`, `3/3`, lalu `python run_ragas.py --gabung`.

6. **Hitung metrik RAGAS:**

   ```powershell
   python run_ragas.py
   ```

   Uji coba tanpa memanggil model bahasa: `python run_ragas.py --dry-run`.


## Catatan

- Mode konteks (`KONTEKS`): `pencarian` (dipakai bila kolom `sumber` pada `jawaban.csv` terisi, seperti pada set skripsi) memberikan konteks yang benar-benar diberikan sistem kepada chatbot; `kelompok` memberikan konteks per topik; `semua` memberikan tiap butir satu per satu; `terpilih` hanya memberikan butir pada kolom `konteks_ids`.

- Model penilai bawaan: `mistral-small-latest` (Mistral), `gpt-4o-mini` (OpenAI), `openai/gpt-oss-120b` (Groq). Model penilai dan embedding dapat diganti lewat `RAGAS_JUDGE_MODEL` dan `RAGAS_EMBED_MODEL`. Untuk mengulang set skripsi: `$env:RAGAS_PROVIDER = "groq"` dan `$env:RAGAS_EMBED_PROVIDER = "local"`.
- Skrip memakai dua proses paralel (ubah dengan `RAGAS_WORKERS`) dan percobaan ulang otomatis; bila sering gagal, jalankan lagi beberapa menit kemudian.
- Nilai RAGAS dihitung oleh model bahasa, jadi dapat sedikit berbeda antarpelaksanaan. Catat tanggal pengujian dan nama model penilai pada skripsi.
- Pertanyaan di luar topik dapat ditolak lebih dulu oleh pemeriksaan pada node Code workflow (kolom `diblokir` pada `jawaban.csv`).
