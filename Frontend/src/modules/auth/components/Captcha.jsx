import { useCallback, useEffect, useImperativeHandle, forwardRef, useState } from "react";
import { RefreshCw } from "lucide-react";
import { getCaptcha } from "../api";
import FieldHint from "../../../shared/components/FieldHint";

// Kolom captcha; reload() (lewat ref) ambil gambar baru setelah login gagal, karena tiap kode sekali pakai
const Captcha = forwardRef(({ onChange, value, onIdChange }, ref) => {
  const [image, setImage] = useState("");
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const res = await getCaptcha();
      setImage(res.image);
      onIdChange(res.id);
    } catch {
      setFailed(true);
      onIdChange("");
    } finally {
      setLoading(false);
    }
  }, [onIdChange]);

  useEffect(() => {
    load();
  }, [load]);

  useImperativeHandle(ref, () => ({ reload: load }), [load]);

  return (
    <div>
      <div className="flex items-center gap-2">
        {/* Lebar mengikuti perbandingan gambar captcha (160 x 56) */}
        <div className="h-11 w-[126px] shrink-0 overflow-hidden rounded-control border border-line-strong bg-subtle">
          {image && !failed ? (
            <img src={image} alt="Kode captcha" className={`h-full w-full select-none ${loading ? "opacity-50" : ""}`} draggable={false} />
          ) : (
            <div className="flex h-full w-full items-center justify-center px-2 text-center text-xs text-muted">
              {failed ? "Gagal memuat" : "Memuat..."}
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={load}
          disabled={loading}
          aria-label="Muat ulang captcha"
          title="Muat ulang captcha"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-control border border-line-strong text-muted hover:text-ink hover:bg-subtle disabled:opacity-50"
        >
          <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
        </button>
        <input
          type="text"
          placeholder="Kode"
          aria-label="Kode pada gambar"
          value={value}
          onChange={onChange}
          maxLength={5}
          autoComplete="off"
          autoCapitalize="characters"
          required
          className="h-11 w-full min-w-0 flex-1 rounded-control border border-line-strong bg-surface px-3.5 text-sm text-ink placeholder:text-faint transition hover:border-faint focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 tracking-[0.3em] uppercase placeholder:tracking-normal placeholder:normal-case"
        />
      </div>
      <FieldHint>Ketik 5 huruf atau angka pada gambar. Klik tombol muat ulang jika sulit dibaca.</FieldHint>
    </div>
  );
});

Captcha.displayName = "Captcha";

export default Captcha;
