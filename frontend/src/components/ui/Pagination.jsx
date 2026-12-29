import { ChevronLeft, ChevronRight } from 'lucide-react'

export default function Pagination({ page, totalPages, total, pageSize, onPage }) {
  if (totalPages <= 1) return null
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-t border-slate-200">
      <span className="text-sm text-slate-600">
        {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} of {total}
      </span>
      <div className="flex items-center gap-2">
        <button type="button" className="ui-btn ui-btn-plain" disabled={page === 1} onClick={() => onPage(page - 1)}>
          <ChevronLeft size={17} aria-hidden="true" /> Previous
        </button>
        <span className="text-sm font-semibold text-slate-700 whitespace-nowrap">{page} / {totalPages}</span>
        <button type="button" className="ui-btn ui-btn-plain" disabled={page === totalPages} onClick={() => onPage(page + 1)}>
          Next <ChevronRight size={17} aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
