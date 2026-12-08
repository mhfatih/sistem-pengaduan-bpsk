import { useEffect, useState, useCallback } from "react";

// Animasi muncul saat di-scroll; observer dilepas begitu terlihat. Pakai callback ref karena ada section yang muncul di DOM belakangan
export const useInView = (options) => {
  const [node, setNode] = useState(null);
  const [inView, setInView] = useState(false);
  const ref = useCallback((el) => setNode(el), []);

  useEffect(() => {
    if (!node) return;

    const reveal = () => {
      setInView(true);
      observer.disconnect();
      clearTimeout(fallback);
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) reveal();
      },
      { threshold: 0.15, rootMargin: "0px 0px -60px 0px", ...options }
    );

    observer.observe(node);

    // Jaga-jaga kalau observer ditunda browser, konten jangan nyangkut opacity-0
    const fallback = setTimeout(reveal, 1200);

    return () => {
      observer.disconnect();
      clearTimeout(fallback);
    };
  }, [node]);

  return [ref, inView];
};
