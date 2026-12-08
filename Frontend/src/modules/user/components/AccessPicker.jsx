import React, { useEffect, useState } from "react";
import { Save, X } from "lucide-react";
import { useToast } from "../../../shared/hooks/useToast";
import { Button, Badge, Field, Select, Card, CardHeader, CardBody } from "../../../ui";

// Pemilih beberapa item (role atau wilayah) per pengguna; `minimum` = jumlah minimal yang wajib terpilih
const AccessPicker = ({ icon, title, label, placeholder, hint, options, initialIds, tone, minimum = 0, minimumMessage, saveLabel, emptyText, onSave }) => {
  const toast = useToast();
  const [selectedIds, setSelectedIds] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setSelectedIds(initialIds);
  }, [initialIds]);

  const addItem = (e) => {
    const val = e.target.value;
    if (val && !selectedIds.includes(val)) setSelectedIds([...selectedIds, val]);
  };

  const removeItem = (id) => {
    if (minimum > 0 && selectedIds.length <= minimum) {
      toast.warning(minimumMessage);
      return;
    }
    setSelectedIds(selectedIds.filter((x) => x !== id));
  };

  const save = async () => {
    if (selectedIds.length < minimum) {
      toast.warning(minimumMessage);
      return;
    }
    try {
      setSubmitting(true);
      await onSave(selectedIds);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="flex flex-col">
      <CardHeader icon={icon} title={title} />
      <CardBody className="flex flex-1 flex-col justify-between gap-4">
        <div className="space-y-4">
          <Field label={label} hint={hint}>
            <Select value="" onChange={addItem} disabled={submitting}>
              <option value="" disabled>
                {placeholder}
              </option>
              {options
                .filter((o) => !selectedIds.includes(o.id))
                .map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
            </Select>
          </Field>

          <div>
            <p className="mb-2 text-sm font-medium text-ink">Terpilih ({selectedIds.length})</p>
            {selectedIds.length === 0 ? (
              <div className="rounded-control border border-dashed border-line-strong p-4 text-center text-sm text-faint">{emptyText}</div>
            ) : (
              <div className="flex flex-wrap gap-2 rounded-control border border-line bg-subtle/50 p-3">
                {selectedIds.map((id) => {
                  const target = options.find((o) => o.id === id);
                  return (
                    <Badge key={id} tone={tone} className="gap-1 pr-1">
                      {target ? target.name : "Memuat..."}
                      <button type="button" onClick={() => removeItem(id)} className="rounded-full p-0.5 transition hover:bg-black/10" aria-label="Lepas">
                        <X size={12} />
                      </button>
                    </Badge>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end">
          <Button variant="primary" icon={Save} loading={submitting} onClick={save}>
            {submitting ? "Menyimpan..." : saveLabel}
          </Button>
        </div>
      </CardBody>
    </Card>
  );
};

export default AccessPicker;
