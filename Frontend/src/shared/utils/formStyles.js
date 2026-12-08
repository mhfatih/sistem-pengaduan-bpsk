import { controlClass, checkboxClass as baseCheckbox } from "../../ui/styles";

// Kelas input/select/textarea standar, merah kalau field invalid. `ring` dipertahankan buat pemanggil lama
export const fieldClass = (hasError, { extra = "" } = {}) => controlClass(hasError, `py-2 ${extra}`.trim());

// Kotak centang/radio: kontrol bawaan browser berwarna aksen. Parameter warna dipertahankan untuk kompatibilitas.
export const checkboxClass = (_color, { extra = "" } = {}) => `${baseCheckbox} ${extra}`.trim();
