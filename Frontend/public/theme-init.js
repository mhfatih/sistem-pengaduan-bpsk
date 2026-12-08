(function () {
  try {
    // Default terang. Mode gelap hanya dipakai bila pengguna sendiri memilihnya lewat tombol tema (tersimpan di localStorage).
    if (localStorage.getItem("theme") === "dark") document.documentElement.classList.add("dark");
  } catch (e) {}
})();
