import React from 'react';
import {
  Cpu,
  GitBranch,
  BarChart3,
  LineChart as LineIcon,
  Grid2x2,
  Award,
  CheckCircle2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  LabelList,
  LineChart,
  Line,
} from 'recharts';

function ConfusionMatrixCard({ title, matrix, accentColor }) {
  if (!matrix) return null;
  const { tn, fp, fn, tp } = matrix;

  return (
    <div className="card-surface p-5">
      <div className="flex items-center gap-2 mb-4">
        <div
          className={`flex h-8 w-8 items-center justify-center rounded-lg ${
            accentColor === 'blue' ? 'bg-blue-50 text-blue-600' : 'bg-emerald-50 text-emerald-600'
          }`}
        >
          <Grid2x2 className="h-4 w-4" />
        </div>
        <h2 className="text-sm font-bold text-slate-900">{title}</h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
        {/* 2x2 Heatmap Grid */}
        <div className="sm:col-span-7">
          <div className="grid grid-cols-[auto_1fr_1fr] gap-1.5 text-center text-xs items-center">
            <div />
            <div className="font-semibold text-slate-500 pb-1">Not Cancelled</div>
            <div className="font-semibold text-slate-500 pb-1">Cancelled</div>

            <div className="font-semibold text-slate-500 pr-2 text-right">Not Cancelled</div>
            <div className="rounded-xl bg-[#1e40af] text-white py-5 px-2 font-extrabold text-base shadow-sm">
              {tn.toLocaleString()}
            </div>
            <div className="rounded-xl bg-[#dbeafe] text-slate-800 py-5 px-2 font-bold text-base">
              {fp.toLocaleString()}
            </div>

            <div className="font-semibold text-slate-500 pr-2 text-right">Cancelled</div>
            <div className="rounded-xl bg-[#e2e8f0] text-slate-800 py-5 px-2 font-bold text-base">
              {fn.toLocaleString()}
            </div>
            <div className="rounded-xl bg-[#60a5fa] text-white py-5 px-2 font-extrabold text-base shadow-sm">
              {tp.toLocaleString()}
            </div>
          </div>
          <div className="mt-2 text-center text-[11px] font-semibold text-slate-400">
            Predicted Label (Rows = Actual Label)
          </div>
        </div>

        {/* Summary Table */}
        <div className="sm:col-span-5 space-y-1.5 text-xs">
          <div className="flex justify-between rounded-lg bg-blue-50/80 px-3 py-2">
            <span className="text-slate-600">True Negatives</span>
            <span className="font-bold text-slate-900">{tn.toLocaleString()}</span>
          </div>
          <div className="flex justify-between rounded-lg bg-amber-50/80 px-3 py-2">
            <span className="text-slate-600">False Positives</span>
            <span className="font-bold text-slate-900">{fp.toLocaleString()}</span>
          </div>
          <div className="flex justify-between rounded-lg bg-red-50/80 px-3 py-2">
            <span className="text-slate-600">False Negatives</span>
            <span className="font-bold text-slate-900">{fn.toLocaleString()}</span>
          </div>
          <div className="flex justify-between rounded-lg bg-emerald-50/80 px-3 py-2">
            <span className="text-slate-600">True Positives</span>
            <span className="font-bold text-slate-900">{tp.toLocaleString()}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function ModelSummaryHeaderCard({ model, isSelected, onSelect, icon: Icon, accent }) {
  if (!model) return null;
  const isBlue = accent === 'blue';

  return (
    <div className="card-surface p-4">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <div
            className={`flex h-8 w-8 items-center justify-center rounded-lg ${
              isBlue ? 'bg-blue-50 text-blue-600' : 'bg-emerald-50 text-emerald-600'
            }`}
          >
            <Icon className="h-4 w-4" />
          </div>
          <h2 className="text-base font-bold text-slate-900">{model.name}</h2>
        </div>

        <button
          type="button"
          onClick={() => onSelect(model.key)}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
            isSelected
              ? 'bg-blue-600 text-white shadow-sm'
              : 'bg-slate-100 text-slate-700 hover:bg-blue-50 hover:text-blue-700'
          }`}
        >
          {isSelected && <CheckCircle2 className="h-3.5 w-3.5" />}
          {isSelected ? 'Active for Prediction' : 'Use for Prediction'}
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        {[
          { label: 'Accuracy', value: `${model.accuracy}%`, bg: 'bg-blue-50/80 text-blue-700' },
          { label: 'Precision', value: `${model.precision}%`, bg: 'bg-emerald-50/80 text-emerald-700' },
          { label: 'Recall', value: `${model.recall}%`, bg: 'bg-red-50/80 text-red-700' },
          { label: 'F1-score', value: `${model.f1Score}%`, bg: 'bg-indigo-50/80 text-indigo-700' },
          { label: 'ROC-AUC', value: `${model.rocAuc}`, bg: 'bg-sky-50/80 text-sky-700' },
        ].map((m) => (
          <div key={m.label} className={`rounded-xl p-2.5 text-center ${m.bg}`}>
            <div className="text-base font-extrabold">{m.value}</div>
            <div className="text-[11px] font-medium text-slate-600">{m.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ModelPerformancePage({
  modelPerformance,
  selectedModel,
  onSelectModel,
}) {
  if (!modelPerformance?.models) return null;

  const lr = modelPerformance.models.logistic_regression;
  const dt = modelPerformance.models.decision_tree;

  const comparisonData = [
    { metric: 'Accuracy', lr: lr.accuracy, dt: dt.accuracy },
    { metric: 'Precision', lr: lr.precision, dt: dt.precision },
    { metric: 'Recall', lr: lr.recall, dt: dt.recall },
    { metric: 'F1-score', lr: lr.f1Score, dt: dt.f1Score },
    {
      metric: 'ROC-AUC',
      lr: Number((lr.rocAuc * 100).toFixed(2)),
      dt: Number((dt.rocAuc * 100).toFixed(2)),
    },
  ];

  const summaryRows = [
    {
      metric: 'Accuracy',
      lr: `${lr.accuracy}%`,
      dt: `${dt.accuracy}%`,
      winner: dt.accuracy >= lr.accuracy ? 'Decision Tree' : 'Logistic Regression',
    },
    {
      metric: 'Precision',
      lr: `${lr.precision}%`,
      dt: `${dt.precision}%`,
      winner: dt.precision >= lr.precision ? 'Decision Tree' : 'Logistic Regression',
    },
    {
      metric: 'Recall',
      lr: `${lr.recall}%`,
      dt: `${dt.recall}%`,
      winner: dt.recall >= lr.recall ? 'Decision Tree' : 'Logistic Regression',
    },
    {
      metric: 'F1-score',
      lr: `${lr.f1Score}%`,
      dt: `${dt.f1Score}%`,
      winner: dt.f1Score >= lr.f1Score ? 'Decision Tree' : 'Logistic Regression',
    },
    {
      metric: 'ROC-AUC',
      lr: lr.rocAuc.toFixed(4),
      dt: dt.rocAuc.toFixed(4),
      winner: dt.rocAuc >= lr.rocAuc ? 'Decision Tree' : 'Logistic Regression',
    },
  ];

  return (
    <div className="space-y-5">
      {/* Top 2 Model Metric Cards */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <ModelSummaryHeaderCard
          model={lr}
          isSelected={selectedModel === 'logistic_regression'}
          onSelect={onSelectModel}
          icon={Cpu}
          accent="blue"
        />
        <ModelSummaryHeaderCard
          model={dt}
          isSelected={selectedModel === 'decision_tree'}
          onSelect={onSelectModel}
          icon={GitBranch}
          accent="green"
        />
      </div>

      {/* Comparison Bar Chart + ROC Curve */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="card-surface p-5">
          <div className="flex items-center gap-2 mb-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <BarChart3 className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Model Performance Comparison</h2>
              <p className="text-xs text-slate-500">
                Evaluated on held-out test set ({modelPerformance.testSampleCount.toLocaleString()} bookings)
              </p>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonData} margin={{ top: 22, right: 12, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="metric" tick={{ fill: '#475569', fontSize: 11, fontWeight: 600 }} />
                <YAxis domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 11 }} unit="%" />
                <Tooltip
                  formatter={(v) => [`${v}%`]}
                  contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0' }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar
                  dataKey="lr"
                  name="Logistic Regression"
                  fill="#3b82f6"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={34}
                >
                  <LabelList dataKey="lr" position="top" style={{ fontSize: 10, fill: '#1e293b' }} />
                </Bar>
                <Bar
                  dataKey="dt"
                  name="Decision Tree"
                  fill="#22c55e"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={34}
                >
                  <LabelList dataKey="dt" position="top" style={{ fontSize: 10, fill: '#1e293b' }} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card-surface p-5">
          <div className="flex items-center gap-2 mb-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <LineIcon className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">ROC Curve</h2>
              <p className="text-xs text-slate-500">True Positive Rate vs False Positive Rate</p>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={modelPerformance.rocCurve}
                margin={{ top: 10, right: 16, left: 0, bottom: 10 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="fpr"
                  type="number"
                  domain={[0, 1]}
                  tick={{ fill: '#64748b', fontSize: 11 }}
                  label={{ value: 'False Positive Rate', position: 'insideBottom', offset: -4, fontSize: 11 }}
                />
                <YAxis
                  domain={[0, 1]}
                  tick={{ fill: '#64748b', fontSize: 11 }}
                  label={{ value: 'True Positive Rate', angle: -90, position: 'insideLeft', fontSize: 11 }}
                />
                <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0' }} />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }} />
                <Line
                  type="monotone"
                  dataKey="logisticRegression"
                  name={`Logistic Regression (AUC = ${lr.rocAuc})`}
                  stroke="#3b82f6"
                  strokeWidth={2.5}
                  dot={false}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="decisionTree"
                  name={`Decision Tree (AUC = ${dt.rocAuc})`}
                  stroke="#22c55e"
                  strokeWidth={2.5}
                  dot={false}
                  isAnimationActive={false}
                />
                <Line
                  type="linear"
                  dataKey="random"
                  name="Random Classifier"
                  stroke="#94a3b8"
                  strokeDasharray="5 5"
                  strokeWidth={1.5}
                  dot={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Confusion Matrices */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <ConfusionMatrixCard
          title="Confusion Matrix – Logistic Regression"
          matrix={lr.confusionMatrix}
          accentColor="blue"
        />
        <ConfusionMatrixCard
          title="Confusion Matrix – Decision Tree"
          matrix={dt.confusionMatrix}
          accentColor="green"
        />
      </div>

      {/* Feature Importance + Model Comparison Summary Table */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="card-surface p-5">
          <div className="flex items-center gap-2 mb-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <BarChart3 className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Top 10 Feature Importance (Decision Tree)
              </h2>
              <p className="text-xs text-slate-500">Most influential predictors of booking cancellation</p>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={modelPerformance.featureImportance}
                layout="vertical"
                margin={{ top: 5, right: 44, left: 20, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                <XAxis type="number" tick={{ fill: '#64748b', fontSize: 11 }} />
                <YAxis
                  type="category"
                  dataKey="feature"
                  width={135}
                  tick={{ fill: '#334155', fontSize: 11, fontWeight: 500 }}
                />
                <Tooltip
                  formatter={(v) => [Number(v).toFixed(4), 'Importance']}
                  contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0' }}
                />
                <Bar dataKey="importance" fill="#22c55e" radius={[0, 6, 6, 0]} maxBarSize={20}>
                  <LabelList
                    dataKey="importance"
                    position="right"
                    formatter={(v) => Number(v).toFixed(3)}
                    style={{ fill: '#1e293b', fontSize: 10, fontWeight: 700 }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card-surface overflow-hidden">
          <div className="flex items-center gap-2 px-5 py-4 border-b border-slate-100">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <Award className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Model Comparison Summary</h2>
              <p className="text-xs text-slate-500">Head-to-head benchmark across evaluation metrics</p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-semibold">Metric</th>
                  <th className="px-4 py-3 font-semibold">Logistic Regression</th>
                  <th className="px-4 py-3 font-semibold">Decision Tree</th>
                  <th className="px-4 py-3 font-semibold">Best Model</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {summaryRows.map((row) => (
                  <tr key={row.metric} className="hover:bg-blue-50/40">
                    <td className="px-4 py-3 font-semibold text-slate-800">{row.metric}</td>
                    <td className="px-4 py-3 text-slate-700">{row.lr}</td>
                    <td className="px-4 py-3 text-slate-700">{row.dt}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          row.winner === 'Decision Tree'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-blue-100 text-blue-700'
                        }`}
                      >
                        {row.winner}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
