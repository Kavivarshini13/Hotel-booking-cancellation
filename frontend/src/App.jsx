import React, { useEffect, useState } from 'react';
import { Menu, AlertCircle, RefreshCw, Loader2 } from 'lucide-react';
import Sidebar from './components/Sidebar';
import PageHeader from './components/PageHeader';
import OverviewPage from './pages/OverviewPage';
import CancellationPredictionPage from './pages/CancellationPredictionPage';
import RevenueAnalysisPage from './pages/RevenueAnalysisPage';
import ModelPerformancePage from './pages/ModelPerformancePage';
import DatasetPage from './pages/DatasetPage';
import { fetchDashboard, uploadDatasetFile, resetDefaultDataset } from './api';

const PAGE_META = {
  overview: {
    title: 'Hotel Booking Cancellation Prediction',
    subtitle: 'Data Overview – Understand your hotel’s booking data and cancellation trends at a glance.',
  },
  prediction: {
    title: 'Cancellation Prediction',
    subtitle: 'Enter booking details to predict cancellation risk using trained machine learning models.',
  },
  revenue: {
    title: 'Revenue Analysis',
    subtitle: 'Understand the potential revenue impact of booking cancellations and identify high-risk bookings.',
  },
  performance: {
    title: 'Model Performance',
    subtitle: 'Compare machine learning models and evaluate their performance in predicting booking cancellations.',
  },
  dataset: {
    title: 'Dataset Explorer',
    subtitle: 'Inspect the complete active dataset, search records, sort columns, and audit missing values.',
  },
};

export default function App() {
  const [activeTab, setActiveTab] = useState('overview');
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState(null);
  const [selectedModel, setSelectedModel] = useState('decision_tree');
  const [mobileOpen, setMobileOpen] = useState(false);

  const loadInitial = async () => {
    setLoading(true);
    setLoadError('');
    try {
      const data = await fetchDashboard();
      setDashboard(data);
      if (data?.modelPerformance?.bestModel) {
        setSelectedModel(data.modelPerformance.bestModel);
      }
    } catch (err) {
      setLoadError(err.message || 'Unable to connect to the backend API.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInitial();
  }, []);

  const handleUploadFile = async (file) => {
    setUploading(true);
    setUploadStatus(null);
    try {
      const res = await uploadDatasetFile(file);
      setDashboard(res.data);
      if (res.data?.modelPerformance?.bestModel) {
        setSelectedModel(res.data.modelPerformance.bestModel);
      }
      setUploadStatus({
        type: 'success',
        message: res.message || 'Dataset loaded successfully!',
      });
    } catch (err) {
      setUploadStatus({
        type: 'error',
        message: err.message || 'Failed to upload dataset.',
      });
    } finally {
      setUploading(false);
    }
  };

  const handleResetDataset = async () => {
    setUploading(true);
    setUploadStatus(null);
    try {
      const res = await resetDefaultDataset();
      setDashboard(res.data);
      if (res.data?.modelPerformance?.bestModel) {
        setSelectedModel(res.data.modelPerformance.bestModel);
      }
      setUploadStatus({
        type: 'success',
        message: 'Sample dataset restored!',
      });
    } catch (err) {
      setUploadStatus({
        type: 'error',
        message: err.message || 'Failed to restore sample dataset.',
      });
    } finally {
      setUploading(false);
    }
  };

  const meta = PAGE_META[activeTab] || PAGE_META.overview;

  return (
    <div className="min-h-screen flex bg-[#f3f6fb] text-slate-800">
      <Sidebar
        activeTab={activeTab}
        onNavigate={setActiveTab}
        datasetInfo={dashboard?.datasetInfo}
        onUploadFile={handleUploadFile}
        onResetDataset={handleResetDataset}
        uploading={uploading}
        uploadStatus={uploadStatus}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile Top Bar */}
        <div className="sticky top-0 z-30 flex items-center justify-between bg-white/90 backdrop-blur border-b border-slate-200 px-4 py-3 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700"
          >
            <Menu className="h-4 w-4" />
            Menu
          </button>
          <span className="text-xs font-bold text-slate-800 truncate max-w-[200px]">
            {meta.title}
          </span>
        </div>

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          <PageHeader
            title={meta.title}
            subtitle={meta.subtitle}
            datasetInfo={dashboard?.datasetInfo}
          />

          {loading ? (
            <div className="card-surface p-16 flex flex-col items-center justify-center gap-3 text-slate-500">
              <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
              <div className="text-sm font-semibold text-slate-700">
                Loading analytics &amp; training machine learning models...
              </div>
            </div>
          ) : loadError ? (
            <div className="card-surface p-8 text-center max-w-lg mx-auto">
              <AlertCircle className="h-10 w-10 text-red-500 mx-auto mb-3" />
              <h2 className="text-base font-bold text-slate-900">Backend Connection Error</h2>
              <p className="mt-1 text-xs text-slate-600">{loadError}</p>
              <button
                type="button"
                onClick={loadInitial}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Retry Connection
              </button>
            </div>
          ) : (
            <>
              {activeTab === 'overview' && (
                <OverviewPage
                  overview={dashboard?.overview}
                  onNavigateDataset={() => setActiveTab('dataset')}
                />
              )}
              {activeTab === 'prediction' && (
                <CancellationPredictionPage
                  formOptions={dashboard?.formOptions}
                  modelPerformance={dashboard?.modelPerformance}
                  selectedModel={selectedModel}
                  onSelectModel={setSelectedModel}
                />
              )}
              {activeTab === 'revenue' && (
                <RevenueAnalysisPage revenue={dashboard?.revenue} />
              )}
              {activeTab === 'performance' && (
                <ModelPerformancePage
                  modelPerformance={dashboard?.modelPerformance}
                  selectedModel={selectedModel}
                  onSelectModel={(modelKey) => {
                    setSelectedModel(modelKey);
                  }}
                />
              )}
              {activeTab === 'dataset' && (
                <DatasetPage
                  datasetInfo={dashboard?.datasetInfo}
                  formOptions={dashboard?.formOptions}
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
