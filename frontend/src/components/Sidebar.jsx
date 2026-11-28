import React, { useRef, useState } from 'react';
import {
  Building2,
  Home,
  TrendingUp,
  IndianRupee,
  BarChart3,
  Database,
  UploadCloud,
  FileSpreadsheet,
  X,
  CheckCircle2,
  AlertCircle,
  Info,
  RotateCcw,
  Loader2,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: Home },
  { id: 'prediction', label: 'Cancellation Prediction', icon: TrendingUp },
  { id: 'revenue', label: 'Revenue Analysis', icon: IndianRupee },
  { id: 'performance', label: 'Model Performance', icon: BarChart3 },
  { id: 'dataset', label: 'Dataset', icon: Database },
];

function formatBytes(bytes) {
  if (!bytes && bytes !== 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function Sidebar({
  activeTab,
  onNavigate,
  datasetInfo,
  onUploadFile,
  onResetDataset,
  uploading,
  uploadStatus,
  mobileOpen,
  onCloseMobile,
}) {
  const fileInputRef = useRef(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [dragOver, setDragOver] = useState(false);

  const handleFilePick = (file) => {
    if (!file) return;
    setSelectedFile(file);
  };

  const handleLoadClick = async () => {
    if (!selectedFile || uploading) return;
    await onUploadFile(selectedFile);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFilePick(file);
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-xs lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 shrink-0 flex flex-col bg-gradient-to-b from-[#162447] via-[#1b2b4d] to-[#111c36] text-white shadow-xl transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between px-5 py-5 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/20 border border-blue-400/30 text-blue-300 shadow-inner">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-bold leading-snug tracking-tight text-white">
                Hotel Booking
              </div>
              <div className="text-[11px] font-medium text-blue-200/80">
                Cancellation Prediction
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onNavigate(item.id);
                  onCloseMobile();
                }}
                className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-blue-600 to-blue-500 text-white shadow-md shadow-blue-900/40'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-white' : 'text-blue-300/80'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Scrollable Upload & Info Section */}
        <div className="flex-1 overflow-y-auto px-4 pb-5 space-y-4">
          {/* Upload Dataset Card */}
          <div className="pt-2 border-t border-white/10">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-blue-200/90">
                Upload Dataset
              </span>
              {datasetInfo && datasetInfo.filename !== 'hotel_bookings.csv' && (
                <button
                  type="button"
                  onClick={onResetDataset}
                  disabled={uploading}
                  className="inline-flex items-center gap-1 text-[11px] text-blue-300 hover:text-white transition"
                  title="Restore built-in sample dataset"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset
                </button>
              )}
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              className={`rounded-xl bg-white p-3 text-slate-700 shadow-sm border-2 transition ${
                dragOver ? 'border-blue-400 bg-blue-50' : 'border-transparent'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={(e) => handleFilePick(e.target.files?.[0])}
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full flex items-center gap-2.5 text-left rounded-lg border border-dashed border-slate-300 bg-slate-50 hover:bg-blue-50/70 hover:border-blue-400 p-2.5 transition"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-600">
                  <UploadCloud className="h-4 w-4" />
                </div>
                <div className="text-[11px] leading-tight text-slate-600">
                  <span className="font-semibold text-slate-800 block">Choose CSV file</span>
                  Upload your hotel booking CSV to train &amp; analyze
                </div>
              </button>

              {selectedFile ? (
                <div className="mt-2.5 flex items-center justify-between gap-2 rounded-lg bg-slate-100 px-2.5 py-2 border border-slate-200">
                  <div className="flex items-center gap-2 min-w-0">
                    <FileSpreadsheet className="h-4 w-4 shrink-0 text-blue-600" />
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-slate-800">
                        {selectedFile.name}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {formatBytes(selectedFile.size)}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedFile(null);
                      if (fileInputRef.current) fileInputRef.current.value = '';
                    }}
                    className="rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                    aria-label="Clear selected file"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                datasetInfo && (
                  <div className="mt-2.5 flex items-center gap-2 rounded-lg bg-slate-50 px-2.5 py-1.5 border border-slate-200/80">
                    <FileSpreadsheet className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                    <div className="min-w-0">
                      <div className="truncate text-[11px] font-medium text-slate-700">
                        Active: {datasetInfo.filename}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {formatBytes(datasetInfo.fileSizeBytes)}
                      </div>
                    </div>
                  </div>
                )
              )}

              <button
                type="button"
                onClick={handleLoadClick}
                disabled={!selectedFile || uploading}
                className="mt-2.5 w-full inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
              >
                {uploading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Processing &amp; Training...
                  </>
                ) : (
                  'Load Dataset'
                )}
              </button>
            </div>

            {uploadStatus?.type === 'success' && (
              <div className="mt-2.5 flex items-center gap-2 rounded-xl bg-emerald-500/15 border border-emerald-400/30 px-3 py-2 text-xs font-medium text-emerald-200">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                <span>{uploadStatus.message}</span>
              </div>
            )}

            {uploadStatus?.type === 'error' && (
              <div className="mt-2.5 flex items-start gap-2 rounded-xl bg-red-500/15 border border-red-400/30 px-3 py-2 text-xs font-medium text-red-200">
                <AlertCircle className="h-4 w-4 shrink-0 text-red-400 mt-0.5" />
                <span>{uploadStatus.message}</span>
              </div>
            )}
          </div>

          {/* Dataset Information Card */}
          {datasetInfo && (
            <div className="rounded-xl bg-white/5 border border-white/10 p-3.5 space-y-2 text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-blue-200">
                <Info className="h-3.5 w-3.5 text-blue-400" />
                <span>Dataset Information</span>
              </div>
              <div className="space-y-1.5 text-slate-300">
                <div className="flex justify-between">
                  <span className="text-slate-400">Rows:</span>
                  <span className="font-semibold text-white">{datasetInfo.rows.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Columns:</span>
                  <span className="font-semibold text-white">{datasetInfo.columns}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400 shrink-0">Target column:</span>
                  <span className="font-mono text-[11px] font-semibold text-blue-300 truncate">
                    {datasetInfo.targetColumn}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Valid target rows:</span>
                  <span className="font-semibold text-emerald-300">
                    {datasetInfo.validTargetRows.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
