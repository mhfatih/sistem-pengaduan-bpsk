import * as repo from "../repository/repository.js";
import * as workAreaRepo from "../../workArea/repository/repository.js";
import { v4 as uuidv4 } from "uuid";

export const getAll = async (page, perPage, search, work_area_id) => {
  const offset = (page - 1) * perPage;

  const data = await repo.getAll(perPage, offset, search, work_area_id);
  const total = await repo.countAll(search, work_area_id);

  return { data, meta: { total, per_page: perPage, current_page: page, first_page: 1, last_page: Math.ceil(total / perPage) } };
};

export const getOptions = async () => {
  return repo.getOptions();
};

export const getById = async (id) => {
    const data = await repo.getById(id);
    if (!data) throw new Error("Data not found");
    return data;
};

export const create = async (work_area_id, name, description) => {
    if (!name) throw new Error("Nama wajib diisi");
    if (!work_area_id) throw new Error("Wilayah kerja wajib diisi");

    const work_area = await workAreaRepo.getById(work_area_id);
    if (!work_area) throw new Error("Wilayah kerja tidak ditemukan");

    const existing = await repo.getByNameInWorkArea(work_area_id, name);
    if (existing) throw new Error("Nama kabupaten/kota sudah digunakan di wilayah kerja ini");

    const id = uuidv4();
    return repo.create(id, work_area_id, name, description);
};

export const update = async (id, work_area_id, name, description) => {
    if (!name) throw new Error("Nama wajib diisi");
    if (!work_area_id) throw new Error("Wilayah kerja wajib diisi");

    const data = await repo.getById(id);
    if (!data) throw new Error("Data not found");

    const work_area = await workAreaRepo.getById(work_area_id);
    if (!work_area) throw new Error("Wilayah kerja tidak ditemukan");

    if (work_area_id !== data.work_area_id || name !== data.name) {
        const existing = await repo.getByNameInWorkArea(work_area_id, name);
        if (existing && existing.id !== id) throw new Error("Nama kabupaten/kota sudah digunakan di wilayah kerja ini");
    }

    await repo.update(id, work_area_id, name, description);
    return await repo.getById(id);
};

export const remove = async (id) => {
    const data = await repo.getById(id);
    if (!data) throw new Error("Data not found");

    // cases dan case_reporteds ON DELETE CASCADE ke cities, dicek terpisah karena city_id keduanya independen
    const [caseCount, reportedCount] = await Promise.all([
        repo.countCases(id),
        repo.countCaseReporteds(id),
    ]);
    if (caseCount > 0 || reportedCount > 0) {
        throw new Error("Kabupaten/Kota tidak bisa dihapus karena masih memiliki data pengaduan atau pihak terlapor terkait. Alihkan data tersebut ke kabupaten/kota lain terlebih dahulu.");
    }

    await repo.remove(id);
    return true;
};
