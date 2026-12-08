import React from "react";
import { Select } from "../../../ui";

// Pilih petugas dari master Daftar Petugas (nilainya id petugas)
const OfficerSelect = ({ value, onChange, options, disabled, hasError }) => (
  <Select value={value || ""} onChange={(e) => onChange(e.target.value)} disabled={disabled} error={hasError}>
    <option value="">-- Pilih petugas --</option>
    {options.map((o) => (
      <option key={o.id} value={o.id}>
        {o.name}
      </option>
    ))}
  </Select>
);

export default OfficerSelect;
