import React from "react";
import { Link } from "react-router-dom";
import { Terminal, Phone, Mail, Clock3, Eye } from "lucide-react";
import { useAppConfig } from "../../../shared/hooks/useAppConfig";

const LINK_GROUPS = [
  {
    title: "Navigasi",
    links: [
      { label: "Beranda", to: "/" },
      { label: "Tentang", to: "/tentang" },
      { label: "Cara Kerja", to: "/cara-kerja" },
      { label: "Layanan", to: "/layanan" },
      { label: "Kebijakan Privasi", to: "/kebijakan-privasi" },
    ],
  },
  {
    title: "Akun",
    links: [
      { label: "Masuk", to: "/login" },
      { label: "Ajukan Pengaduan", to: "/register" },
      { label: "Lupa Password", to: "/forgot-password" },
    ],
  },
];

const Footer = ({ visitorCount }) => {
  const { config, logoUrl, logoIsPng } = useAppConfig();
  const year = new Date().getFullYear();
  const hasContact = config?.contact_phone || config?.contact_email || config?.contact_hours;

  return (
    <footer className="bg-slate-900 dark:bg-surface text-slate-400 pt-14 pb-8 border-t border-slate-800 dark:border-line">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className={`grid sm:grid-cols-2 gap-10 ${hasContact ? "md:grid-cols-5" : "md:grid-cols-4"}`}>
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5">
              <div className={`w-16 h-16 rounded-lg flex items-center justify-center text-white overflow-hidden flex-shrink-0 ${logoUrl && logoIsPng ? "" : "bg-white/10"}`}>
                {logoUrl ? (
                  <img src={logoUrl} alt="Logo" className="w-full h-full object-contain" />
                ) : (
                  <Terminal size={16} />
                )}
              </div>
              <span className="font-bold text-white">{config?.name || "BPSK Banten"}</span>
            </div>
            <p className="mt-3 text-sm leading-relaxed max-w-sm">
              Membantu konsumen dan pelaku usaha menyelesaikan sengketa secara adil, cepat, dan tanpa biaya
              melalui mediasi, konsiliasi, dan arbitrase.
            </p>
            {visitorCount != null && (
              <div className="mt-4 flex items-center gap-1.5 text-xs text-slate-500">
                <Eye size={13} />
                <span>{visitorCount.toLocaleString("id-ID")} pengunjung hari ini</span>
              </div>
            )}
          </div>

          {LINK_GROUPS.map((group) => (
            <div key={group.title}>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">{group.title}</h4>
              <ul className="space-y-2">
                {group.links.map((link) => (
                  <li key={link.label}>
                    {link.to ? (
                      <Link to={link.to} className="text-sm hover:text-white transition">
                        {link.label}
                      </Link>
                    ) : (
                      <a href={link.href} className="text-sm hover:text-white transition">
                        {link.label}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}

          {hasContact && (
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">Kontak</h4>
              <ul className="space-y-2.5">
                {config.contact_phone && (
                  <li>
                    <a
                      href={`tel:${config.contact_phone.replace(/[^\d+]/g, "")}`}
                      className="flex items-start gap-2 text-sm hover:text-white transition"
                    >
                      <Phone size={14} className="mt-0.5 flex-shrink-0" />
                      {config.contact_phone}
                    </a>
                  </li>
                )}
                {config.contact_email && (
                  <li>
                    <a
                      href={`mailto:${config.contact_email}`}
                      className="flex items-start gap-2 text-sm hover:text-white transition"
                    >
                      <Mail size={14} className="mt-0.5 flex-shrink-0" />
                      {config.contact_email}
                    </a>
                  </li>
                )}
                {config.contact_hours && (
                  <li className="flex items-start gap-2 text-sm">
                    <Clock3 size={14} className="mt-0.5 flex-shrink-0" />
                    {config.contact_hours}
                  </li>
                )}
              </ul>
            </div>
          )}
        </div>

        <div className="mt-12 pt-6 border-t border-slate-800 dark:border-line text-xs text-slate-500 text-center">
          © {year} {config?.name || "BPSK Banten"}. Seluruh hak dilindungi.
        </div>
      </div>
    </footer>
  );
};

export default Footer;
