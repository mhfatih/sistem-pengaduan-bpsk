# Chatbot Asisten BPSK

Bahan chatbot pada sistem pengaduan konsumen BPSK Provinsi Banten.

```
chatbot/
├── workflow/      workflow n8n
└── ragas_eval/    pengujian chatbot dengan RAGAS
```

## workflow

- `n8n-workflow-bpsk-chatbot.json`: ekspor workflow n8n (Webhook, node HTTP Request "Ambil Pengetahuan", node Code "Pilih Konteks" untuk pemeriksaan pesan dan pemilihan konteks BM25, AI Agent dengan Gemini, dan balasan). Basis pengetahuan chatbot dikelola admin lewat menu Chatbot pada website dan diambil workflow pada setiap pertanyaan, sehingga perubahan isi tidak memerlukan publish ulang. Daftar di dalam node Code hanya cadangan bila back-end tidak dapat dihubungi. Log pertanyaan disimpan back-end dan tampil di menu yang sama. Kunci API internal pada ekspor diganti penanda `__N8N_INTERNAL_API_KEY__`; isi dengan kunci sendiri setelah impor. Alamat API pada node alat (tool) mengarah ke `localhost:5000` dan perlu disesuaikan dengan alamat back-end pada lingkungan yang dipakai.

## ragas_eval

Skrip dan data pengujian chatbot. Set pengujian yang dipakai pada skripsi ada di `data/`, sehingga skrip dijalankan dengan `RAGAS_DIR` menunjuk folder tersebut. Langkah lengkap ada di `ragas_eval/README.md`.

Kunci API penguji dibaca dari variabel lingkungan (tidak disimpan di repositori).
