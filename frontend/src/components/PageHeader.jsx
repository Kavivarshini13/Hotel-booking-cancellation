import React from 'react';
import { Database, Sparkles } from 'lucide-react';

export default function PageHeader({ title, subtitle, datasetInfo }) {
  return (
    <header className="relative overflow-hidden rounded-2xl border border-blue-100 bg-gradient-to-r from-white via-[#f7faff] to-[#e9f1ff] shadow-[0_4px_24px_-6px_rgba(37,99,235,0.12)] mb-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="px-6 py-5 z-10 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 border border-blue-200/80 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700 mb-2">
            <Sparkles className="w-3 h-3" />
            <span>Hotel Booking Cancellation Prediction &amp; Revenue Analysis System</span>
          </div>
          <h1 className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-slate-900 leading-tight">
            {title}
          </h1>
          <p className="mt-1 text-sm text-slate-600">{subtitle}</p>
          {datasetInfo && (
            <div className="mt-2.5 inline-flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1 rounded-md bg-white/90 border border-slate-200 px-2 py-0.5 font-medium text-slate-700 shadow-sm">
                <Database className="w-3.5 h-3.5 text-blue-600" />
                {datasetInfo.filename}
              </span>
              <span>•</span>
              <span>{datasetInfo.rows.toLocaleString()} rows</span>
              <span>•</span>
              <span>{datasetInfo.columns} columns</span>
            </div>
          )}
        </div>

        <div className="relative h-28 md:h-36 md:w-[340px] lg:w-[410px] shrink-0 overflow-hidden">
          <div className="absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-[#eef4ff] to-transparent z-10 hidden md:block" />
          <img
            src="/hotel-banner.jpg"
            alt="Luxury Resort Hotel"
            className="h-full w-full object-cover object-center"
          />
        </div>
      </div>
    </header>
  );
}
