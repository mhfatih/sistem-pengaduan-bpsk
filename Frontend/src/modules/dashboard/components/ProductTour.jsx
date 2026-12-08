import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { Button, cn } from "../../../ui";

// Panduan keliling: tiap langkah { target?, title, text }, target = selector CSS; tanpa target atau nggak ada di layar, kartu tampil di tengah
const PAD = 8;
const GAP = 14;
const EDGE = 12;

// Elemen dianggap tersedia kalau punya ukuran dan nggak di luar layar secara horizontal
const usable = (el) => {
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0 && r.right > 0 && r.left < window.innerWidth;
};
const findTarget = (selector) => (selector ? [...document.querySelectorAll(selector)].find(usable) || null : null);
const clamp = (v, min, max) => Math.min(Math.max(v, min), Math.max(min, max));

const ProductTour = ({ steps, onClose }) => {
  const [i, setI] = useState(0);
  const [rect, setRect] = useState(null);
  const [pos, setPos] = useState({ left: EDGE, top: EDGE });
  const cardRef = useRef(null);
  const nextRef = useRef(null);
  const step = steps[i];
  const last = i === steps.length - 1;

  const measure = useCallback(() => {
    const el = findTarget(step.target);
    if (!el) return setRect(null);
    const r = el.getBoundingClientRect();
    setRect({ left: r.left, top: r.top, width: r.width, height: r.height });
  }, [step]);

  // Pindah langkah: gulir ke bagian yang disorot, lalu ukur ulang setelah gulir halus selesai.
  useEffect(() => {
    const el = findTarget(step.target);
    if (el) el.scrollIntoView({ block: "center", inline: "nearest", behavior: "smooth" });
    measure();
    const t = setTimeout(measure, 380);
    nextRef.current?.focus({ preventScroll: true });
    return () => clearTimeout(t);
  }, [step, measure]);

  // Posisi sorotan mengikuti perubahan ukuran layar dan gulir (termasuk wadah yang bergulir sendiri).
  useEffect(() => {
    let raf = 0;
    const onChange = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(measure);
    };
    window.addEventListener("resize", onChange);
    window.addEventListener("scroll", onChange, true);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onChange);
      window.removeEventListener("scroll", onChange, true);
    };
  }, [measure]);

  // Kartu di bawah bagian yang disorot; bila tidak muat di atasnya; bila keduanya tidak muat di bawah layar.
  useLayoutEffect(() => {
    const card = cardRef.current;
    if (!card) return;
    const cw = card.offsetWidth;
    const ch = card.offsetHeight;
    if (!rect) {
      setPos({ left: Math.max(EDGE, (window.innerWidth - cw) / 2), top: Math.max(EDGE, (window.innerHeight - ch) / 2) });
      return;
    }
    let top = rect.top + rect.height + PAD + GAP;
    if (top + ch > window.innerHeight - EDGE) top = rect.top - PAD - GAP - ch;
    if (top < EDGE) top = window.innerHeight - ch - EDGE;
    setPos({ left: clamp(rect.left + rect.width / 2 - cw / 2, EDGE, window.innerWidth - cw - EDGE), top });
  }, [rect, i]);

  const next = useCallback(() => (last ? onClose() : setI((v) => v + 1)), [last, onClose]);
  const back = useCallback(() => setI((v) => Math.max(0, v - 1)), []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") next();
      else if (e.key === "ArrowLeft") back();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, back, onClose]);

  const dim = "rgb(var(--shadow) / 0.62)";

  return createPortal(
    <div className="fixed inset-0 z-[10050]" role="dialog" aria-modal="true" aria-labelledby="tour-title">
      {/* Penangkap klik: halaman di belakang tidak bisa diklik selama panduan berjalan */}
      <div className="absolute inset-0" />

      {rect ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute rounded-card ring-2 ring-accent transition-all duration-300 ease-out"
          style={{
            left: rect.left - PAD,
            top: rect.top - PAD,
            width: rect.width + PAD * 2,
            height: rect.height + PAD * 2,
            boxShadow: `0 0 0 9999px ${dim}`,
          }}
        />
      ) : (
        <div aria-hidden="true" className="absolute inset-0" style={{ background: dim }} />
      )}

      <div
        ref={cardRef}
        className="absolute w-[min(22rem,calc(100vw-1.5rem))] rounded-card border border-line bg-surface p-4 shadow-pop transition-[left,top] duration-300 ease-out"
        style={{ left: pos.left, top: pos.top }}
      >
        <div key={i} className="animate-fade-in">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-accent-ink">
              Langkah {i + 1} dari {steps.length}
            </p>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup panduan"
              className="-mr-1 rounded p-1 text-faint transition hover:bg-subtle hover:text-ink"
            >
              <X size={15} />
            </button>
          </div>
          <h2 id="tour-title" className="mt-1.5 text-base font-semibold tracking-tight text-ink">
            {step.title}
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted">{step.text}</p>
        </div>

        <div className="mt-4 flex items-center gap-1.5" aria-hidden="true">
          {steps.map((_, k) => (
            <span key={k} className={cn("h-1.5 rounded-full transition-all duration-300", k === i ? "w-5 bg-accent" : k < i ? "w-1.5 bg-accent/50" : "w-1.5 bg-line-strong")} />
          ))}
        </div>

        <div className="mt-4 flex items-center gap-2">
          {!last && (
            <button type="button" onClick={onClose} className="text-xs font-medium text-muted underline-offset-2 transition hover:text-ink hover:underline">
              Lewati
            </button>
          )}
          <span className="flex-1" />
          {i > 0 && (
            <Button size="sm" variant="ghost" icon={ArrowLeft} onClick={back}>
              Kembali
            </Button>
          )}
          <Button ref={nextRef} size="sm" variant="primary" iconRight={last ? undefined : ArrowRight} onClick={next}>
            {last ? "Selesai" : "Lanjut"}
          </Button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default ProductTour;
