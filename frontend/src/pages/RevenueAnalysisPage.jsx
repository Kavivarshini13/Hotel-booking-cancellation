import React, { useEffect, useState } from 'react';
import {
  Wallet,
  AlertOctagon,
  ShieldCheck,
  Calendar,
  BarChart3,
  TrendingUp,
  Table2,
  Calculator,
  Info,
  AlertCircle,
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
  LineChart,
  Line,
  Legend,
} from 'recharts';
import { calculateRevenueExposure } from '../api';

const CURRENCIES = {
  INR: { symbol: '₹', label: '₹ INR' },
  USD: { symbol: '$', label: '$ USD' },
  EUR: { symbol: '€', label: '€ EUR' },
};

function formatCompact(val, symbol) {
  const num = Number(val) || 0;
  if (num >= 1_000_000) return `${symbol}${(num / 1_000_000).toFixed(2)}M`;
  if (num >= 1_000) return `${symbol}${(num / 1_000).toFixed(1)}K`;
  return `${symbol}${num.toLocaleString()}`;
}

export default function RevenueAnalysisPage({ revenue }) {
  const [currency, setCurrency] = useState('INR');
  const [calcProb, setCalcProb] = useState(78);
  const [calcPrice, setCalcPrice] = useState(2000);
  const [calcNights, setCalcNights] = useState(3);
  const [calcResult, setCalcResult] = useState({
    totalBookingValue: 6000,
    estimatedRevenueExposure: 4680,
    riskLevel: 'High',
  });
  const [calcError, setCalcError] = useState('');
  const [calculating, setCalculating] = useState(false);

  const symbol = CURRENCIES[currency].symbol;

  const handleCalculate = async (e) => {
    if (e) e.preventDefault();
    setCalcError('');
    setCalculating(true);
    try {
      const res = await calculateRevenueExposure({
        cancellationProbability: Number(calcProb),
        roomPricePerNight: Number(calcPrice),
        totalNights: Number(calcNights),
      });
      setCalcResult(res);
    } catch (err) {
      setCalcError(err.message || 'Calculation failed');
    } finally {
      setCalculating(false);
    }
  };

  useEffect(() => {
    handleCalculate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!revenue) return null;

  const statusChartData = revenue.revenueByStatus.map((item) => ({
    ...item,
    color: item.status === 'Cancelled' ? '#ef4444' : '#22c55e',
    label: `${formatCompact(item.revenue, symbol)} (${item.pct}%)`,
  }));

  const kpis = [
    {
      label: 'Total Estimated Booking Revenue',
      value: `${symbol}${Math.round(revenue.totalEstimatedRevenue).toLocaleString()}`,
      sub: 'Combined gross reservation value',
      icon: Wallet,
      cardClass: 'bg-white border-blue-100',
      iconClass: 'bg-indigo-100 text-indigo-600',
      valueClass: 'text-slate-900',
    },
    {
      label: 'Estimated Revenue at Risk',
      value: `${symbol}${Math.round(revenue.estimatedRevenueAtRisk).toLocaleString()}`,
      sub: `${revenue.revenueAtRiskPct}% from cancellations`,
      icon: AlertOctagon,
      cardClass: 'bg-gradient-to-br from-red-50/90 to-white border-red-200/80',
      iconClass: 'bg-red-100 text-red-600',
      valueClass: 'text-red-600',
    },
    {
      label: 'Estimated Secured Revenue',
      value: `${symbol}${Math.round(revenue.estimatedSecuredRevenue).toLocaleString()}`,
      sub: `${revenue.securedRevenuePct}% retained revenue`,
      icon: ShieldCheck,
      cardClass: 'bg-gradient-to-br from-emerald-50/90 to-white border-emerald-200/80',
      iconClass: 'bg-emerald-100 text-emerald-600',
      valueClass: 'text-emerald-600',
    },
    {
      label: 'Average Booking Value per Night',
      value: `${symbol}${Math.round(revenue.avgBookingValuePerNight).toLocaleString()}`,
      sub: 'Mean ADR across bookings',
      icon: Calendar,
      cardClass: 'bg-gradient-to-br from-sky-50/90 to-white border-sky-200/80',
      iconClass: 'bg-sky-100 text-sky-600',
      valueClass: 'text-slate-900',
    },
  ];

  const riskBadgeStyle =
    calcResult.riskLevel === 'High'
      ? 'bg-red-50 border-red-200 text-red-700'
      : calcResult.riskLevel === 'Medium'
      ? 'bg-amber-50 border-amber-200 text-amber-700'
      : 'bg-emerald-50 border-emerald-200 text-emerald-700';

  return (
    <div className="space-y-5">
      {/* Currency Switcher */}
      <div className="flex justify-end">
        <div className="inline-flex items-center rounded-xl bg-white border border-slate-200 p-1 shadow-xs">
          {Object.entries(CURRENCIES).map(([code, meta]) => (
            <button
              key={code}
              type="button"
              onClick={() => setCurrency(code)}
              className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                currency === code
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {meta.label}
            </button>
          ))}
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className={`rounded-2xl border p-4 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.06)] ${kpi.cardClass}`}
            >
              <div className="flex items-start gap-2.5">
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${kpi.iconClass}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-medium text-slate-500 leading-tight">{kpi.label}</div>
                  <div className={`mt-1 text-lg sm:text-xl xl:text-[19px] 2xl:text-2xl font-extrabold tracking-tight tabular-nums ${kpi.valueClass}`}>
                    {kpi.value}
                  </div>
                  <div className="mt-0.5 text-[11px] font-medium text-slate-500 leading-snug">{kpi.sub}</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* 3 Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Revenue by Booking Status */}
        <div className="card-surface p-5">
          <div className="flex items-center gap-2 mb-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <BarChart3 className="h-4 w-4" />
            </div>
            <h2 className="text-sm font-bold text-slate-900">Revenue by Booking Status</h2>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusChartData} margin={{ top: 26, right: 12, left: 4, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="status" tick={{ fill: '#475569', fontSize: 12, fontWeight: 600 }} />
                <YAxis
                  tick={{ fill: '#64748b', fontSize: 11 }}
                  tickFormatter={(v) => formatCompact(v, symbol)}
                />
                <Tooltip
                  formatter={(value) => [`${symbol}${Math.round(value).toLocaleString()}`, 'Revenue']}
                  contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0' }}
                />
                <Bar dataKey="revenue" radius={[8, 8, 0, 0]} maxBarSize={76}>
                  {statusChartData.map((item) => (
                    <Cell key={item.status} fill={item.color} />
                  ))}
                  <LabelList
                    dataKey="label"
                    position="top"
                    style={{ fill: '#1e293b', fontSize: 11, fontWeight: 700 }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Revenue at Risk by Market Segment */}
        <div className="card-surface p-5">
          <div className="flex items-center gap-2 mb-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <BarChart3 className="h-4 w-4" />
            </div>
            <h2 className="text-sm font-bold text-slate-900">Revenue at Risk by Market Segment</h2>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={revenue.revenueAtRiskBySegment}
                layout="vertical"
                margin={{ top: 5, right: 45, left: 10, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                <XAxis
                  type="number"
                  tickCount={5}
                  tick={{ fill: '#64748b', fontSize: 10 }}
                  tickFormatter={(v) => formatCompact(v, symbol)}
                />
                <YAxis
                  type="category"
                  dataKey="segment"
                  width={95}
                  tick={{ fill: '#334155', fontSize: 11, fontWeight: 500 }}
                />
                <Tooltip
                  formatter={(value) => [`${symbol}${Math.round(value).toLocaleString()}`, 'At Risk']}
                  contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0' }}
                />
                <Bar dataKey="revenueAtRisk" fill="#f59e0b" radius={[0, 6, 6, 0]} maxBarSize={22}>
                  <LabelList
                    dataKey="revenueAtRisk"
                    position="right"
                    formatter={(v) => formatCompact(v, symbol)}
                    style={{ fill: '#334155', fontSize: 10, fontWeight: 700 }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Revenue Trend by Month */}
        <div className="card-surface p-5">
          <div className="flex items-center gap-2 mb-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <TrendingUp className="h-4 w-4" />
            </div>
            <h2 className="text-sm font-bold text-slate-900">Revenue Trend by Month</h2>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={revenue.revenueTrendByMonth} margin={{ top: 10, right: 12, left: 4, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 10 }} />
                <YAxis
                  tick={{ fill: '#64748b', fontSize: 10 }}
                  tickFormatter={(v) => formatCompact(v, symbol)}
                />
                <Tooltip
                  formatter={(value, name) => [`${symbol}${Math.round(value).toLocaleString()}`, name]}
                  contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Line
                  type="monotone"
                  dataKey="cancelledRevenue"
                  name="Cancelled Revenue"
                  stroke="#ef4444"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="notCancelledRevenue"
                  name="Secured Revenue"
                  stroke="#22c55e"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Row: Top 10 High-Risk Bookings & Revenue Exposure Calculator */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Top 10 High-Risk Table */}
        <div className="xl:col-span-7 card-surface overflow-hidden">
          <div className="flex items-center gap-2 px-5 py-4 border-b border-slate-100">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <Table2 className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Top 10 High-Risk Bookings by Revenue Exposure
              </h2>
              <p className="text-xs text-slate-500">
                Scored with the active ML model using predicted cancellation probability
              </p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-3 font-semibold">#</th>
                  <th className="px-3 py-3 font-semibold">Booking ID</th>
                  <th className="px-3 py-3 font-semibold">Hotel Type</th>
                  <th className="px-3 py-3 font-semibold">Lead Time</th>
                  <th className="px-3 py-3 font-semibold">Total Nights</th>
                  <th className="px-3 py-3 font-semibold">Avg Room Price ({symbol})</th>
                  <th className="px-3 py-3 font-semibold">Cancel Prob.</th>
                  <th className="px-3 py-3 font-semibold text-right">Est. Revenue at Risk ({symbol})</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {revenue.topHighRiskBookings.map((b, i) => (
                  <tr key={`${b.bookingId}-${i}`} className="hover:bg-blue-50/40">
                    <td className="px-3 py-2.5 font-semibold text-slate-500">{i + 1}</td>
                    <td className="px-3 py-2.5 font-mono font-semibold text-slate-800">{b.bookingId}</td>
                    <td className="px-3 py-2.5 text-slate-700">{b.hotelType}</td>
                    <td className="px-3 py-2.5 text-slate-700">{b.leadTime} d</td>
                    <td className="px-3 py-2.5 text-slate-700">{b.totalNights}</td>
                    <td className="px-3 py-2.5 text-slate-700">
                      {symbol}{Math.round(b.avgRoomPrice).toLocaleString()}
                    </td>
                    <td className="px-3 py-2.5 font-semibold text-slate-800">
                      {(b.cancellationProbability * 100).toFixed(0)}%
                    </td>
                    <td className="px-3 py-2.5 text-right font-bold text-red-600 bg-red-50/60">
                      {symbol}{Math.round(b.estimatedRevenueAtRisk).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Revenue Exposure Calculator */}
        <div className="xl:col-span-5 card-surface p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-4 pb-3 border-b border-slate-100">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                <Calculator className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">Revenue Exposure Calculator</h2>
                <p className="text-xs text-slate-500">Estimate expected revenue at risk for any booking</p>
              </div>
            </div>

            <form onSubmit={handleCalculate} className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-slate-600">
                    Cancellation Probability (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.5"
                    value={calcProb}
                    onChange={(e) => setCalcProb(e.target.value)}
                    className="w-20 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-right text-xs font-bold text-slate-800 focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="1"
                  value={calcProb}
                  onChange={(e) => setCalcProb(Number(e.target.value))}
                  className="w-full accent-blue-600 cursor-pointer"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Room Price per Night ({symbol})
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="50"
                    value={calcPrice}
                    onChange={(e) => setCalcPrice(e.target.value)}
                    className="input-field font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Total Nights</label>
                  <input
                    type="number"
                    min="1"
                    max="60"
                    value={calcNights}
                    onChange={(e) => setCalcNights(e.target.value)}
                    className="input-field font-semibold"
                  />
                </div>
              </div>

              {calcError && (
                <div className="flex items-center gap-2 rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{calcError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={calculating}
                className="w-full rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 px-4 py-2.5 text-sm font-bold text-white shadow-md shadow-blue-600/20 hover:from-blue-700 hover:to-blue-800 transition"
              >
                {calculating ? 'Calculating...' : 'Calculate Revenue Exposure'}
              </button>
            </form>

            {/* Results */}
            <div className="mt-5 grid grid-cols-3 gap-2.5">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-center">
                <div className="text-[11px] font-medium text-slate-500">Total Booking Value</div>
                <div className="mt-1 text-lg font-extrabold text-slate-900">
                  {symbol}{Math.round(calcResult.totalBookingValue).toLocaleString()}
                </div>
              </div>
              <div className="rounded-xl border border-red-200 bg-red-50/70 p-3 text-center">
                <div className="text-[11px] font-medium text-red-600">Est. Revenue Exposure</div>
                <div className="mt-1 text-lg font-extrabold text-red-600">
                  {symbol}{Math.round(calcResult.estimatedRevenueExposure).toLocaleString()}
                </div>
              </div>
              <div className={`rounded-xl border p-3 text-center ${riskBadgeStyle}`}>
                <div className="text-[11px] font-medium opacity-80">Risk Level</div>
                <div className="mt-1 text-lg font-extrabold">{calcResult.riskLevel}</div>
              </div>
            </div>
          </div>

          <div className="mt-4 flex items-start gap-2 rounded-xl bg-blue-50/80 border border-blue-100 p-3 text-[11px] text-slate-600">
            <Info className="h-4 w-4 shrink-0 text-blue-600 mt-0.5" />
            <div>
              <span className="font-semibold text-slate-800">
                Revenue Exposure = Cancellation Probability × Room Price per Night × Total Nights.
              </span>{' '}
              This is an expected financial risk estimate and not a guaranteed revenue loss.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
