import React from "react";
import { Plus, X } from "lucide-react";
import OfficerSelect from "./OfficerSelect";
import { memberLabel } from "../utils/panel";
import { Button, FieldError, IconButton } from "../../../ui";

// Peran petugas yang dipilihkan untuk tiga anggota majelis pertama (pemerintah, konsumen, pelaku usaha).
const ROLE_BY_INDEX = ["Government", "Consumer", "Business"];

const MiniLabel = ({ children }) => <span className="mb-1 block text-xs font-medium text-muted">{children}</span>;

// Isian majelis dan panitera, dipakai bareng form jadwal dan form ubah sidang
const PanelFields = ({ members, onMembersChange, clerk, onClerkChange, error, disabled, officers = [] }) => {
  const setMember = (index, value) => onMembersChange(members.map((m, i) => (i === index ? value : m)));
  const optionsFor = (index) => officers.filter((o) => (index < 3 ? o.role === ROLE_BY_INDEX[index] : ROLE_BY_INDEX.includes(o.role)));

  return (
    <>
      <div className="md:col-span-2">
        <p className="mb-1 text-sm font-medium text-ink">Anggota majelis</p>
        <p className="mb-3 text-xs leading-relaxed text-muted">
          Jumlah anggota harus ganjil dan minimal 3 orang. Anggota pertama menjadi Ketua Majelis (unsur pemerintah). Boleh dikosongkan jika majelis belum ditetapkan.
        </p>
        <div className="space-y-3">
          <div className="grid gap-3 md:grid-cols-3">
            {members.slice(0, 3).map((name, i) => (
              <div key={i}>
                <MiniLabel>{memberLabel(i)}</MiniLabel>
                <OfficerSelect value={name} onChange={(v) => setMember(i, v)} options={optionsFor(i)} disabled={disabled} hasError={!!error} />
              </div>
            ))}
          </div>
          {members.slice(3).map((name, k) => {
            const i = k + 3;
            return (
              <div key={i} className="flex items-start gap-2">
                <div className="flex-1">
                  <MiniLabel>{memberLabel(i)}</MiniLabel>
                  <OfficerSelect value={name} onChange={(v) => setMember(i, v)} options={optionsFor(i)} disabled={disabled} hasError={!!error} />
                </div>
                <IconButton icon={X} tone="danger" label="Hapus anggota" className="mt-5 h-10 w-10" onClick={() => onMembersChange(members.filter((_, idx) => idx !== i))} disabled={disabled} />
              </div>
            );
          })}
        </div>
        <Button size="sm" variant="ghost" icon={Plus} className="mt-3 text-accent-ink" onClick={() => onMembersChange([...members, ""])} disabled={disabled}>
          Tambah anggota
        </Button>
        <FieldError>{error}</FieldError>
      </div>

      <div className="md:col-span-2 md:max-w-md">
        <p className="mb-1.5 text-sm font-medium text-ink">Panitera</p>
        <OfficerSelect value={clerk} onChange={onClerkChange} options={officers.filter((o) => o.role === "Clerk")} disabled={disabled} hasError={false} />
      </div>
    </>
  );
};

export default PanelFields;
