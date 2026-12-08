// Link pendek Maps nggak bawa koordinat, jadi form harus resolve lewat API backend sebelum disimpan
const SHORTLINK_HOSTS = ["maps.app.goo.gl", "goo.gl"];

export const isMapShortlink = (value) => {
  if (!value) return false;
  try {
    return SHORTLINK_HOSTS.includes(new URL(value.trim()).hostname);
  } catch {
    return false;
  }
};

// Terima teks bebas atau link Google Maps lalu ubah jadi URL embed. Google cuma embeddable lewat /maps/embed?pb=... atau /maps?q=...&output=embed; link /maps/place/... disusun ulang dari koordinat atau nama tempat
export const toMapEmbedUrl = (value) => {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;

  const isUrl = /^https?:\/\//i.test(trimmed);
  if (!isUrl) {
    return `https://www.google.com/maps?q=${encodeURIComponent(trimmed)}&output=embed`;
  }

  if (trimmed.includes("/maps/embed")) {
    return trimmed;
  }

  // "!3d<lat>!4d<lng>" adalah pin sebenarnya, sedangkan "@lat,lng" cuma titik tengah tampilan; cek yang pertama dulu
  const pinMatch = trimmed.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
  if (pinMatch) {
    return `https://www.google.com/maps?q=${pinMatch[1]},${pinMatch[2]}&output=embed`;
  }

  const coordMatch = trimmed.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (coordMatch) {
    return `https://www.google.com/maps?q=${coordMatch[1]},${coordMatch[2]}&output=embed`;
  }

  // Fallback: tarik nama tempat dari /maps/place/<nama>/
  const placeMatch = trimmed.match(/\/maps\/place\/([^/@]+)/);
  if (placeMatch) {
    const placeName = decodeURIComponent(placeMatch[1].replace(/\+/g, " "));
    return `https://www.google.com/maps?q=${encodeURIComponent(placeName)}&output=embed`;
  }

  // Bentuk lain yang gak dikenali -- coba tempelin output=embed apa adanya.
  const separator = trimmed.includes("?") ? "&" : "?";
  return `${trimmed}${separator}output=embed`;
};
