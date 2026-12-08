// Variasi kelas animasi muncul saat di-scroll, dipakai lewat useInView
export const fadeUp = (inView) =>
  `transition-all duration-700 ease-out ${inView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}`;

export const slideFromLeft = (inView) =>
  `transition-all duration-700 ease-out ${inView ? "opacity-100 translate-x-0" : "opacity-0 -translate-x-10"}`;

export const slideFromRight = (inView) =>
  `transition-all duration-700 ease-out ${inView ? "opacity-100 translate-x-0" : "opacity-0 translate-x-10"}`;

export const popIn = (inView) =>
  `transition-all duration-500 ease-out ${inView ? "opacity-100 scale-100" : "opacity-0 scale-90"}`;

// Delay per index buat animasi bertahap, lewat inline style transitionDelay biar dinamis
export const staggerDelay = (inView, index, stepMs = 100) => ({
  transitionDelay: inView ? `${index * stepMs}ms` : "0ms",
});
