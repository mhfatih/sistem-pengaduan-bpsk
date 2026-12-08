import React from "react";
import { Switch } from "../../../ui";

const SwitchCard = ({ icon: Icon, title, description, checked, onChange, disabled }) => (
  <div className="flex items-center justify-between gap-4 rounded-card border border-line bg-subtle/50 p-3.5">
    <div className="flex min-w-0 items-start gap-3">
      {Icon && <Icon size={16} className="mt-0.5 shrink-0 text-accent" />}
      <div className="min-w-0">
        <p className="text-sm font-medium text-ink">{title}</p>
        <p className="mt-0.5 text-xs text-muted">{description}</p>
      </div>
    </div>
    <Switch checked={checked} onChange={onChange} disabled={disabled} label={title} />
  </div>
);

export default SwitchCard;
