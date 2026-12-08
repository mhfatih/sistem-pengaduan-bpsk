import { Link } from "react-router-dom";
import { Terminal } from "lucide-react";
import { useAppConfig } from "../../../shared/hooks/useAppConfig";

const Header = ({ title, subtitle }) => {
  const { logoUrl, logoIsPng } = useAppConfig();

  return (
    <div className="flex items-center gap-3 mb-8">
      <Link
        to="/"
        className={`md:hidden w-20 h-20 rounded-lg flex items-center justify-center text-white overflow-hidden flex-shrink-0 ${
          logoUrl && logoIsPng ? "" : "bg-subtle"
        }`}
      >
        {logoUrl ? (
          <img src={logoUrl} alt="Logo" className="w-full h-full object-contain" />
        ) : (
          <Terminal size={18} />
        )}
      </Link>
      <div>
        <h1 className="text-2xl font-bold text-ink">
          {title}
        </h1>
        <p className="text-sm text-muted">{subtitle}</p>
      </div>
    </div>
  );
};

export default Header;
