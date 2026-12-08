import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getGoogleConfig, googleLogin } from "../api";
import { useAuth } from "../../../shared/hooks/useAuth";
import { buttonClass } from "../../../ui";

const SCRIPT_SRC = "https://accounts.google.com/gsi/client";
let scriptPromise = null;

// Pustaka Google dimuat sekali, hanya saat halaman Masuk atau Registrasi dibuka.
const loadScript = () => {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const el = document.createElement("script");
      el.src = SCRIPT_SRC;
      el.async = true;
      el.onload = resolve;
      el.onerror = () => {
        scriptPromise = null;
        el.remove();
        reject(new Error("Gagal memuat layanan Google"));
      };
      document.head.appendChild(el);
    });
  }
  return scriptPromise;
};

// Logo "G" resmi Google.
const GoogleIcon = () => (
  <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </svg>
);

// Tombol "Masuk/Daftar dengan Google" beserta pemisahnya. Tidak ditampilkan bila GOOGLE_CLIENT_ID belum diatur di back-end.
const GoogleButton = ({ label = "Masuk dengan Google", onError, onLoading }) => {
  const navigate = useNavigate();
  const { refetch } = useAuth();
  const [clientId, setClientId] = useState(null);
  const [ready, setReady] = useState(false);
  const tokenClient = useRef(null);
  const handlers = useRef({});
  handlers.current = { onError, onLoading, refetch, navigate };

  useEffect(() => {
    let active = true;
    getGoogleConfig()
      .then((res) => active && setClientId(res.client_id || null))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!clientId) return undefined;
    let active = true;

    const onToken = async (response) => {
      const h = handlers.current;
      if (!response?.access_token) {
        h.onError?.("Gagal masuk dengan Google. Silakan coba lagi.");
        return;
      }
      h.onLoading?.(true);
      try {
        await googleLogin({ access_token: response.access_token });
        await h.refetch();
        h.navigate("/dashboard");
      } catch (err) {
        h.onError?.(err.message || "Gagal masuk dengan Google. Silakan coba lagi.");
      } finally {
        h.onLoading?.(false);
      }
    };

    loadScript()
      .then(() => {
        if (!active) return;
        tokenClient.current = window.google.accounts.oauth2.initTokenClient({
          client_id: clientId,
          scope: "openid email profile",
          callback: onToken,
          error_callback: (err) => {
            // Jendela ditutup sendiri oleh pengguna bukan galat.
            if (err?.type === "popup_closed") return;
            handlers.current.onError?.("Jendela Google tidak dapat dibuka. Izinkan pop-up untuk situs ini lalu coba lagi.");
          },
        });
        setReady(true);
      })
      .catch((err) => handlers.current.onError?.(err.message));

    return () => {
      active = false;
    };
  }, [clientId]);

  if (!clientId) return null;

  const handleClick = () => {
    onError?.("");
    // Pemilih akun selalu ditampilkan, penting bila perangkat dipakai bergantian.
    tokenClient.current?.requestAccessToken({ prompt: "select_account" });
  };

  return (
    <div className="mb-5">
      <button type="button" onClick={handleClick} disabled={!ready} className={buttonClass({ variant: "secondary", size: "lg", block: true })}>
        <GoogleIcon />
        {label}
      </button>
      <div className="mt-5 flex items-center gap-3 text-xs text-faint">
        <span className="h-px flex-1 bg-line" />
        atau pakai email
        <span className="h-px flex-1 bg-line" />
      </div>
    </div>
  );
};

export default GoogleButton;
