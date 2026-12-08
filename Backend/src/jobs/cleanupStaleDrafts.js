import * as caseRepo from "../modules/case/repository/repository.js";
import * as courtRepo from "../modules/court/repository/repository.js";
import * as chatRepo from "../modules/chat/repository/repository.js";

const STALE_DRAFT_DAYS = 30;
const CHAT_LOG_DAYS = 90; // samakan dengan keterangan di tab Log pertanyaan
const CHECK_INTERVAL_MS = 24 * 60 * 60 * 1000; // sekali sehari

// Draft yang 30 hari nggak disentuh dihapus biar nggak numpuk (kasus dan agenda sidang). Status lain nggak disentuh
export const runStaleDraftCleanup = async () => {
  try {
    const deleted = await caseRepo.deleteStaleDrafts(STALE_DRAFT_DAYS);
    if (deleted > 0) {
      console.log(`[cleanup] Menghapus ${deleted} draft kasus yang gak disentuh lebih dari ${STALE_DRAFT_DAYS} hari.`);
    }
  } catch (err) {
    console.error("[cleanup] Gagal membersihkan draft kasus lama:", err.message);
  }

  try {
    const deletedCourts = await courtRepo.deleteStaleDrafts(STALE_DRAFT_DAYS);
    if (deletedCourts > 0) {
      console.log(`[cleanup] Menghapus ${deletedCourts} draft agenda sidang yang gak disentuh lebih dari ${STALE_DRAFT_DAYS} hari.`);
    }
  } catch (err) {
    console.error("[cleanup] Gagal membersihkan draft agenda sidang lama:", err.message);
  }

  try {
    const deletedLogs = await chatRepo.removeOldLogs(CHAT_LOG_DAYS);
    if (deletedLogs > 0) {
      console.log(`[cleanup] Menghapus ${deletedLogs} log chatbot yang berumur lebih dari ${CHAT_LOG_DAYS} hari.`);
    }
  } catch (err) {
    console.error("[cleanup] Gagal membersihkan log chatbot lama:", err.message);
  }
};

export const startStaleDraftCleanupJob = () => {
  runStaleDraftCleanup();
  setInterval(runStaleDraftCleanup, CHECK_INTERVAL_MS);
};
