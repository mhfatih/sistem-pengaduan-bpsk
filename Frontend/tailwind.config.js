/** @type {import('tailwindcss').Config} */
// Warna dibaca dari variabel CSS (src/index.css) sehingga mode terang dan gelap cukup berganti nilai variabel,
// tanpa awalan `dark:` di setiap komponen.
const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Inter Variable"', "Inter", "ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
      },
      colors: {
        canvas: token("canvas"),
        surface: token("surface"),
        subtle: token("subtle"),
        line: token("line"),
        "line-strong": token("line-strong"),
        ink: token("ink"),
        muted: token("muted"),
        faint: token("faint"),
        accent: token("accent"),
        "accent-hover": token("accent-hover"),
        "accent-soft": token("accent-soft"),
        "accent-ink": token("accent-ink"),
        "on-accent": token("on-accent"),
        ok: token("ok"),
        "ok-soft": token("ok-soft"),
        "ok-ink": token("ok-ink"),
        warn: token("warn"),
        "warn-soft": token("warn-soft"),
        "warn-ink": token("warn-ink"),
        bad: token("bad"),
        "bad-soft": token("bad-soft"),
        "bad-ink": token("bad-ink"),
      },
      borderRadius: {
        control: "0.5rem",
        card: "0.75rem",
      },
      boxShadow: {
        card: "0 1px 2px 0 rgb(var(--shadow) / 0.05)",
        pop: "0 10px 30px -8px rgb(var(--shadow) / 0.25), 0 2px 6px -2px rgb(var(--shadow) / 0.12)",
      },
      keyframes: {
        "toast-in": {
          "0%": { opacity: "0", transform: "translateY(-0.5rem) scale(0.98)" },
          "100%": { opacity: "1", transform: "translateY(0) scale(1)" },
        },
        "toast-shrink": {
          "0%": { width: "100%" },
          "100%": { width: "0%" },
        },
        "field-shake": {
          "0%, 100%": { transform: "translateX(0)" },
          "20%": { transform: "translateX(-4px)" },
          "40%": { transform: "translateX(4px)" },
          "60%": { transform: "translateX(-3px)" },
          "80%": { transform: "translateX(3px)" },
        },
        "field-error-in": {
          "0%": { opacity: "0", transform: "translateY(-2px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        "pop-in": {
          "0%": { opacity: "0", transform: "translateY(6px) scale(0.98)" },
          "100%": { opacity: "1", transform: "translateY(0) scale(1)" },
        },
      },
      animation: {
        "toast-in": "toast-in 0.2s ease-out",
        "toast-shrink": "toast-shrink 4.5s linear forwards",
        "field-shake": "field-shake 0.4s ease-in-out",
        "field-error-in": "field-error-in 0.2s ease-out",
        "fade-in": "fade-in 0.15s ease-out",
        "pop-in": "pop-in 0.18s ease-out",
      },
    },
  },
  plugins: [],
};
