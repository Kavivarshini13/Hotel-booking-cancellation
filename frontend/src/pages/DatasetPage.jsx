import React, { useEffect, useState } from 'react';
import {
  Database,
  Search,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  ChevronLeft,
  ChevronRight,
  Columns,
  AlertCircle,
  Loader2,
  Info,
} from 'lucide-react';
import { fetchDatasetPage } from '../api';

export default function DatasetPage({ datasetInfo, formOptions }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [hotel, setHotel] = useState('all');
  const [status, setStatus] = useState('all');
  const [sortBy, setSortBy] = useState('');
  const [sortDir, setSortDir] = useState('asc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [showSchema, setShowSchema] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await fetchDatasetPage({
          page,
          pageSize,
          search: debouncedSearch,
          hotel,
          status,
          sortBy,
          sortDir,
        });
        if (active) setData(res);
      } catch (err) {
        if (active) setError(err.message || 'Failed to load dataset.');
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [page, pageSize, debouncedSearch, hotel, status, sortBy, sortDir, datasetInfo?.filename, datasetInfo?.rows]);

  const handleSort = (col) => {
    if (sortBy === col) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(col);
      setSortDir('asc');
    }
    setPage(1);
  };

  const totalMissing = (data?.schema || []).reduce((acc, s) => acc + s.missingCount, 0);

  return (
    <div className="space-y-5">
      {/* Top Dataset Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card-surface p-4">
          <div className="text-xs font-medium text-slate-500">Total Rows</div>
          <div className="mt-1 text-2xl font-extrabold text-slate-900">
            {(data?.totalRows ?? datasetInfo?.rows ?? 0).toLocaleString()}
          </div>
        </div>
        <div className="card-surface p-4">
          <div className="text-xs font-medium text-slate-500">Total Columns</div>
          <div className="mt-1 text-2xl font-extrabold text-blue-600">
            {data?.totalColumns ?? datasetInfo?.columns ?? 0}
          </div>
        </div>
        <div className="card-surface p-4">
          <div className="text-xs font-medium text-slate-500">Missing Values (Cells)</div>
          <div className="mt-1 text-2xl font-extrabold text-amber-600">
            {totalMissing.toLocaleString()}
          </div>
        </div>
        <div className="card-surface p-4">
          <div className="text-xs font-medium text-slate-500">Target Column</div>
          <div className="mt-1 text-lg font-mono font-extrabold text-emerald-600 truncate">
            {data?.targetColumn ?? datasetInfo?.targetColumn ?? '—'}
          </div>
        </div>
      </div>

      {/* Column Schema & Missing Values */}
      <div className="card-surface overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <Columns className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Dataset Information &amp; Column Schema
              </h2>
              <p className="text-xs text-slate-500">
                Column names, data types, missing values, and unique value counts
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowSchema((s) => !s)}
            className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 transition"
          >
            {showSchema ? 'Hide Schema' : 'Show Schema'}
          </button>
        </div>

        {showSchema && data?.schema && (
          <div className="max-h-72 overflow-auto">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-slate-50 text-slate-600 border-b border-slate-200 z-10">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">#</th>
                  <th className="px-4 py-2.5 font-semibold">Column Name</th>
                  <th className="px-4 py-2.5 font-semibold">Data Type</th>
                  <th className="px-4 py-2.5 font-semibold">Missing Values</th>
                  <th className="px-4 py-2.5 font-semibold">Unique Values</th>
                  <th className="px-4 py-2.5 font-semibold">Sample Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.schema.map((col, idx) => (
                  <tr key={col.name} className="hover:bg-blue-50/40">
                    <td className="px-4 py-2 text-slate-400 font-mono">{idx + 1}</td>
                    <td className="px-4 py-2 font-mono font-semibold text-slate-800">{col.name}</td>
                    <td className="px-4 py-2">
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-700">
                        {col.dtype}
                      </span>
                    </td>
                    <td className="px-4 py-2">
                      {col.missingCount > 0 ? (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                          {col.missingCount.toLocaleString()} ({col.missingPct}%)
                        </span>
                      ) : (
                        <span className="text-emerald-600 font-medium">0 (0%)</span>
                      )}
                    </td>
                    <td className="px-4 py-2 text-slate-700">{col.uniqueCount.toLocaleString()}</td>
                    <td className="px-4 py-2 text-slate-500 max-w-[180px] truncate">
                      {col.sampleValue}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Full Dataset Table */}
      <div className="card-surface overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <Database className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Complete Dataset Explorer</h2>
              <p className="text-xs text-slate-500">
                Search, filter, sort columns, and browse all records
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search any value..."
                className="w-48 sm:w-56 rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs focus:border-blue-500 focus:bg-white focus:outline-none"
              />
            </div>

            <select
              value={hotel}
              onChange={(e) => {
                setHotel(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none"
            >
              <option value="all">All Hotel Types</option>
              {(formOptions?.hotels || ['City Hotel', 'Resort Hotel']).map((h) => (
                <option key={h} value={h}>{h}</option>
              ))}
            </select>

            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="cancelled">Cancelled Only</option>
              <option value="not_cancelled">Not Cancelled Only</option>
            </select>

            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none"
            >
              {[15, 20, 50, 100].map((n) => (
                <option key={n} value={n}>{n} / page</option>
              ))}
            </select>
          </div>
        </div>

        {error && (
          <div className="m-4 flex items-center gap-2 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="overflow-x-auto relative min-h-[260px]">
          {loading && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/70 backdrop-blur-[1px]">
              <div className="flex items-center gap-2 rounded-xl bg-white border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm">
                <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
                Loading rows...
              </div>
            </div>
          )}

          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-3.5 py-3 font-semibold">#</th>
                {(data?.columns || []).map((col) => {
                  const isSorted = sortBy === col;
                  return (
                    <th key={col} className="px-3 py-3 font-semibold whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleSort(col)}
                        className="inline-flex items-center gap-1 hover:text-blue-600 transition"
                      >
                        <span>{col}</span>
                        {isSorted ? (
                          sortDir === 'asc' ? (
                            <ArrowUp className="h-3 w-3 text-blue-600" />
                          ) : (
                            <ArrowDown className="h-3 w-3 text-blue-600" />
                          )
                        ) : (
                          <ArrowUpDown className="h-3 w-3 text-slate-300" />
                        )}
                      </button>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {!loading && (!data?.rows || data.rows.length === 0) ? (
                <tr>
                  <td
                    colSpan={(data?.columns?.length || 1) + 1}
                    className="px-4 py-12 text-center text-slate-500"
                  >
                    <div className="inline-flex items-center gap-2">
                      <Info className="h-4 w-4 text-slate-400" />
                      No matching rows found for the current filters.
                    </div>
                  </td>
                </tr>
              ) : (
                (data?.rows || []).map((row, idx) => (
                  <tr key={idx} className="hover:bg-blue-50/40">
                    <td className="px-3.5 py-2.5 font-mono text-slate-400">
                      {(page - 1) * pageSize + idx + 1}
                    </td>
                    {(data?.columns || []).map((col) => (
                      <td key={col} className="px-3 py-2.5 text-slate-700 whitespace-nowrap">
                        {String(row[col])}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {data && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-5 py-3.5 border-t border-slate-100 bg-slate-50/50 text-xs text-slate-600">
            <div>
              Showing{' '}
              <span className="font-bold text-slate-900">
                {data.totalFiltered === 0 ? 0 : (page - 1) * pageSize + 1}
              </span>{' '}
              to{' '}
              <span className="font-bold text-slate-900">
                {Math.min(page * pageSize, data.totalFiltered).toLocaleString()}
              </span>{' '}
              of <span className="font-bold text-slate-900">{data.totalFiltered.toLocaleString()}</span>{' '}
              matching records
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage(1)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-semibold hover:bg-slate-100 disabled:opacity-40"
              >
                First
              </button>
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-semibold hover:bg-slate-100 disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </button>
              <span className="px-2.5 font-semibold text-slate-800">
                Page {page} / {data.totalPages}
              </span>
              <button
                type="button"
                disabled={page >= data.totalPages}
                onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-semibold hover:bg-slate-100 disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={page >= data.totalPages}
                onClick={() => setPage(data.totalPages)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-semibold hover:bg-slate-100 disabled:opacity-40"
              >
                Last
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
