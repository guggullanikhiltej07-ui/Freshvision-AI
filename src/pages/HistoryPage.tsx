import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileText,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { InspectionRecord } from '../../shared/types.ts';
import { ConfirmDialog } from '../components/ConfirmDialog.tsx';
import { InspectionResultView } from '../components/InspectionResultView.tsx';
import { useToast } from '../context/ToastContext.tsx';
import {
  deleteInspection,
  downloadServerPdf,
  extractApiError,
  fetchHistory,
} from '../services/api.ts';
import {
  formatConfidence,
  formatInspectionDate,
  triggerBlobDownload,
} from '../utils/inspection.ts';
import { exportInspectionPdfClient } from '../utils/pdf.ts';

const PAGE_SIZE = 8;

export function HistoryPage() {
  const { notify } = useToast();

  const [records, setRecords] = useState<InspectionRecord[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [search, setSearch] = useState('');
  const [freshness, setFreshness] = useState<'all' | 'Fresh' | 'Rotten'>('all');
  const [produce, setProduce] = useState('all');
  const [sort, setSort] = useState<'date_desc' | 'date_asc' | 'conf_desc' | 'conf_asc'>('date_desc');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedRecord, setSelectedRecord] = useState<InspectionRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<InspectionRecord | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchHistory({
        search: search.trim() || undefined,
        freshness,
        produce,
        sort,
        page,
        limit: PAGE_SIZE,
      });
      setRecords(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
      setCategories(res.produce_categories);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load inspection history.'));
    } finally {
      setLoading(false);
    }
  }, [search, freshness, produce, sort, page]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadHistory();
    }, 150);
    return () => window.clearTimeout(timer);
  }, [loadHistory]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await deleteInspection(deleteTarget.id);
      notify(`Deleted inspection ${deleteTarget.id}.`, 'success');
      setDeleteTarget(null);
      if (selectedRecord?.id === deleteTarget.id) setSelectedRecord(null);
      await loadHistory();
    } catch (err) {
      notify(extractApiError(err, 'Could not delete inspection record.'), 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleQuickPdf = async (rec: InspectionRecord) => {
    try {
      await exportInspectionPdfClient(rec);
      notify(`Downloaded PDF for ${rec.id}.`, 'success');
    } catch {
      try {
        const blob = await downloadServerPdf(rec.id);
        triggerBlobDownload(blob, `FreshVision_${rec.id}.pdf`);
      } catch (err) {
        notify(extractApiError(err, 'Could not download PDF report.'), 'error');
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#1F2937]">
            Inspection History
          </h2>
          <p className="mt-1 text-sm text-[#526058]">
            Search, filter, review Grad-CAM evidence, and download reports for past produce scans.
          </p>
        </div>
        <p className="font-mono text-xs text-[#526058] tabular-nums">
          {total} {total === 1 ? 'record' : 'records'}
        </p>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-[#E2E8E0] bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 lg:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by ID, apple, banana, status..."
            aria-label="Search inspections"
            className="w-full rounded-lg border border-[#D4DDD1] bg-[#F8FAF7] py-2 pl-9 pr-3 text-sm text-[#1F2937] outline-none transition-colors focus:border-[#166534] focus:bg-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Segmented Freshness Filter */}
          <div className="flex items-center gap-1 rounded-lg bg-[#EDF2EA] p-1">
            {(['all', 'Fresh', 'Rotten'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => {
                  setFreshness(status);
                  setPage(1);
                }}
                className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  freshness === status
                    ? 'bg-white text-[#1F2937] shadow-sm'
                    : 'text-[#526058] hover:text-[#1F2937]'
                }`}
              >
                {status === 'all' ? 'All' : status}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter by produce category"
            value={produce}
            onChange={(e) => {
              setProduce(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-[#D4DDD1] bg-white px-3 py-2 text-xs font-medium text-[#1F2937] outline-none focus:border-[#166534]"
          >
            <option value="all">All Produce</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort inspections"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value as typeof sort);
              setPage(1);
            }}
            className="rounded-lg border border-[#D4DDD1] bg-white px-3 py-2 text-xs font-medium text-[#1F2937] outline-none focus:border-[#166534]"
          >
            <option value="date_desc">Newest First</option>
            <option value="date_asc">Oldest First</option>
            <option value="conf_desc">Highest Confidence</option>
            <option value="conf_asc">Lowest Confidence</option>
          </select>
        </div>
      </div>

      {/* Data Table */}
      <div className="overflow-hidden rounded-xl border border-[#E2E8E0] bg-white">
        {error ? (
          <div className="p-8 text-center text-sm text-red-700">{error}</div>
        ) : loading ? (
          <div className="space-y-3 p-6">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="h-12 animate-pulse rounded-lg bg-[#F1F5EF]" />
            ))}
          </div>
        ) : records.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="font-display text-base font-semibold text-[#1F2937]">
              No matching inspection records
            </p>
            <p className="mt-1 text-sm text-[#526058]">
              Try clearing your filters or run a new inspection.
            </p>
          </div>
        ) : (
          <div className="fv-scroll overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E2E8E0] bg-[#F8FAF7] text-xs font-semibold text-[#526058]">
                <tr>
                  <th className="px-5 py-3">Inspection ID</th>
                  <th className="px-3 py-3">Image</th>
                  <th className="px-3 py-3">Produce Name</th>
                  <th className="px-3 py-3">Freshness Status</th>
                  <th className="px-3 py-3 text-right">Confidence</th>
                  <th className="px-3 py-3 text-right">Calories</th>
                  <th className="px-3 py-3 text-right">Protein</th>
                  <th className="px-3 py-3">Date</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF2EA]">
                {records.map((rec) => {
                  const isFresh = rec.freshness === 'Fresh';
                  return (
                    <tr key={rec.id} className="transition-colors hover:bg-[#F8FAF7]">
                      <td className="px-5 py-3 font-mono text-xs font-medium text-[#1F2937] tabular-nums whitespace-nowrap">
                        {rec.id}
                      </td>
                      <td className="px-3 py-3">
                        <img
                          src={rec.original_image}
                          alt={rec.produce_name}
                          referrerPolicy="no-referrer"
                          className="h-10 w-10 rounded-md border border-[#E2E8E0] object-cover"
                        />
                      </td>
                      <td className="px-3 py-3">
                        <p className="font-medium text-[#1F2937]">{rec.produce_name}</p>
                        <p className="text-xs text-[#526058]">{rec.category}</p>
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                            isFresh ? 'text-[#15803D]' : 'text-[#DC2626]'
                          }`}
                        >
                          {isFresh ? (
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          {rec.freshness}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-right font-mono text-xs font-semibold text-[#1F2937] tabular-nums whitespace-nowrap">
                        {formatConfidence(rec.confidence)}
                      </td>
                      <td className="px-3 py-3 text-right font-mono text-xs text-[#1F2937] tabular-nums whitespace-nowrap">
                        {rec.nutrition ? `${rec.nutrition.calories_kcal} kcal` : '—'}
                      </td>
                      <td className="px-3 py-3 text-right font-mono text-xs text-[#166534] tabular-nums whitespace-nowrap">
                        {rec.nutrition ? `${rec.nutrition.protein_g.toFixed(1)} g` : '—'}
                      </td>
                      <td className="px-3 py-3 text-xs text-[#526058] whitespace-nowrap">
                        {formatInspectionDate(rec.created_at)}
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedRecord(rec)}
                            aria-label={`View details for ${rec.id}`}
                            className="rounded-lg p-2 text-[#4B5A50] transition-colors hover:bg-[#EDF2EA] hover:text-[#166534]"
                          >
                            <Eye className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleQuickPdf(rec)}
                            aria-label={`Download PDF report for ${rec.id}`}
                            className="rounded-lg p-2 text-[#4B5A50] transition-colors hover:bg-[#EDF2EA] hover:text-[#166534]"
                          >
                            <FileText className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(rec)}
                            aria-label={`Delete inspection ${rec.id}`}
                            className="rounded-lg p-2 text-[#4B5A50] transition-colors hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-[#E2E8E0] px-5 py-3 text-xs text-[#526058]">
            <span className="tabular-nums">
              Page {page} of {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                aria-label="Previous page"
                className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8E0] bg-white px-2.5 py-1.5 font-medium text-[#1F2937] hover:bg-[#F8FAF7] disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Prev
              </button>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                aria-label="Next page"
                className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8E0] bg-white px-2.5 py-1.5 font-medium text-[#1F2937] hover:bg-[#F8FAF7] disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Inspection Details Modal */}
      {selectedRecord && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#1F2937]/50 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label={`Inspection details for ${selectedRecord.id}`}
        >
          <div className="relative my-8 max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-[#F8FAF7] p-5 shadow-xl sm:p-7">
            <button
              type="button"
              onClick={() => setSelectedRecord(null)}
              aria-label="Close inspection details"
              className="absolute right-4 top-4 rounded-lg border border-[#E2E8E0] bg-white p-2 text-[#526058] hover:text-[#1F2937]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
            <div className="pr-10">
              <InspectionResultView record={selectedRecord} />
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete inspection record?"
        description={
          deleteTarget
            ? `This will permanently remove ${deleteTarget.id} (${deleteTarget.produce_name}) from your workspace history.`
            : ''
        }
        confirmLabel="Delete Record"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
        isBusy={isDeleting}
      />
    </div>
  );
}
