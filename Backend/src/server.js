import "dotenv/config";
import app from "./app.js";
import { startStaleDraftCleanupJob } from "./jobs/cleanupStaleDrafts.js";
import { runMigrations } from "./config/migrate.js";

const PORT = process.env.PORT;
const DB_HOST = process.env.DB_HOST;

await runMigrations();

app.listen(PORT, () => {
  console.log(`Server running on port http://${DB_HOST}:${PORT}`);
  startStaleDraftCleanupJob();
});