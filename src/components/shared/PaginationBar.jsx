"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import StyledSelect from "@/components/shared/StyledSelect";

export default function PaginationBar({
  currentPage = 1,
  totalPages = 1,
  totalItems = 0,
  itemsPerPage = 10,
  onPageChange,
  onItemsPerPageChange,
  itemsPerPageOptions = [10, 25, 50, 100],
}) {
  const startEntry = totalItems === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;
  const endEntry = Math.min(currentPage * itemsPerPage, totalItems);

  return (
    <div className="bg-surface-container-lowest/80 backdrop-blur-xl rounded-2xl border border-outline/15 shadow-lg p-3.5 flex flex-col md:flex-row items-center justify-between gap-4 relative z-20">
      <div className="flex flex-wrap items-center justify-center md:justify-start gap-4">
        {onItemsPerPageChange && (
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-widest text-on-surface-variant">
              Rows per page:
            </span>
            <div className="w-20">
              <StyledSelect
                value={itemsPerPage}
                onChange={(val) => onItemsPerPageChange(Number(val))}
                menuPlacement="top"
                options={itemsPerPageOptions.map((opt) => ({
                  value: opt,
                  label: String(opt),
                }))}
              />
            </div>
          </div>
        )}

        <span className="text-[11px] font-bold uppercase tracking-widest text-on-surface-variant">
          Showing <span className="text-on-surface">{startEntry}</span> to{" "}
          <span className="text-on-surface">{endEntry}</span> of{" "}
          <span className="text-on-surface">{totalItems}</span> entries
        </span>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center gap-1 bg-surface-container rounded-xl p-1 border border-outline/15">
          <button
            type="button"
            onClick={() => onPageChange(Math.max(1, currentPage - 1))}
            disabled={currentPage <= 1}
            className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-highest hover:text-on-surface disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            aria-label="Previous page"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <span className="text-[11px] font-bold uppercase tracking-widest px-3 text-on-surface whitespace-nowrap">
            Page {currentPage} of {totalPages}
          </span>

          <button
            type="button"
            onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
            disabled={currentPage >= totalPages}
            className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-highest hover:text-on-surface disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            aria-label="Next page"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
