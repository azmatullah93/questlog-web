import { useState, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useImports } from "../hooks/useData";
import { api } from "../lib/api";
import { getErrorMessage } from "../lib/errors";
import { useToast } from "../components/toast/ToastProvider";
import { SkeletonCard, SkeletonLine } from "../components/ui/Skeleton";
import { PageHeader } from "../components/layout/PageHeader";
import { Modal } from "../components/ui/Modal";

export default function ImportsPage() {
  const { data, isPending } = useImports();
  const qc = useQueryClient();
  const { push } = useToast();
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [previewData, setPreviewData] = useState<any>(null);
  const [editableRows, setEditableRows] = useState<any[] | null>(null);
  const [showManualForm, setShowManualForm] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    setUploading(true);
    try {
      await api.imports.upload(file);
      qc.invalidateQueries({ queryKey: ["imports"] });
    } catch (e) { push("error", { message: getErrorMessage(e, "Upload failed") }); }
    setUploading(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault(); setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  const loadPreview = async (id: string) => {
    if (selectedId === id) { setSelectedId(null); setEditableRows(null); return; }
    setSelectedId(id);
    try {
      const res = await api.imports.preview(id);
      setPreviewData(res);
      if (res.parseStatus === "PARSED" && Array.isArray(res.parsedSummary)) {
        setEditableRows([...res.parsedSummary]);
      }
    } catch (e) { push("error", { message: getErrorMessage(e, "Could not load the preview") }); }
  };

  const updateCell = (rowIdx: number, key: string, value: string) => {
    if (!editableRows) return;
    const updated = [...editableRows];
    updated[rowIdx] = { ...updated[rowIdx], [key]: value };
    setEditableRows(updated);
  };

  const removeRow = (rowIdx: number) => {
    if (!editableRows) return;
    setEditableRows(editableRows.filter((_, i) => i !== rowIdx));
  };

  const addRow = () => {
    if (!editableRows || editableRows.length === 0) return;
    const template = { ...editableRows[0] };
    for (const k of Object.keys(template)) template[k] = "";
    setEditableRows([...editableRows, template]);
  };

  const handleApply = async () => {
    if (!selectedId) return;
    try {
      await api.imports.apply(selectedId);
      setSelectedId(null); setPreviewData(null);
      qc.invalidateQueries({ queryKey: ["imports","schedule","learningPath","sideQuests"] });
    } catch (e) { push("error", { message: getErrorMessage(e, "Could not apply the import") }); }
  };

  const handleReject = async () => {
    if (!rejectId) return;
    try {
      await api.imports.reject(rejectId);
      setRejectId(null); setSelectedId(null); setPreviewData(null); setEditableRows(null);
      qc.invalidateQueries({ queryKey: ["imports"] });
    } catch (e) { push("error", { message: getErrorMessage(e, "Could not reject the import") }); }
  };

  const STATUS: Record<string, string> = { PENDING: "bg-amber-400/15 text-amber-400", PARSED: "bg-teal-400/15 text-teal-400", FAILED: "bg-coral-400/15 text-coral-400" };

  return (
    <div className="space-y-6">
      <PageHeader title="Imports" description="Bring in a schedule, learning path, or quest document and review it before applying changes." />

      {/* Drop zone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        className={`border-2 border-dashed rounded-xl p-4 sm:p-8 text-center transition-colors ${dragOver ? "border-gold-400 bg-gold-500/5" : "border-surface-600 bg-surface-800 hover:border-surface-500"}`}
      >
        <input type="file" ref={fileRef} onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }} className="hidden" accept=".xlsx,.csv,.pdf,.docx,.txt" />
        {uploading ? (
          <div className="flex items-center justify-center gap-2"><div className="w-5 h-5 border-2 border-gold-500 border-t-transparent rounded-full animate-spin" /><span className="text-slate-400">Uploading...</span></div>
        ) : (
          <button onClick={() => fileRef.current?.click()} className="flex flex-col items-center gap-2 w-full">
            <span className="text-4xl">📁</span>
            <span className="text-slate-300 font-medium">Drop a file or click to browse</span>
            <span className="text-slate-500 text-xs">.xlsx .csv .pdf .docx .txt — up to 10MB</span>
          </button>
        )}
      </div>

      {/* Past imports */}
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs font-mono text-slate-500 uppercase tracking-wider">{data ? `${data.length} imports` : ""}</span>
        <button onClick={() => { setShowManualForm(!showManualForm); setSelectedId(null); setEditableRows(null); }} className="text-xs text-gold-400 hover:underline">{showManualForm ? "Hide manual form" : "+ Add manually"}</button>
      </div>

      {showManualForm && <ManualBulkForm onDone={() => { setShowManualForm(false); qc.invalidateQueries({ queryKey: ["imports","schedule","learningPath","sideQuests"] }); }} />}

      {isPending ? (
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <SkeletonCard key={i}><SkeletonLine width="w-2/3" /><SkeletonLine width="w-1/3" /></SkeletonCard>
          ))}
        </div>
      ) : (!data || data.length === 0) ? (
        <div className="text-center py-8 bg-surface-800 border border-surface-700 rounded-xl">
          <p className="text-slate-400 text-lg">📦 No documents imported yet</p>
          <p className="text-slate-500 text-sm mt-1">Drop a spreadsheet, PDF, or text file to auto-populate your schedule, learning path, or side quests.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {data.map((doc: any) => (
            <div key={doc.id}>
              <button
                onClick={() => loadPreview(doc.id)}
                className="w-full flex items-center gap-3 p-3 rounded-lg bg-surface-800 border border-surface-700 hover:border-surface-500 text-left transition-colors"
              >
                <span className="text-xl">📄</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-white truncate">{doc.originalFilename}</p>
                  <p className="text-xs text-slate-500">{doc.mimeType} • {new Date(doc.createdAt).toLocaleDateString()}</p>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS[doc.parseStatus] ?? "bg-slate-400/15 text-slate-400"}`}>{doc.parseStatus}</span>
              </button>

              {/* Preview panel */}
              {selectedId === doc.id && previewData && (
                <div className="mt-2 ml-4 border-l-2 border-surface-600 pl-4 space-y-3">
                  {doc.parseStatus === "PARSED" && editableRows ? (
                    <>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs text-slate-500 italic">Edit cells inline before applying (click a value to edit)</span>
                        <button onClick={addRow} className="text-xs text-teal-400 hover:underline">+ Row</button>
                      </div>
                      <div className="max-h-80 overflow-y-auto bg-surface-900 rounded-lg border border-surface-700">
                        <table className="w-full text-xs">
                          <thead><tr className="bg-surface-800">{editableRows.length > 0 ? Object.keys(editableRows[0]).map((k: string) => <th key={k} className="p-2 text-left text-slate-400 font-medium">{k}</th>) : null}</tr></thead>
                          <tbody>
                            {editableRows.map((row: any, i: number) => (
                              <tr key={i} className="border-t border-surface-700 group">
                                {Object.keys(row).map((k: string) => (
                                  <td key={k} className="p-0">
                                    <input
                                      value={row[k] ?? ""}
                                      onChange={(e) => updateCell(i, k, e.target.value)}
                                      className="w-full bg-transparent p-2 text-slate-300 font-mono text-xs focus:outline-none focus:bg-surface-800 hover:bg-surface-700/50"
                                    />
                                  </td>
                                ))}
                                <td className="p-1 opacity-0 group-hover:opacity-100"><button onClick={() => removeRow(i)} className="text-coral-400 text-xs px-1">✕</button></td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <div className="flex gap-2">
                        <button onClick={handleApply} className="px-4 py-1.5 bg-teal-500/15 text-teal-400 text-sm rounded-lg hover:bg-teal-500/25 font-medium">✓ Apply</button>
                        <button onClick={() => setRejectId(doc.id)} className="px-4 py-1.5 bg-coral-400/15 text-coral-400 text-sm rounded-lg hover:bg-coral-400/25 font-medium">✕ Reject</button>
                      </div>
                    </>
                  ) : doc.parseStatus === "PARSED" && !editableRows ? (
                    <div className="bg-coral-400/10 border border-coral-400/20 rounded-lg p-3">
                      <p className="text-sm text-coral-400">Parse failed</p>
                      <p className="text-xs text-coral-300 mt-1">{previewData.parsedSummary?.error ?? "Unknown error"}</p>
                      <button onClick={() => setRejectId(doc.id)} className="mt-2 px-3 py-1 bg-coral-400/15 text-coral-400 text-xs rounded-lg">Dismiss</button>
                    </div>
                  ) : (
                    <p className="text-sm text-amber-400">Still processing...</p>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <Modal open={Boolean(rejectId)} onClose={() => setRejectId(null)} title="Reject this import?">
        <p className="text-sm leading-6 text-slate-400">The uploaded file and its parsed data will be permanently deleted.</p>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><button type="button" onClick={() => setRejectId(null)} className="min-h-11 rounded-xl border border-surface-600 px-4 text-sm font-semibold text-slate-300 hover:border-slate-400">Cancel</button><button type="button" onClick={() => void handleReject()} className="min-h-11 rounded-xl bg-coral-400 px-4 text-sm font-semibold text-surface-950 hover:bg-coral-300">Delete import</button></div>
      </Modal>
    </div>
  );
}

function ManualBulkForm({ onDone }: { onDone: () => void }) {
  const [jsonText, setJsonText] = useState(`[\n  { "type": "block", "key": "custom", "title": "My Block", "startTime": 480, "endTime": 540, "category": "STACK_LEARNING", "baseXP": 50 }\n]`);
  const [mode, setMode] = useState<"schedule" | "sideQuests">("schedule");
  const qc = useQueryClient();
  const { push } = useToast();

  const handleSubmit = async () => {
    try {
      const rows = JSON.parse(jsonText);
      if (!Array.isArray(rows)) throw new Error("Must be an array");
      if (mode === "schedule") {
        await api.schedule.bulkCreateBlocks(rows);
        qc.invalidateQueries({ queryKey: ["schedule"] });
      } else {
        await api.sideQuests.bulkCreate(rows);
        qc.invalidateQueries({ queryKey: ["sideQuests"] });
      }
      onDone();
    } catch (e) {
      push("error", { message: getErrorMessage(e, "Invalid JSON") });
    }
  };

  return (
    <div className="bg-surface-800 border border-surface-700 rounded-xl p-3 sm:p-4 mb-4 space-y-3">
      <div className="flex items-center gap-3">
        <h3 className="text-sm font-display font-semibold text-white">Manual Bulk Add</h3>
        <select value={mode} onChange={(e) => setMode(e.target.value as any)} className="bg-surface-900 border border-surface-600 rounded px-2 py-1 text-xs text-slate-300">
          <option value="schedule">Schedule Blocks</option>
          <option value="sideQuests">Side Quests</option>
        </select>
      </div>
      <p className="text-xs text-slate-500">Paste a JSON array of {mode === "schedule" ? "blocks ({ key, title, startTime, endTime, category, baseXP? })" : "side quests ({ title, description?, xpReward? })"} objects.</p>
      <textarea value={jsonText} onChange={(e) => setJsonText(e.target.value)} className="w-full h-32 bg-surface-900 border border-surface-600 rounded-lg p-3 text-xs text-slate-300 font-mono focus:outline-none focus:border-gold-500" spellCheck={false} />
      <div className="flex gap-2">
        <button onClick={handleSubmit} className="px-3 py-1.5 bg-teal-500/15 text-teal-400 text-sm rounded-lg hover:bg-teal-500/25 font-medium">Submit</button>
        <button onClick={onDone} className="px-3 py-1.5 text-slate-400 text-sm">Cancel</button>
      </div>
    </div>
  );
}
