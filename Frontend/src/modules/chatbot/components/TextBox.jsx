// Teks panjang pada popup detail: kotak berlabel. Dengan `points`, setiap kalimat ditampilkan sebagai satu butir supaya
// mudah dibaca (isi yang tersimpan tidak diubah).
const splitSentences = (text) =>
  String(text || "")
    .split(/\n+|(?<=[.!?])\s+(?=[A-Z])/)
    .map((s) => s.trim())
    .filter(Boolean);

const TextBox = ({ label, text, points = false }) => (
  <section>
    <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted">{label}</h3>
    <div className="max-h-64 overflow-y-auto rounded-card border border-line bg-subtle/50 p-3.5 text-sm leading-relaxed text-ink">
      {points ? (
        <ul className="list-disc space-y-1.5 pl-4 marker:text-faint">
          {splitSentences(text).map((sentence, i) => (
            <li key={i} className="break-words">
              {sentence}
            </li>
          ))}
        </ul>
      ) : (
        <p className="whitespace-pre-line break-words">{text}</p>
      )}
    </div>
  </section>
);

export default TextBox;
