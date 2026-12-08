import React, { useEffect, useRef, useState } from "react";
import { MessageCircle, X, Send, Bot, Maximize2, Minimize2 } from "lucide-react";
import { sendMessage } from "../api";
import { cn } from "../../../ui";

const generateSessionId = () => {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return `sess-${Date.now()}-${Math.random().toString(36).slice(2)}`;
};

// Balasan AI sering pakai Markdown ringan, di-parse manual aja daripada nambah pustaka
const renderInline = (text, keyPrefix) =>
  text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") ? (
      <strong key={`${keyPrefix}-${i}`}>{part.slice(2, -2)}</strong>
    ) : (
      <React.Fragment key={`${keyPrefix}-${i}`}>{part}</React.Fragment>
    )
  );

const renderMarkdown = (text) =>
  text.split(/\n{2,}/).map((block, bi) => {
    const lines = block.split("\n").filter((l) => l.trim() !== "");
    const isList = lines.length > 0 && lines.every((l) => /^[-*]\s+/.test(l.trim()));

    if (isList) {
      return (
        <ul key={bi} className="list-disc space-y-0.5 pl-4">
          {lines.map((l, li) => (
            <li key={li}>{renderInline(l.trim().replace(/^[-*]\s+/, ""), `${bi}-${li}`)}</li>
          ))}
        </ul>
      );
    }

    return (
      <p key={bi}>
        {block.split("\n").map((line, li, arr) => (
          <React.Fragment key={li}>
            {renderInline(line, `${bi}-${li}`)}
            {li < arr.length - 1 && <br />}
          </React.Fragment>
        ))}
      </p>
    );
  });

// Tinggi maksimal textarea sebelum mulai bergulir sendiri (sekitar 5-6 baris).
const MAX_INPUT_HEIGHT = 120;

const HEADER_BTN =
  "flex h-8 w-8 shrink-0 items-center justify-center rounded-control text-slate-300 transition hover:bg-white/10 hover:text-white dark:text-faint dark:hover:bg-subtle dark:hover:text-ink";

// Jarak minimal panel dari tepi layar saat digeser.
const EDGE_GAP = 8;
const BUTTON_SIZE = 52;
// Tombol chat baru bisa dipindah setelah ditahan selama ini (ms); jari/mouse yang bergeser sebelum itu dianggap klik biasa.
const HOLD_MS = 350;
const HOLD_TOLERANCE = 8;
const clamp = (value, min, max) => Math.min(Math.max(value, min), Math.max(min, max));

const ChatWidget = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const sessionIdRef = useRef(null);
  const scrollRef = useRef(null);
  const textareaRef = useRef(null);
  const panelRef = useRef(null);
  const dragRef = useRef(null);
  // `pos` null = posisi bawaan (di atas tombol, pojok kanan bawah); terisi setelah panel digeser.
  const [pos, setPos] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  // Posisi tombol mengambang (null = pojok kanan bawah) dan status "sedang ditahan lalu digeser".
  const [btnPos, setBtnPos] = useState(null);
  const [btnHolding, setBtnHolding] = useState(false);
  const btnRef = useRef(null);
  const btnDragRef = useRef(null);
  const suppressClickRef = useRef(false);

  if (!sessionIdRef.current) sessionIdRef.current = generateSessionId();

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, isOpen, sending]);

  // Textarea nonaktif saat nunggu balasan sampai fokusnya hilang, jadi fokus dikembalikan setelah balasan selesai
  useEffect(() => {
    if (!sending && isOpen) textareaRef.current?.focus();
  }, [sending, isOpen]);

  // Textarea membesar mengikuti teks; direset ke auto dulu biar scrollHeight dihitung ulang
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    const needsScroll = el.scrollHeight > MAX_INPUT_HEIGHT;
    el.style.height = `${needsScroll ? MAX_INPUT_HEIGHT : el.scrollHeight}px`;
    el.style.overflowY = needsScroll ? "auto" : "hidden";
  }, [input, isOpen]);

  // Esc keluar dari layar penuh.
  useEffect(() => {
    if (!fullscreen) return undefined;
    const onKey = (e) => e.key === "Escape" && setFullscreen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fullscreen]);

  // Jaga panel tetap di dalam layar bila jendela diperkecil.
  useEffect(() => {
    const onResize = () => {
      setBtnPos((prev) =>
        prev ? { x: clamp(prev.x, EDGE_GAP, window.innerWidth - BUTTON_SIZE - EDGE_GAP), y: clamp(prev.y, EDGE_GAP, window.innerHeight - BUTTON_SIZE - EDGE_GAP) } : prev
      );
      const el = panelRef.current;
      if (!el) return;
      setPos((prev) => {
        if (!prev) return prev;
        const { width, height } = el.getBoundingClientRect();
        return { x: clamp(prev.x, EDGE_GAP, window.innerWidth - width - EDGE_GAP), y: clamp(prev.y, EDGE_GAP, window.innerHeight - height - EDGE_GAP) };
      });
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Geser panel dengan menyeret kepalanya (mouse maupun sentuh).
  const handleDragStart = (e) => {
    if (fullscreen || e.button > 0 || e.target.closest("button")) return;
    const rect = panelRef.current.getBoundingClientRect();
    dragRef.current = { dx: e.clientX - rect.left, dy: e.clientY - rect.top, width: rect.width, height: rect.height };
    e.currentTarget.setPointerCapture(e.pointerId);
    setPos({ x: rect.left, y: rect.top });
    setDragging(true);
  };

  const handleDragMove = (e) => {
    const d = dragRef.current;
    if (!d) return;
    setPos({
      x: clamp(e.clientX - d.dx, EDGE_GAP, window.innerWidth - d.width - EDGE_GAP),
      y: clamp(e.clientY - d.dy, EDGE_GAP, window.innerHeight - d.height - EDGE_GAP),
    });
  };

  const handleDragEnd = () => {
    dragRef.current = null;
    setDragging(false);
  };

  // Tombol chat: tahan sebentar (hold) baru bisa digeser; klik biasa tetap membuka/menutup chat.
  const clearHoldTimer = () => {
    const d = btnDragRef.current;
    if (d?.timer) clearTimeout(d.timer);
  };

  const handleBtnDown = (e) => {
    if (e.button > 0) return;
    const rect = btnRef.current.getBoundingClientRect();
    const target = e.currentTarget;
    const pointerId = e.pointerId;
    const state = { startX: e.clientX, startY: e.clientY, dx: e.clientX - rect.left, dy: e.clientY - rect.top, active: false, timer: null };
    state.timer = setTimeout(() => {
      state.active = true;
      setBtnHolding(true);
      setBtnPos({ x: rect.left, y: rect.top });
      try {
        target.setPointerCapture(pointerId);
      } catch {
        // pointer sudah dilepas sebelum tahanan selesai
      }
      if (navigator.vibrate) navigator.vibrate(15);
    }, HOLD_MS);
    btnDragRef.current = state;
  };

  const handleBtnMove = (e) => {
    const d = btnDragRef.current;
    if (!d) return;
    if (!d.active) {
      // Bergeser sebelum tahanan selesai: batalkan (anggap klik/gulir biasa).
      if (Math.hypot(e.clientX - d.startX, e.clientY - d.startY) > HOLD_TOLERANCE) {
        clearHoldTimer();
        btnDragRef.current = null;
      }
      return;
    }
    setBtnPos({
      x: clamp(e.clientX - d.dx, EDGE_GAP, window.innerWidth - BUTTON_SIZE - EDGE_GAP),
      y: clamp(e.clientY - d.dy, EDGE_GAP, window.innerHeight - BUTTON_SIZE - EDGE_GAP),
    });
  };

  const handleBtnUp = () => {
    const d = btnDragRef.current;
    clearHoldTimer();
    if (d?.active) suppressClickRef.current = true; // jangan anggap lepas tahanan sebagai klik
    btnDragRef.current = null;
    setBtnHolding(false);
  };

  const handleBtnClick = () => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    setIsOpen((prev) => !prev);
  };

  // Panel yang belum pernah digeser ikut menempel di dekat tombol, di mana pun tombol berada.
  const panelAnchor = () => {
    if (fullscreen) return undefined;
    if (pos) return { left: pos.x, top: pos.y };
    if (!btnPos) return undefined;
    const width = Math.min(360, window.innerWidth * 0.92);
    const height = Math.min(520, window.innerHeight * 0.7);
    const above = btnPos.y - height - 12 >= EDGE_GAP;
    return {
      left: clamp(btnPos.x + BUTTON_SIZE - width, EDGE_GAP, window.innerWidth - width - EDGE_GAP),
      top: above ? btnPos.y - height - 12 : clamp(btnPos.y + BUTTON_SIZE + 12, EDGE_GAP, window.innerHeight - height - EDGE_GAP),
    };
  };

  const handleSend = async (e) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || sending) return;

    setMessages((prev) => [...prev, { role: "user", text }]);
    setInput("");
    setSending(true);

    try {
      const res = await sendMessage(text, sessionIdRef.current);
      const reply = res?.data?.reply || "Maaf, saya belum bisa merespons saat ini.";
      setMessages((prev) => [...prev, { role: "bot", text: reply }]);
    } catch (err) {
      setMessages((prev) => [...prev, { role: "bot", text: err?.message || "Terjadi kesalahan, silakan coba lagi.", isError: true }]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-[9999]">
      <div
        ref={panelRef}
        style={panelAnchor()}
        className={cn(
          "fixed flex origin-bottom-right flex-col overflow-hidden rounded-card border border-line bg-surface shadow-pop transition-[opacity,transform] duration-200 ease-out",
          fullscreen ? "inset-3 sm:inset-6" : cn("h-[70vh] max-h-[520px] w-[92vw] max-w-[360px]", !pos && !btnPos && "bottom-[84px] right-5"),
          isOpen ? "pointer-events-auto translate-y-0 scale-100 opacity-100" : "pointer-events-none translate-y-2 scale-95 opacity-0"
        )}
      >
        {/* Kepala (seret untuk memindahkan, klik dua kali untuk layar penuh) */}
        <div
          onPointerDown={handleDragStart}
          onPointerMove={handleDragMove}
          onPointerUp={handleDragEnd}
          onPointerCancel={handleDragEnd}
          onDoubleClick={(e) => !e.target.closest("button") && setFullscreen((v) => !v)}
          className={cn(
            "flex shrink-0 touch-none select-none items-center justify-between border-b border-slate-800 bg-gradient-to-r from-slate-700 to-slate-900 px-4 py-3 dark:border-line dark:bg-none dark:bg-transparent",
            !fullscreen && (dragging ? "cursor-grabbing" : "cursor-grab")
          )}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/15 text-white dark:bg-accent-soft dark:text-accent-ink">
              <Bot size={16} />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white dark:text-ink">Asisten BPSK</p>
              <p className="text-[11px] text-slate-300 dark:text-muted">Tanya seputar pengaduan Anda</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <button type="button" onClick={() => setFullscreen((v) => !v)} className={HEADER_BTN} aria-label={fullscreen ? "Kecilkan chat" : "Layar penuh"} title={fullscreen ? "Kecilkan" : "Layar penuh"}>
              {fullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            </button>
            <button type="button" onClick={() => { setIsOpen(false); setFullscreen(false); }} className={HEADER_BTN} aria-label="Tutup chat" title="Tutup">
              <X size={18} />
            </button>
          </div>
        </div>

        <div ref={scrollRef} className={cn("flex-1 space-y-3 overflow-y-auto bg-canvas p-4", fullscreen && "sm:px-[max(1rem,calc((100%-48rem)/2))]")}>
          {messages.length === 0 ? (
            <p className="mt-6 text-center text-sm text-faint">Halo! Ada yang bisa saya bantu?</p>
          ) : (
            messages.map((m, i) => (
              <div key={i} className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}>
                <div
                  className={cn(
                    "max-w-[82%] space-y-2 break-words rounded-card px-3.5 py-2 text-sm leading-relaxed",
                    m.role === "user"
                      ? "whitespace-pre-wrap rounded-br-sm bg-gradient-to-r from-slate-700 to-slate-900 text-white dark:bg-none dark:bg-accent dark:text-on-accent"
                      : m.isError
                      ? "whitespace-pre-wrap rounded-bl-sm border border-bad/25 bg-bad-soft text-bad-ink"
                      : "rounded-bl-sm border border-line bg-surface text-ink"
                  )}
                >
                  {m.role === "bot" && !m.isError ? renderMarkdown(m.text) : m.text}
                </div>
              </div>
            ))
          )}
          {sending && (
            <div className="flex justify-start">
              <div className="rounded-card rounded-bl-sm border border-line bg-surface px-3.5 py-3">
                <div className="flex gap-1">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-faint [animation-delay:-0.3s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-faint [animation-delay:-0.15s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-faint" />
                </div>
              </div>
            </div>
          )}
        </div>

        <form onSubmit={handleSend} className={cn("flex shrink-0 items-end gap-2 border-t border-line bg-surface p-3", fullscreen && "sm:px-[max(0.75rem,calc((100%-48rem)/2))]")}>
          <textarea
            ref={textareaRef}
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend(e);
              }
            }}
            placeholder="Tulis pesan..."
            disabled={sending}
            maxLength={2000}
            className="min-w-0 flex-1 resize-none overflow-y-hidden rounded-control border border-line-strong bg-surface px-3 py-2 text-sm leading-relaxed text-ink placeholder:text-faint focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control bg-gradient-to-r from-slate-700 to-slate-900 text-white hover:from-slate-600 hover:to-slate-800 dark:bg-none dark:bg-accent dark:text-on-accent dark:hover:bg-accent-hover transition disabled:opacity-50"
            aria-label="Kirim pesan"
          >
            <Send size={16} />
          </button>
        </form>
      </div>

      <button
        type="button"
        ref={btnRef}
        onClick={handleBtnClick}
        onPointerDown={handleBtnDown}
        onPointerMove={handleBtnMove}
        onPointerUp={handleBtnUp}
        onPointerCancel={handleBtnUp}
        onContextMenu={(e) => e.preventDefault()}
        style={btnPos ? { left: btnPos.x, top: btnPos.y } : undefined}
        className={cn("pointer-events-auto fixed select-none touch-none", !btnPos && "bottom-5 right-5", btnHolding && "scale-110 cursor-grabbing ring-4 ring-accent/30", "flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full bg-gradient-to-r from-slate-700 to-slate-900 text-white hover:from-slate-600 hover:to-slate-800 dark:bg-none dark:bg-accent dark:text-on-accent dark:hover:bg-accent-hover shadow-pop transition", !btnHolding && "hover:scale-105", fullscreen && "hidden")}
        aria-label={isOpen ? "Tutup chat" : "Buka chat"}
        data-tour="chat"
      >
        {isOpen ? <X size={21} /> : <MessageCircle size={21} />}
      </button>
    </div>
  );
};

export default ChatWidget;
