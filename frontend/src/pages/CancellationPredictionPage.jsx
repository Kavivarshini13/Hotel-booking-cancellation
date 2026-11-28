import React, { useEffect, useState } from 'react';
import {
  FileText,
  Target,
  Gauge,
  AlertTriangle,
  ShieldCheck,
  Lightbulb,
  Settings2,
  ListChecks,
  BarChart2,
  CalendarX2,
  CalendarCheck2,
  Loader2,
} from 'lucide-react';
import { predictCancellation } from '../api';

const DEFAULT_FORM = {
  hotel: 'Resort Hotel',
  lead_time: 85,
  arrival_date_year: 2016,
  arrival_date_month: 'July',
  arrival_date_week_number: 27,
  adults: 2,
  children: 0,
  babies: 0,
  meal: 'BB',
  country: 'PRT',
  market_segment: 'Online TA',
  distribution_channel: 'TA/TO',
  reserved_room_type: 'A',
  assigned_room_type: 'A',
  previous_cancellations: 0,
  previous_bookings_not_canceled: 0,
  customer_type: 'Transient',
  total_of_special_requests: 0,
};

function ProbabilityGauge({ probability }) {
  const clamped = Math.max(0, Math.min(100, Number(probability) || 0));
  const radius = 84;
  const circumference = Math.PI * radius;
  const dashOffset = circumference * (1 - clamped / 100);

  let strokeColor = '#22c55e';
  if (clamped >= 65) strokeColor = '#ef4444';
  else if (clamped >= 35) strokeColor = '#f59e0b';

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-56 h-32 flex items-end justify-center">
        <svg viewBox="0 0 210 120" className="w-full h-full overflow-visible">
          <path
            d="M 21 105 A 84 84 0 0 1 189 105"
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="18"
            strokeLinecap="round"
          />
          {clamped > 0.2 && (
            <path
              d="M 21 105 A 84 84 0 0 1 189 105"
              fill="none"
              stroke={strokeColor}
              strokeWidth="18"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              style={{ transition: 'stroke-dashoffset 0.55s ease, stroke 0.35s ease' }}
            />
          )}
        </svg>
        <div className="absolute bottom-2 flex flex-col items-center">
          <span className="text-3xl font-extrabold tracking-tight" style={{ color: strokeColor }}>
            {clamped.toFixed(1)}%
          </span>
          <span className="text-[11px] font-medium text-slate-500">Cancellation Probability</span>
        </div>
      </div>
      <div className="mt-1 flex w-48 justify-between text-[11px] font-semibold text-slate-400">
        <span>0%</span>
        <span>50%</span>
        <span>100%</span>
      </div>
    </div>
  );
}

export default function CancellationPredictionPage({
  formOptions,
  modelPerformance,
  selectedModel,
  onSelectModel,
}) {
  const [form, setForm] = useState(DEFAULT_FORM);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const runPrediction = async (bookingPayload, modelKey) => {
    setLoading(true);
    setError('');
    try {
      const res = await predictCancellation({
        ...bookingPayload,
        model: modelKey,
      });
      setResult(res);
    } catch (err) {
      setError(err.message || 'Failed to predict cancellation risk.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runPrediction(form, selectedModel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedModel, modelPerformance?.testSampleCount]);

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    runPrediction(form, selectedModel);
  };

  const applyPreset = (type) => {
    if (type === 'high') {
      const highSample = {
        ...DEFAULT_FORM,
        hotel: 'City Hotel',
        lead_time: 185,
        market_segment: 'Online TA',
        previous_cancellations: 1,
        total_of_special_requests: 0,
      };
      setForm(highSample);
      runPrediction(highSample, selectedModel);
    } else {
      const lowSample = {
        ...DEFAULT_FORM,
        hotel: 'Resort Hotel',
        lead_time: 7,
        market_segment: 'Direct',
        distribution_channel: 'Direct',
        previous_cancellations: 0,
        previous_bookings_not_canceled: 2,
        reserved_room_type: 'A',
        assigned_room_type: 'D',
        total_of_special_requests: 2,
      };
      setForm(lowSample);
      runPrediction(lowSample, selectedModel);
    }
  };

  const opts = formOptions || {
    hotels: ['Resort Hotel', 'City Hotel'],
    years: [2015, 2016, 2017],
    months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    meals: ['BB', 'FB', 'HB', 'SC', 'Undefined'],
    countries: ['PRT', 'GBR', 'FRA', 'ESP', 'DEU', 'USA', 'IND'],
    marketSegments: ['Online TA', 'Offline TA/TO', 'Groups', 'Direct', 'Corporate', 'Complementary', 'Aviation'],
    distributionChannels: ['TA/TO', 'Direct', 'Corporate', 'GDS'],
    roomTypes: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'],
    assignedRoomTypes: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'],
    customerTypes: ['Transient', 'Transient-Party', 'Contract', 'Group'],
  };

  const modelsMap = modelPerformance?.models || {};
  const activeModelMeta = modelsMap[selectedModel];

  const riskStyles = {
    High: {
      box: 'bg-gradient-to-br from-red-50 to-white border-red-200',
      title: 'text-red-700',
      badge: 'bg-red-100 text-red-700',
      desc: 'This booking has a high probability of being cancelled. Consider proactive retention outreach.',
    },
    Medium: {
      box: 'bg-gradient-to-br from-amber-50 to-white border-amber-200',
      title: 'text-amber-700',
      badge: 'bg-amber-100 text-amber-700',
      desc: 'Moderate cancellation risk detected. Send a pre-arrival reminder and confirm stay details.',
    },
    Low: {
      box: 'bg-gradient-to-br from-emerald-50 to-white border-emerald-200',
      title: 'text-emerald-700',
      badge: 'bg-emerald-100 text-emerald-700',
      desc: 'Low probability of cancellation. Reservation appears stable with strong stay commitment.',
    },
  };
  const currentRisk = riskStyles[result?.riskLevel || 'Low'];

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
      {/* Left: Booking Form */}
      <form onSubmit={handleSubmit} className="xl:col-span-5 card-surface p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <FileText className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Enter Booking Details</h2>
              <p className="text-xs text-slate-500">Provide reservation parameters to score risk</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => applyPreset('high')}
              className="rounded-lg bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-100 transition"
            >
              High-Risk Sample
            </button>
            <button
              type="button"
              onClick={() => applyPreset('low')}
              className="rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-600 hover:bg-emerald-100 transition"
            >
              Low-Risk Sample
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Hotel Type</label>
            <select
              className="input-field"
              value={form.hotel}
              onChange={(e) => handleChange('hotel', e.target.value)}
            >
              {opts.hotels.map((h) => (
                <option key={h} value={h}>{h}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Lead Time (days)</label>
            <input
              type="number"
              min="0"
              max="730"
              className="input-field"
              value={form.lead_time}
              onChange={(e) => handleChange('lead_time', Number(e.target.value))}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Arrival Date Year</label>
            <select
              className="input-field"
              value={form.arrival_date_year}
              onChange={(e) => handleChange('arrival_date_year', Number(e.target.value))}
            >
              {opts.years.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Arrival Date Month</label>
            <select
              className="input-field"
              value={form.arrival_date_month}
              onChange={(e) => handleChange('arrival_date_month', e.target.value)}
            >
              {opts.months.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Arrival Date Week Number</label>
            <input
              type="number"
              min="1"
              max="53"
              className="input-field"
              value={form.arrival_date_week_number}
              onChange={(e) => handleChange('arrival_date_week_number', Number(e.target.value))}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Adults</label>
            <input
              type="number"
              min="1"
              max="10"
              className="input-field"
              value={form.adults}
              onChange={(e) => handleChange('adults', Number(e.target.value))}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Children</label>
            <input
              type="number"
              min="0"
              max="10"
              className="input-field"
              value={form.children}
              onChange={(e) => handleChange('children', Number(e.target.value))}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Babies</label>
            <input
              type="number"
              min="0"
              max="5"
              className="input-field"
              value={form.babies}
              onChange={(e) => handleChange('babies', Number(e.target.value))}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Meal Type</label>
            <select
              className="input-field"
              value={form.meal}
              onChange={(e) => handleChange('meal', e.target.value)}
            >
              {opts.meals.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Country</label>
            <select
              className="input-field"
              value={form.country}
              onChange={(e) => handleChange('country', e.target.value)}
            >
              {opts.countries.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Market Segment</label>
            <select
              className="input-field"
              value={form.market_segment}
              onChange={(e) => handleChange('market_segment', e.target.value)}
            >
              {opts.marketSegments.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Distribution Channel</label>
            <select
              className="input-field"
              value={form.distribution_channel}
              onChange={(e) => handleChange('distribution_channel', e.target.value)}
            >
              {opts.distributionChannels.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Reserved Room Type</label>
            <select
              className="input-field"
              value={form.reserved_room_type}
              onChange={(e) => handleChange('reserved_room_type', e.target.value)}
            >
              {opts.roomTypes.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Assigned Room Type</label>
            <select
              className="input-field"
              value={form.assigned_room_type}
              onChange={(e) => handleChange('assigned_room_type', e.target.value)}
            >
              {opts.assignedRoomTypes.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Previous Cancellations</label>
            <input
              type="number"
              min="0"
              max="50"
              className="input-field"
              value={form.previous_cancellations}
              onChange={(e) => handleChange('previous_cancellations', Number(e.target.value))}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Previous Bookings Not Cancelled
            </label>
            <input
              type="number"
              min="0"
              max="100"
              className="input-field"
              value={form.previous_bookings_not_canceled}
              onChange={(e) => handleChange('previous_bookings_not_canceled', Number(e.target.value))}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Customer Type</label>
            <select
              className="input-field"
              value={form.customer_type}
              onChange={(e) => handleChange('customer_type', e.target.value)}
            >
              {opts.customerTypes.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Total Special Requests</label>
            <input
              type="number"
              min="0"
              max="10"
              className="input-field"
              value={form.total_of_special_requests}
              onChange={(e) => handleChange('total_of_special_requests', Number(e.target.value))}
            />
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="mt-5 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 px-4 py-3 text-sm font-bold text-white shadow-md shadow-blue-600/20 hover:from-blue-700 hover:to-blue-800 disabled:opacity-60 transition"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Calculating Risk...
            </>
          ) : (
            <>
              <BarChart2 className="h-4 w-4" />
              Predict Cancellation Risk
            </>
          )}
        </button>
      </form>

      {/* Middle: Prediction Output, Gauge, Risk Level, Recommended Actions */}
      <div className="xl:col-span-4 space-y-4">
        {/* Prediction Result */}
        <div className="card-surface p-5">
          <div className="flex items-center gap-2 mb-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <Target className="h-4 w-4" />
            </div>
            <h2 className="text-base font-bold text-slate-900">Prediction Result</h2>
          </div>

          {result ? (
            <div
              className={`flex items-center justify-between gap-3 rounded-xl border p-4 ${
                result.likelyToCancel
                  ? 'bg-red-50/90 border-red-200 text-red-700'
                  : 'bg-emerald-50/90 border-emerald-200 text-emerald-700'
              }`}
            >
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider opacity-80">
                  Prediction:
                </div>
                <div className="mt-0.5 text-2xl font-extrabold tracking-tight">
                  {result.prediction}
                </div>
              </div>
              <div
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
                  result.likelyToCancel ? 'bg-red-100 text-red-600' : 'bg-emerald-100 text-emerald-600'
                }`}
              >
                {result.likelyToCancel ? (
                  <CalendarX2 className="h-6 w-6" />
                ) : (
                  <CalendarCheck2 className="h-6 w-6" />
                )}
              </div>
            </div>
          ) : (
            <div className="h-20 flex items-center justify-center text-xs text-slate-400">
              Click Predict Cancellation Risk to view output.
            </div>
          )}
        </div>

        {/* Cancellation Probability Gauge */}
        <div className="card-surface p-5">
          <div className="flex items-center gap-2 mb-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <Gauge className="h-4 w-4" />
            </div>
            <h2 className="text-base font-bold text-slate-900">Cancellation Probability</h2>
          </div>
          <ProbabilityGauge probability={result?.probability ?? 0} />
        </div>

        {/* Risk Level */}
        <div className={`rounded-2xl border p-5 shadow-sm ${currentRisk.box}`}>
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              {result?.riskLevel === 'Low' ? (
                <ShieldCheck className="h-5 w-5 text-emerald-600" />
              ) : (
                <AlertTriangle
                  className={`h-5 w-5 ${
                    result?.riskLevel === 'High' ? 'text-red-600' : 'text-amber-600'
                  }`}
                />
              )}
              <h2 className="text-base font-bold text-slate-900">Risk Level</h2>
            </div>
            <span className={`rounded-full px-3 py-0.5 text-xs font-bold ${currentRisk.badge}`}>
              {result?.riskLevel || '—'} Risk
            </span>
          </div>
          <div className={`text-2xl font-extrabold text-center my-1.5 ${currentRisk.title}`}>
            {result?.riskLevel || '—'} Risk
          </div>
          <p className="text-xs text-center text-slate-600 leading-relaxed">{currentRisk.desc}</p>
        </div>

        {/* Recommended Action */}
        <div className="card-surface p-5">
          <div className="flex items-center gap-2 mb-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <Lightbulb className="h-4 w-4" />
            </div>
            <h2 className="text-base font-bold text-slate-900">Recommended Actions</h2>
          </div>
          <ul className="space-y-2 text-xs text-slate-600">
            {(result?.recommendedActions || []).map((action, i) => (
              <li key={i} className="flex items-start gap-2 rounded-lg bg-slate-50 px-3 py-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-600" />
                <span>{action}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Right: Selected Model, Input Summary, Model Info */}
      <div className="xl:col-span-3 space-y-4">
        <div className="card-surface p-5">
          <div className="flex items-center gap-2 mb-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <Settings2 className="h-4 w-4" />
            </div>
            <h2 className="text-base font-bold text-slate-900">Selected Model</h2>
          </div>
          <select
            value={selectedModel}
            onChange={(e) => onSelectModel(e.target.value)}
            className="input-field font-semibold"
          >
            {Object.values(modelsMap).map((m) => (
              <option key={m.key} value={m.key}>
                {m.name} ({m.accuracy}%)
              </option>
            ))}
          </select>
        </div>

        {/* Input Summary */}
        <div className="card-surface overflow-hidden">
          <div className="flex items-center gap-2 px-5 py-3.5 border-b border-slate-100">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <ListChecks className="h-4 w-4" />
            </div>
            <h2 className="text-sm font-bold text-slate-900">Input Summary</h2>
          </div>
          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 text-xs">
            {result?.inputSummary &&
              Object.entries(result.inputSummary).map(([k, v]) => (
                <div key={k} className="flex items-center justify-between gap-2 px-4 py-2">
                  <span className="text-slate-500">{k}</span>
                  <span className="font-semibold text-slate-800 text-right">{String(v)}</span>
                </div>
              ))}
          </div>
        </div>

        {/* Model Information */}
        {activeModelMeta && (
          <div className="card-surface p-5">
            <div className="flex items-center gap-2 mb-3">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                <BarChart2 className="h-4 w-4" />
              </div>
              <h2 className="text-sm font-bold text-slate-900">Model Information</h2>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Algorithm</span>
                <span className="font-semibold text-slate-800 text-right">
                  {activeModelMeta.algorithm}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Training Data</span>
                <span className="font-semibold text-slate-800">
                  {result?.modelInfo?.trainingData || 'Active Dataset'}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Accuracy</span>
                <span className="font-bold text-blue-600">{activeModelMeta.accuracy}%</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Precision</span>
                <span className="font-semibold text-slate-800">{activeModelMeta.precision}%</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Recall</span>
                <span className="font-semibold text-slate-800">{activeModelMeta.recall}%</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">F1-score</span>
                <span className="font-semibold text-slate-800">{activeModelMeta.f1Score}%</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">ROC-AUC</span>
                <span className="font-semibold text-slate-800">{activeModelMeta.rocAuc}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
