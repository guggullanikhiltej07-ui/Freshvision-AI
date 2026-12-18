import { useEffect, useState } from 'react';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import type { InspectionRecord } from '../../shared/types.ts';
import { useToast } from '../context/ToastContext.tsx';
import {
  downloadServerCsv,
  downloadServerPdf,
  extractApiError,
  fetchHistory,
} from '../services/api.ts';
import {
  formatConfidence,
  formatInspectionDateTime,
  triggerBlobDownload,
} from '../utils/inspection.ts';
import { exportInspectionPdfClient } from '../utils/pdf.ts';

export function ReportsPage() {
  const { notify } = useToast();
  const [records, setRecords] = useState<InspectionRecord[]>([]);
  const [filterStatus, setFilterStatus] = useState<'all' | 'Fresh' | 'Rotten'>('all');
  const [loading, setLoading] = useState(true);
  const [exportingCsv, setExportingCsv] = useState(false);
  const [busyPdfId, setBusyPdfId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchHistory({ limit: 100 })
      .then((res) => {
        if (active) setRecords(res.items);
      })
      .catch((err) => {
        notify(extractApiError(err, 'Could not load report records.'), 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [notify]);

  const filtered = records.filter((r) => filterStatus === 'all' || r.freshness === filterStatus);
  const avgConfidence =
    filtered.length > 0
      ? (filtered.reduce((s, r) => s + r.confidence, 0) / filtered.length).toFixed(1)
      : '0.0';

  const handleExportCsv = async (freshness?: string) => {
    setExportingCsv(true);
    try {
      const blob = await downloadServerCsv({ freshness: freshness ?? filterStatus });
      triggerBlobDownload(blob, `FreshVision_Reports_${new Date().toISOString().slice(0, 10)}.csv`);
      notify('CSV report exported successfully.', 'success');
    } catch (err) {
      notify(extractApiError(err, 'Could not export CSV report.'), 'error');
    } finally {
      setExportingCsv(false);
    }
  };

  const handleDownloadPdf = async (rec: InspectionRecord) => {
    setBusyPdfId(rec.id);
    try {
      await exportInspectionPdfClient(rec);
      notify(`Downloaded PDF report for ${rec.id}.`, 'success');
    } catch {
      try {
        const blob = await downloadServerPdf(rec.id);
        triggerBlobDownload(blob, `FreshVision_${rec.id}.pdf`);
      } catch (err) {
        notify(extractApiError(err, 'Could not generate PDF report.'), 'error');
      }
    } finally {
      setBusyPdfId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#1F2937]">
            Inspection Reports
          </h2>
          <p className="mt-1 text-sm text-[#526058]">
            Generate individual PDF quality reports or export inspection logs as CSV files.
          </p>
        </div>

        <button
          type="button"
          onClick={() => handleExportCsv('all')}
          disabled={exportingCsv || records.length === 0}
          className="inline-flex w-fit items-center gap-2 whitespace-nowrap rounded-lg bg-[#166534] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#14532D] disabled:opacity-50"
        >
          <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
          <span>{exportingCsv ? 'Exporting...' : 'Export Complete History (CSV)'}</span>
        </button>
      </div>

      {/* Report Summary & Filter Strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[#E2E8E0] bg-white p-5">
          <p className="text-xs font-medium text-[#526058]">Matching Records</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-[#1F2937] tabular-nums">
            {filtered.length}
          </p>
        </div>
        <div className="rounded-xl border border-[#E2E8E0] bg-white p-5">
          <p className="text-xs font-medium text-[#526058]">Average Confidence</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-[#166534] tabular-nums">
            {avgConfidence}%
          </p>
        </div>
        <div className="rounded-xl border border-[#E2E8E0] bg-white p-5">
          <p className="text-xs font-medium text-[#526058]">Report Date</p>
          <p className="mt-1.5 text-base font-semibold text-[#1F2937]">
            {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
          </p>
        </div>
      </div>

      {/* Filtered CSV export bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8E0] bg-white px-5 py-3.5">
        <div className="flex items-center gap-1 rounded-lg bg-[#EDF2EA] p-1">
          {(['all', 'Fresh', 'Rotten'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setFilterStatus(status)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                filterStatus === status ? 'bg-white text-[#1F2937] shadow-sm' : 'text-[#526058]'
              }`}
            >
              {status === 'all' ? 'All Records' : `${status} Only`}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => handleExportCsv(filterStatus)}
          disabled={exportingCsv || filtered.length === 0}
          className="inline-flex items-center gap-2 rounded-lg border border-[#D4DDD1] bg-[#F8FAF7] px-3.5 py-2 text-xs font-semibold text-[#166534] hover:bg-[#EDF2EA] disabled:opacity-50"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Download Filtered CSV</span>
        </button>
      </div>

      {/* Individual Reports List */}
      <div className="overflow-hidden rounded-xl border border-[#E2E8E0] bg-white">
        {loading ? (
          <div className="space-y-3 p-6">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-14 animate-pulse rounded-lg bg-[#F1F5EF]" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-[#526058]">
            No inspection reports available for the selected filter.
          </div>
        ) : (
          <div className="divide-y divide-[#EDF2EA]">
            {filtered.map((rec) => (
              <div
                key={rec.id}
                className="flex flex-col justify-between gap-4 px-5 py-4 transition-colors hover:bg-[#F8FAF7] sm:flex-row sm:items-center"
              >
                <div className="flex items-center gap-3.5">
                  <img
                    src={rec.original_image}
                    alt={rec.produce_name}
                    referrerPolicy="no-referrer"
                    className="h-11 w-11 shrink-0 rounded-lg border border-[#E2E8E0] object-cover"
                  />
                  <div>
                    <p className="text-sm font-semibold text-[#1F2937]">
                      {rec.produce_name}
                      <span className="mx-2 text-[#CBD5CB]" aria-hidden="true">·</span>
                      <span className={rec.freshness === 'Fresh' ? 'text-[#15803D]' : 'text-[#DC2626]'}>
                        {rec.freshness}
                      </span>
                    </p>
                    <p className="text-xs text-[#526058]">
                      <span className="font-mono tabular-nums">{rec.id}</span>
                      <span className="mx-1.5 text-[#CBD5CB]" aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{formatConfidence(rec.confidence)}</span>
                      {rec.nutrition && (
                        <>
                          <span className="mx-1.5 text-[#CBD5CB]" aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{rec.nutrition.calories_kcal} kcal</span>
                          <span className="mx-1.5 text-[#CBD5CB]" aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{rec.nutrition.protein_g.toFixed(1)} g protein</span>
                        </>
                      )}
                      <span className="mx-1.5 text-[#CBD5CB]" aria-hidden="true">·</span>
                      <span>{formatInspectionDateTime(rec.created_at)}</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleDownloadPdf(rec)}
                    disabled={busyPdfId === rec.id}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#166534] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#14532D] disabled:opacity-60"
                  >
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{busyPdfId === rec.id ? 'Creating...' : 'PDF Report'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        const blob = await downloadServerCsv({ id: rec.id });
                        triggerBlobDownload(blob, `FreshVision_${rec.id}.csv`);
                        notify(`Exported CSV for ${rec.id}.`, 'success');
                      } catch (err) {
                        notify(extractApiError(err, 'CSV export failed.'), 'error');
                      }
                    }}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#E2E8E0] bg-white px-3.5 py-2 text-xs font-medium text-[#1F2937] hover:bg-[#EDF2EA]"
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5 text-[#166534]" aria-hidden="true" />
                    <span>CSV</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
