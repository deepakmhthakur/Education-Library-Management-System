import Icon from "./Icon";

const Pagination = ({ page, pages, onChange }) => {
  if (pages <= 1) return null;

  return (
    <nav className="pagination" aria-label="Pagination">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
        aria-label="Go to previous page"
      >
        <Icon name="chevronLeft" size={16} />
        Prev
      </button>
      <span className="page-indicator" aria-live="polite">
        Page {page} of {pages}
      </span>
      <button
        type="button"
        disabled={page >= pages}
        onClick={() => onChange(page + 1)}
        aria-label="Go to next page"
      >
        Next
        <Icon name="chevronRight" size={16} />
      </button>
    </nav>
  );
};

export default Pagination;
