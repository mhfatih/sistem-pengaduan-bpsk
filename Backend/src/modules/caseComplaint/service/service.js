import * as repo from "../repository/repository.js";
import { replaceFile } from "../../../utils/file.util.js";
import { assertOwnerOrWorkAreaAccess } from "../../../utils/access.util.js";

export const getData = async (id, user) => {
  const data = await repo.getData(id);
  if (!data) throw new Error("Data not found");

  assertOwnerOrWorkAreaAccess(user, data);

  return data;
};

export const update = async (id, complaint_type, complaint_date, complaint_time, complaint_location, complaint_loss, complaint_statement, complaint_receipt, complaint_witness, complaint_witness_relation, complaint_evidence, user, files = {}, removeFlags = {}) => {
  const data = await repo.getData(id);
  if (!data) throw new Error("Data not found");

  const allowedStatus = ["Draft", "Rejected"];
  if (!allowedStatus.includes(data.status)) throw new Error("Invalid status");

  assertOwnerOrWorkAreaAccess(user, data);

  const willHaveEvidenceFile = files.complaint_evidence_file || (data.complaint_evidence_file && !removeFlags.complaint_evidence_file);
  const willHaveReceiptFile = files.complaint_receipt_file || (data.complaint_receipt_file && !removeFlags.complaint_receipt_file);

  if (!complaint_type) throw new Error("Tipe Pengaduan wajib dipilih");
  if (!complaint_location) throw new Error("Lokasi Kejadian wajib diisi");
  if (!complaint_date) throw new Error("Tanggal Kejadian wajib diisi");
  if (!complaint_time) throw new Error("Waktu Kejadian wajib diisi");
  // Kejadian tidak boleh di masa depan (acuan waktu WIB).
  const nowWib = new Date(Date.now() + 7 * 3600 * 1000).toISOString();
  const dateStr = String(complaint_date).slice(0, 10);
  if (dateStr > nowWib.slice(0, 10)) throw new Error("Tanggal Kejadian tidak boleh melewati hari ini");
  if (dateStr === nowWib.slice(0, 10) && String(complaint_time).slice(0, 5) > nowWib.slice(11, 16)) {
    throw new Error("Waktu Kejadian tidak boleh melewati waktu sekarang");
  }
  if (!complaint_receipt) throw new Error("Jenis Nota/Bon wajib dipilih");
  if (!complaint_witness) throw new Error("Wajib dipilih apakah ada saksi");
  if (complaint_witness === "Ada" && !complaint_witness_relation) throw new Error("Hubungan Saksi wajib diisi");
  if (!complaint_evidence) throw new Error("Wajib dipilih apakah ada bukti lainnya");
  if (!complaint_loss) throw new Error("Jenis Kerugian wajib dipilih minimal satu");
  if (!complaint_statement) throw new Error("Rincian kerugian wajib diisi");
  if (!willHaveReceiptFile) throw new Error("Berkas Nota/Bon wajib diunggah");
  // Bukti lainnya wajib dilampiri berkas kalau dinyatakan ada (selain "Tidak Ada").
  if (complaint_evidence !== "Tidak Ada" && !willHaveEvidenceFile) throw new Error("Berkas bukti lainnya wajib diunggah");

  const complaint_receipt_file = replaceFile(data.complaint_receipt_file, files.complaint_receipt_file, removeFlags.complaint_receipt_file);
  // Kalau bukti lainnya diubah menjadi "Tidak Ada", berkas lama ikut dibuang.
  const complaint_evidence_file =
    complaint_evidence === "Tidak Ada"
      ? replaceFile(data.complaint_evidence_file, undefined, true)
      : replaceFile(data.complaint_evidence_file, files.complaint_evidence_file, removeFlags.complaint_evidence_file);

  await repo.update(id, complaint_type, complaint_date, complaint_time, complaint_location, complaint_loss, complaint_statement, complaint_receipt, complaint_witness, complaint_witness_relation, complaint_evidence, complaint_receipt_file, complaint_evidence_file);
  return await repo.getData(id);
};
