import { useEffect, useState } from "react";

// Nunda nilai buat fetch sampai user berhenti ngetik, biar nggak satu request per huruf
export const useDebouncedValue = (value, delay = 400) => {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
};
