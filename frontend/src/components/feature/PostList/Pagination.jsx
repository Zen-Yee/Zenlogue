import "./Pagination.css";
import { ChevronLeft, ChevronRight } from "lucide-react";

const WINDOW_SIZE = 8;      // buttons shown when there are many pages
const SHOW_ALL_BELOW = 10;  // below this many pages, show every page

function Pagination({ currentPage, totalPages, onSelect }) {
    if (totalPages <= 1) return null;

    let start = 1;
    let end = totalPages;

    if (totalPages >= SHOW_ALL_BELOW) {
        start = Math.max(currentPage - 4, 1);
        end = Math.min(start + WINDOW_SIZE - 1, totalPages);
        start = Math.max(end - WINDOW_SIZE + 1, 1);   // keeps the window full near the end
    }

    const pages = Array.from({ length: end - start + 1 }, (_, i) => start + i);

    const hasPagesBefore = start > 1;          // pages are hidden on the left
    const hasPagesAfter = end < totalPages;    // pages are hidden on the right

    return (
        <div className="pagination-container">
            <button
                className="pagination-item"
                onClick={() => onSelect(currentPage - 1)}
                disabled={currentPage === 1}
                aria-label="Previous page"
            >
                <ChevronLeft />
            </button>

            {hasPagesBefore && (
                <button
                    className="pagination-item"
                    onClick={() => onSelect(start - 1)}
                    aria-label="Show earlier pages"
                >
                    …
                </button>
            )}

            {
                pages.map((page) => (
                    <button
                        key={page}
                        className={`pagination-item ${page === currentPage ? "active" : ""}`}
                        onClick={() => onSelect(page)}
                    >
                        {page}
                    </button>
                ))
            }

            {hasPagesAfter && (
                <button
                    className="pagination-item"
                    onClick={() => onSelect(end + 1)}
                    aria-label="Show later pages"
                >
                    …
                </button>
            )}

            <button
                className="pagination-item"
                onClick={() => onSelect(currentPage + 1)}
                disabled={currentPage === totalPages}
                aria-label="Next page"
            >
                <ChevronRight />
            </button>

        </div >
    );
}

export default Pagination;