import React, { useMemo, useState } from 'react';
import {
  CalendarCheck2,
  XCircle,
  CheckCircle2,
  Layers,
  FileCheck2,
  BarChart3,
  PieChart as PieIcon,
  Table2,
  Search,
  ArrowRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  LabelList,
  PieChart,
  Pie,
} from 'recharts';

export default function OverviewPage({ overview, onNavigateDataset }) {
  const [searchTerm, setSearchTerm] = useState('');

  const barData = useMemo(() => {
    if (!overview) return [];
    return [
      {
        status: 'Cancelled',
        count: overview.cancelledBookings,
        pct: overview.cancelledPct,
        label: `${overview.cancelledBookings.toLocaleString()} (${overview.cancelledPct}%)`,
        color: '#ef4444',
      },
      {
        status: 'Not Cancelled',
        count: overview.notCancelledBookings,
        pct: overview.notCancelledPct,
        label: `${overview.notCancelledBookings.toLocaleString()} (${overview.notCancelledPct}%)`,
        color: '#22c55e',
      },
    ];
  }, [overview]);

  const filteredPreview = useMemo(() => {
    if (!overview?.previewRows) return [];
    const q = searchTerm.trim().toLowerCase();
    if (!q) return overview.previewRows;
    return overview.previewRows.filter((row) =>
      Object.values(row).some((v) => String(v).toLowerCase().includes(q))
    );
  }, [overview, searchTerm]);

  if (!overview) return null;

  const kpis = [
    {
      label: 'Total Bookings',
      value: overview.totalBookings.toLocaleString(),
      sub: 'All dataset records',
      icon: CalendarCheck2,
      cardClass: 'bg-white border-blue-100',
      iconClass: 'bg-blue-100 text-blue-600',
      valueClass: 'text-slate-900',
    },
    {
      label: 'Cancelled Bookings',
      value: overview.cancelledBookings.toLocaleString(),
      sub: `${overview.cancelledPct}% cancellation rate`,
      icon: XCircle,
      cardClass: 'bg-gradient-to-br from-red-50/90 to-white border-red-200/80',
      iconClass: 'bg-red-100 text-red-600',
      valueClass: 'text-red-600',
    },
    {
      label: 'Not Cancelled Bookings',
      value: overview.notCancelledBookings.toLocaleString(),
      sub: `${overview.notCancelledPct}% retained stays`,
      icon: CheckCircle2,
      cardClass: 'bg-gradient-to-br from-emerald-50/90 to-white border-emerald-200/80',
      iconClass: 'bg-emerald-100 text-emerald-600',
      valueClass: 'text-emerald-600',
    },
    {
      label: 'Total Features (Columns)',
      value: overview.totalFeatures,
      sub: 'Dataset attributes',
      icon: Layers,
      cardClass: 'bg-gradient-to-br from-indigo-50/80 to-white border-indigo-200/70',
      iconClass: 'bg-indigo-100 text-indigo-600',
      valueClass: 'text-slate-900',
    },
    {
      label: `Valid Target Rows`,
      value: overview.validTargetRows.toLocaleString(),
      sub: `Target: ${overview.targetColumn}`,
      icon: FileCheck2,
      cardClass: 'bg-gradient-to-br from-amber-50/80 to-white border-amber-200/70',
      iconClass: 'bg-amber-100 text-amber-600',
      valueClass: 'text-slate-900',
    },
  ];

  return (
    <div className="space-y-5">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className={`rounded-2xl border p-4 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.06)] transition hover:-translate-y-0.5 ${kpi.cardClass}`}
            >
              <div className="flex items-start gap-2.5">
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${kpi.iconClass}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-medium text-slate-500 leading-tight">{kpi.label}</div>
                  <div className={`mt-1 text-xl xl:text-[22px] font-extrabold tracking-tight ${kpi.valueClass}`}>
                    {kpi.value}
                  </div>
                  <div className="mt-0.5 text-[11px] font-medium text-slate-500 leading-snug">{kpi.sub}</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Bar Chart */}
        <div className="card-surface p-5">
          <div className="flex items-center gap-2 mb-4">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <BarChart3 className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Booking Status Distribution</h2>
              <p className="text-xs text-slate-500">Comparison of cancelled vs retained bookings</p>
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} margin={{ top: 28, right: 20, left: 10, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="status" tick={{ fill: '#475569', fontSize: 12, fontWeight: 600 }} />
                <YAxis
                  tick={{ fill: '#64748b', fontSize: 11 }}
                  tickFormatter={(v) => v.toLocaleString()}
                />
                <Tooltip
                  formatter={(value, _name, item) => [
                    `${Number(value).toLocaleString()} (${item.payload.pct}%)`,
                    'Bookings',
                  ]}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 10px 25px -5px rgba(15,23,42,0.1)',
                  }}
                />
                <Bar dataKey="count" radius={[10, 10, 0, 0]} maxBarSize={110}>
                  {barData.map((entry) => (
                    <Cell key={entry.status} fill={entry.color} />
                  ))}
                  <LabelList
                    dataKey="label"
                    position="top"
                    style={{ fill: '#1e293b', fontSize: 12, fontWeight: 700 }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Donut Chart */}
        <div className="card-surface p-5">
          <div className="flex items-center gap-2 mb-4">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <PieIcon className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Booking Status Percentage</h2>
              <p className="text-xs text-slate-500">Share of cancelled vs non-cancelled reservations</p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-4 h-auto sm:h-72">
            <div className="relative h-64 w-full sm:w-3/5">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={barData}
                    dataKey="count"
                    nameKey="status"
                    cx="50%"
                    cy="50%"
                    innerRadius="58%"
                    outerRadius="85%"
                    paddingAngle={3}
                  >
                    {barData.map((entry) => (
                      <Cell key={entry.status} fill={entry.color} stroke="none" />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value, name, item) => [
                      `${Number(value).toLocaleString()} (${item.payload.pct}%)`,
                      name,
                    ]}
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #e2e8f0',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xl font-extrabold text-slate-900">
                  {overview.totalBookings.toLocaleString()}
                </span>
                <span className="text-[11px] font-medium text-slate-500">Total Bookings</span>
              </div>
            </div>

            <div className="w-full sm:w-2/5 space-y-3">
              {barData.map((item) => (
                <div
                  key={item.status}
                  className="flex items-start gap-2.5 rounded-xl border border-slate-100 bg-slate-50/80 p-3"
                >
                  <span
                    className="mt-1 h-3 w-3 shrink-0 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  <div>
                    <div className="text-sm font-bold text-slate-800">{item.status}</div>
                    <div className="text-xs font-semibold text-slate-600">
                      {item.count.toLocaleString()} ({item.pct}%)
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Dataset Preview Table (First 10 Rows) */}
      <div className="card-surface overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <Table2 className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Dataset Preview (First 10 Rows)</h2>
              <p className="text-xs text-slate-500">
                Showing first 12 columns of the active dataset
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search preview..."
                className="w-48 sm:w-56 rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={onNavigateDataset}
              className="inline-flex items-center gap-1 rounded-xl bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 transition"
            >
              Full Dataset
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">#</th>
                {overview.previewColumns.map((col) => (
                  <th key={col} className="px-3.5 py-3 font-semibold whitespace-nowrap">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredPreview.length === 0 ? (
                <tr>
                  <td
                    colSpan={overview.previewColumns.length + 1}
                    className="px-4 py-8 text-center text-slate-500"
                  >
                    No preview rows match &ldquo;{searchTerm}&rdquo;.
                  </td>
                </tr>
              ) : (
                filteredPreview.map((row, idx) => (
                  <tr key={idx} className="hover:bg-blue-50/40 transition-colors">
                    <td className="px-4 py-2.5 font-mono text-slate-400">{idx + 1}</td>
                    {overview.previewColumns.map((col) => (
                      <td key={col} className="px-3.5 py-2.5 text-slate-700 whitespace-nowrap">
                        {col === overview.targetColumn ? (
                          <span
                            className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                              String(row[col]) === '1' ||
                              String(row[col]).toLowerCase().includes('cancel')
                                ? 'bg-red-100 text-red-700'
                                : 'bg-emerald-100 text-emerald-700'
                            }`}
                          >
                            {String(row[col])}
                          </span>
                        ) : (
                          String(row[col])
                        )}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
