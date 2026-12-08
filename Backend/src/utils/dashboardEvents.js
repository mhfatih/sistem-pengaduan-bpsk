// Pembaruan dashboard secara real-time memakai Server-Sent Events (SSE).
// Yang dikirim hanya sinyal "ada perubahan"; datanya tetap diambil lewat /dashboard/summary sesuai hak akses pengguna.
const clients = new Set();
const HEARTBEAT_MS = 25000;

export const streamDashboard = (req, res) => {
  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no",
  });
  res.write("retry: 3000\n\n");
  clients.add(res);

  const heartbeat = setInterval(() => res.write(": ping\n\n"), HEARTBEAT_MS);
  req.on("close", () => {
    clearInterval(heartbeat);
    clients.delete(res);
  });
};

// Dipasang di rute pengaduan dan sidang: setiap perubahan data yang berhasil diberitahukan ke dashboard yang terbuka.
export const notifyDashboard = (req, res, next) => {
  if (req.method !== "GET") {
    res.on("finish", () => {
      if (res.statusCode >= 400) return;
      for (const client of clients) client.write("event: changed\ndata: 1\n\n");
    });
  }
  next();
};
