import React, { useRef, useState } from "react";
import { Download, Upload } from "lucide-react";
import { PINE, BORDER, BAD, CARD } from "../constants";
import { useLang } from "../i18n/LangContext";
import { exportBackup, readAnyBackupFile, applyBackup } from "../services/backup";
import { loadLastBackupAt } from "../services/storage";
import ConfirmPanel from "./ui/ConfirmPanel";

const fmtDate = (value) => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}.${d.getFullYear()}`;
};

// §13.7: один блок резервной копии на главном экране.
// Сохранить — полный бэкап v2; загрузить — full/match/training по kind.
export default function BackupControls({
  history = [],
  trainingHistory = [],
  exercises = [],
  testHistory = [],
  onImportMatch,
  onImportTraining,
  onImportTest,
  onRestoreFull,
}) {
  const { t } = useLang();
  const fileRef = useRef(null);
  const [status, setStatus] = useState(null);
  const [pendingFull, setPendingFull] = useState(null);
  const [busy, setBusy] = useState(false);
  const [lastBackup, setLastBackup] = useState(() => loadLastBackupAt());

  const handleExport = async () => {
    setBusy(true);
    setStatus(null);
    const res = await exportBackup();
    setBusy(false);
    if (res.ok) {
      setLastBackup(loadLastBackupAt());
      if (res.method === "filesystem+share") setStatus({ type: "ok", text: t("export_ok_share") });
      else if (res.method === "filesystem-only") setStatus({ type: "ok", text: t("export_ok_path", { path: res.path }) });
      else setStatus({ type: "ok", text: t("export_ok_download") });
    } else {
      setStatus({ type: "error", text: t("export_error") });
    }
  };

  const handleFilePicked = async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true);
    setStatus(null);
    const res = await readAnyBackupFile(file);
    setBusy(false);
    if (!res.ok) {
      setStatus({ type: "error", text: t(res.errorCode) });
      return;
    }
    if (res.kind === "full") {
      setPendingFull(res.data);
      return;
    }
    if (res.kind === "match") {
      if (onImportMatch) onImportMatch(res.record);
      setStatus({ type: "ok", text: t("match_added") });
      return;
    }
    if (res.kind === "training") {
      if (onImportTraining) onImportTraining(res.record);
      setStatus({ type: "ok", text: t("training_added") });
      return;
    }
    if (res.kind === "test") {
      if (onImportTest) onImportTest(res.record);
      setStatus({ type: "ok", text: t("test_added") });
    }
  };

  const confirmFullImport = () => {
    const res = applyBackup(pendingFull);
    setPendingFull(null);
    if (!res.ok) {
      setStatus({ type: "error", text: t("export_error") });
      return;
    }
    if (onRestoreFull) onRestoreFull();
    else window.location.reload();
  };

  return (
    <div className="rounded-lg border-2 p-3" style={{ borderColor: BORDER, backgroundColor: CARD }}>
      <div className="text-xs font-bold uppercase tracking-wide mb-2 opacity-70">{t("backup_title")}</div>
      <div className="grid grid-cols-2 gap-2">
        <button
          onClick={handleExport}
          disabled={busy}
          className="flex items-center justify-center gap-1.5 py-2 rounded-md font-bold text-white text-xs"
          style={{ backgroundColor: PINE, opacity: busy ? 0.6 : 1 }}
        >
          <Download size={13} /> {t("backup_save")}
        </button>
        <button
          onClick={() => fileRef.current && fileRef.current.click()}
          disabled={busy}
          className="flex items-center justify-center gap-1.5 py-2 rounded-md font-bold text-xs border-2"
          style={{ borderColor: PINE, color: PINE, opacity: busy ? 0.6 : 1 }}
        >
          <Upload size={13} /> {t("backup_load")}
        </button>
        <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={handleFilePicked} />
      </div>

      <div className="mt-2 text-[11px] opacity-70">
        {t("backup_status", { m: history.length, tr: trainingHistory.length, e: exercises.length, te: testHistory.length })}
        {" · "}
        {lastBackup ? t("backup_last", { date: fmtDate(lastBackup) }) : t("backup_never")}
      </div>

      <ConfirmPanel
        isOpen={pendingFull != null}
        title={pendingFull ? t("backup_confirm_full", {
          m: pendingFull.history?.length ?? 0,
          tr: pendingFull.trainingHistory?.length ?? 0,
          e: pendingFull.exercises?.length ?? 0,
          te: pendingFull.testHistory?.length ?? 0,
        }) : ""}
        confirmLabel={t("replace_btn")}
        cancelLabel={t("cancel")}
        onConfirm={confirmFullImport}
        onCancel={() => setPendingFull(null)}
      />

      {status && (
        <div className="mt-2 text-xs font-semibold" style={{ color: status.type === "error" ? BAD : PINE }}>
          {status.text}
        </div>
      )}
    </div>
  );
}
