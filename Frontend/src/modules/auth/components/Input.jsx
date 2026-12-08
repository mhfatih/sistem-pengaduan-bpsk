import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import FieldHint from "../../../shared/components/FieldHint";

const inputClass =
  "w-full h-11 rounded-control border border-line-strong bg-surface px-3.5 text-sm text-ink placeholder:text-faint transition hover:border-faint focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20";

// `hint` = keterangan singkat di bawah kolom tentang isi yang diharapkan.
const Input = ({ type, placeholder, value, onChange, hint }) => {
  const [showPassword, setShowPassword] = useState(false);

  if (type !== "password") {
    return (
      <div>
        <input
          type={type}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          required
          className={inputClass}
        />
        {hint && <FieldHint>{hint}</FieldHint>}
      </div>
    );
  }

  // Tombol mata sendiri; bawaan browser (mis. Edge) disembunyikan biar nggak dobel
  return (
    <div>
      <div className="relative">
        <input
          type={showPassword ? "text" : "password"}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          required
          className={`${inputClass} pr-11 [&::-ms-reveal]:hidden [&::-ms-clear]:hidden`}
        />
        <button
          type="button"
          onClick={() => setShowPassword((prev) => !prev)}
          aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-faint hover:text-ink"
        >
          {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
      {hint && <FieldHint>{hint}</FieldHint>}
    </div>
  );
};

export default Input;
