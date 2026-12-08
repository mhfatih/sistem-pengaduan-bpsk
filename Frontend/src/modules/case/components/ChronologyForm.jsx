import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Save, Clock, Scale } from "lucide-react";
import { updateChronology } from "../api";
import { fetchNextStepPath } from "../utils/caseSteps";
import LoadingOverlay from "../../../shared/components/LoadingOverlay";
import { useToast } from "../../../shared/hooks/useToast";
import { Button, Card, CardHeader, CardBody, Checkbox, Field, FieldError, FieldHint, Input, Textarea, cn } from "../../../ui";

const DEMAND_OPTIONS = ["Penggantian barang/jasa", "Pengembalian uang", "Perawatan kesehatan", "Pemberian santunan", "Teguran kepada pelaku usaha"];

const ChronologyForm = ({ id, chronologyData, onRefresh, backTo }) => {
  const navigate = useNavigate();
  const toast = useToast();
  const [formData, setFormData] = useState({ chronology: "", demand_type: "" });

  // Pilihan kotak centang dan isian kustom
  const [selectedDemands, setSelectedDemands] = useState([]);
  const [customMoril, setCustomMoril] = useState("");
  const [customLainnya, setCustomLainnya] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (chronologyData) {
      const dbDemand = chronologyData.demand_type || "";
      setFormData({ chronology: chronologyData.chronology || "", demand_type: dbDemand });

      // Teks yang dipisah koma dari DB dikembalikan ke state UI
      if (dbDemand) {
        const items = dbDemand.split(", ").map((item) => item.trim());
        const standardSelected = items.filter((item) => DEMAND_OPTIONS.includes(item));
        const morilItem = items.find((item) => item.startsWith("Moril: "));
        const lainItem = items.find((item) => item.startsWith("Lain-lain: "));

        const initialSelected = [...standardSelected];
        if (morilItem) {
          initialSelected.push("Moril");
          setCustomMoril(morilItem.replace("Moril: ", ""));
        }
        if (lainItem) {
          initialSelected.push("Lain-lain");
          setCustomLainnya(lainItem.replace("Lain-lain: ", ""));
        }
        setSelectedDemands(initialSelected);
      }
    }
  }, [chronologyData]);

  // Gabungkan pilihan dan isian kustom menjadi satu teks berpisah koma untuk formData.demand_type
  useEffect(() => {
    const result = [];
    selectedDemands.forEach((demand) => {
      if (demand === "Moril") {
        if (customMoril.trim()) result.push(`Moril: ${customMoril.trim()}`);
      } else if (demand === "Lain-lain") {
        if (customLainnya.trim()) result.push(`Lain-lain: ${customLainnya.trim()}`);
      } else {
        result.push(demand);
      }
    });
    setFormData((prev) => ({ ...prev, demand_type: result.join(", ") }));
  }, [selectedDemands, customMoril, customLainnya]);

  const clearError = (key) => setErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));

  const toggleDemand = (option) => {
    setSelectedDemands((prev) => (prev.includes(option) ? prev.filter((item) => item !== option) : [...prev, option]));
    clearError("demand_type");
  };

  const handleSave = async (e) => {
    e.preventDefault();

    const newErrors = {};
    if (selectedDemands.length === 0) newErrors.demand_type = "Pilih minimal satu tipe tuntutan";
    if (selectedDemands.includes("Moril") && !customMoril.trim()) newErrors.custom_moril = "Detail tuntutan moril wajib diisi";
    if (selectedDemands.includes("Lain-lain") && !customLainnya.trim()) newErrors.custom_lainnya = "Detail tuntutan lainnya wajib diisi";
    if (!formData.chronology.trim()) newErrors.chronology = "Kronologi kejadian wajib diisi";

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      toast.warning("Mohon periksa kembali data yang ditandai merah");
      return;
    }
    setErrors({});

    try {
      setSubmitting(true);
      await updateChronology(id, formData);
      if (onRefresh) await onRefresh();

      toast.success("Kronologi berhasil diperbarui");
      navigate(await fetchNextStepPath(id));
    } catch (err) {
      toast.error("Gagal memperbarui kronologi: " + err.message);
      setSubmitting(false);
    }
  };

  return (
    <>
      <LoadingOverlay show={submitting} title="Menyimpan kronologi dan tuntutan..." message="Mohon tunggu sebentar, data sedang diperbarui." />

      <form onSubmit={handleSave} className="space-y-6" noValidate>
        <Card>
          <CardHeader icon={Scale} title="Tipe tuntutan" subtitle="Bisa memilih lebih dari satu" />
          <CardBody>
            <div className={cn("grid gap-3 rounded-card border p-4 md:grid-cols-2", errors.demand_type ? "border-bad" : "border-line")}>
              {DEMAND_OPTIONS.map((option) => (
                <Checkbox key={option} label={option} checked={selectedDemands.includes(option)} onChange={() => toggleDemand(option)} disabled={submitting} />
              ))}

              <div className="space-y-2 border-t border-line pt-3 md:col-span-2">
                <Checkbox label="Moril (isi sendiri)" checked={selectedDemands.includes("Moril")} onChange={() => toggleDemand("Moril")} disabled={submitting} />
                {selectedDemands.includes("Moril") && (
                  <Field error={errors.custom_moril}>
                    <Input
                      value={customMoril}
                      onChange={(e) => {
                        setCustomMoril(e.target.value);
                        clearError("custom_moril");
                      }}
                      disabled={submitting}
                      error={!!errors.custom_moril}
                      placeholder="Masukkan tuntutan moril (misal: permohonan maaf di media massa)"
                    />
                  </Field>
                )}
              </div>

              <div className="space-y-2 border-t border-line pt-3 md:col-span-2">
                <Checkbox label="Lain-lain (isi sendiri)" checked={selectedDemands.includes("Lain-lain")} onChange={() => toggleDemand("Lain-lain")} disabled={submitting} />
                {selectedDemands.includes("Lain-lain") && (
                  <Field error={errors.custom_lainnya}>
                    <Input
                      value={customLainnya}
                      onChange={(e) => {
                        setCustomLainnya(e.target.value);
                        clearError("custom_lainnya");
                      }}
                      disabled={submitting}
                      error={!!errors.custom_lainnya}
                      placeholder="Masukkan tuntutan lainnya..."
                    />
                  </Field>
                )}
              </div>
            </div>
            <FieldHint>Pilih hal yang Anda harapkan dari penyelesaian sengketa ini, misalnya ganti rugi atau pengembalian dana.</FieldHint>
            <FieldError>{errors.demand_type}</FieldError>
          </CardBody>
        </Card>

        <Card>
          <CardHeader icon={Clock} title="Kronologi kejadian" subtitle="Runtutan peristiwa dari awal" />
          <CardBody>
            <Field
              label="Kronologi kejadian lengkap"
              required
              error={errors.chronology}
              hint="Ceritakan dari awal: kapan dan di mana kejadiannya, apa yang terjadi, dan upaya yang sudah Anda lakukan. Rincian kerugian cukup ditulis di langkah Pengaduan."
            >
              <Textarea
                rows={7}
                value={formData.chronology}
                onChange={(e) => {
                  setFormData((prev) => ({ ...prev, chronology: e.target.value }));
                  clearError("chronology");
                }}
                disabled={submitting}
                error={!!errors.chronology}
                placeholder="Tuliskan runtutan kejadian perkara di sini secara jelas..."
              />
            </Field>
          </CardBody>
        </Card>

        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <Button onClick={() => navigate(backTo || `/cases/${id}/view`)} disabled={submitting}>
            Batal
          </Button>
          <Button type="submit" variant="primary" icon={Save} loading={submitting}>
            Simpan
          </Button>
        </div>
      </form>
    </>
  );
};

export default ChronologyForm;
