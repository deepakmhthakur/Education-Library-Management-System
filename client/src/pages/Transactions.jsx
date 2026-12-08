import { useEffect, useState, useCallback } from "react";
import api from "../api/axios";
import Modal from "../components/Modal";
import Pagination from "../components/Pagination";
import StatusStamp from "../components/StatusStamp";
import EmptyState from "../components/EmptyState";
import Icon from "../components/Icon";
import { SkeletonRows } from "../components/Skeleton";

const Transactions = () => {
  const [data, setData] = useState({ transactions: [], total: 0, page: 1, pages: 1 });
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [issueOpen, setIssueOpen] = useState(false);
  const [bookQuery, setBookQuery] = useState("");
  const [memberQuery, setMemberQuery] = useState("");
  const [bookOptions, setBookOptions] = useState([]);
  const [memberOptions, setMemberOptions] = useState([]);
  const [selectedBook, setSelectedBook] = useState(null);
  const [selectedMember, setSelectedMember] = useState(null);
  const [issueError, setIssueError] = useState("");

  const load = useCallback(() => {
    setLoading(true);
    api
      .get("/transactions", { params: { status, page, limit: 8 } })
      .then((res) => setData(res.data))
      .catch((err) => setError(err.response?.data?.message || "Failed to load circulation records"))
      .finally(() => setLoading(false));
  }, [status, page]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!issueOpen) return;
    const t = setTimeout(() => {
      api
        .get("/books", { params: { search: bookQuery, availability: "available", limit: 6 } })
        .then((res) => setBookOptions(res.data.books));
    }, 200);
    return () => clearTimeout(t);
  }, [bookQuery, issueOpen]);

  useEffect(() => {
    if (!issueOpen) return;
    const t = setTimeout(() => {
      api
        .get("/members", { params: { search: memberQuery, status: "Active", limit: 6 } })
        .then((res) => setMemberOptions(res.data.members));
    }, 200);
    return () => clearTimeout(t);
  }, [memberQuery, issueOpen]);

  const openIssue = () => {
    setSelectedBook(null);
    setSelectedMember(null);
    setBookQuery("");
    setMemberQuery("");
    setBookOptions([]);
    setMemberOptions([]);
    setIssueError("");
    setIssueOpen(true);
  };

  const submitIssue = async (e) => {
    e.preventDefault();
    setIssueError("");
    if (!selectedBook || !selectedMember) {
      setIssueError("Choose both a book and a member");
      return;
    }
    try {
      await api.post("/transactions/issue", { bookId: selectedBook._id, memberId: selectedMember._id });
      setIssueOpen(false);
      load();
    } catch (err) {
      setIssueError(err.response?.data?.message || "Could not issue book");
    }
  };

  const returnBook = async (t) => {
    if (!window.confirm(`Mark "${t.book?.title}" as returned by ${t.member?.name}?`)) return;
    try {
      await api.post(`/transactions/${t._id}/return`);
      load();
    } catch (err) {
      alert(err.response?.data?.message || "Could not process return");
    }
  };

  const payFine = async (t) => {
    try {
      await api.post(`/transactions/${t._id}/pay-fine`);
      load();
    } catch (err) {
      alert(err.response?.data?.message || "Could not record fine payment");
    }
  };

  return (
    <div>
      <header className="page-header">
        <div>
          <div className="eyebrow">Circulation</div>
          <h1>Issue &amp; return desk</h1>
        </div>
        <button type="button" className="btn-primary" onClick={openIssue}>
          <Icon name="plus" size={17} />
          Issue a book
        </button>
      </header>

      <div className="toolbar">
        <label className="sr-only" htmlFor="txn-status">
          Filter by status
        </label>
        <select
          id="txn-status"
          value={status}
          onChange={(e) => {
            setPage(1);
            setStatus(e.target.value);
          }}
        >
          <option value="">All statuses</option>
          <option value="Issued">Issued</option>
          <option value="Overdue">Overdue</option>
          <option value="Returned">Returned</option>
        </select>
        {!loading && (
          <p className="result-count" aria-live="polite">
            {data.total} {data.total === 1 ? "record" : "records"}
          </p>
        )}
      </div>

      {error && (
        <div className="alert-error" role="alert">
          <Icon name="alert" size={18} />
          <span>{error}</span>
        </div>
      )}

      <div className="panel panel-table" aria-busy={loading}>
        {loading ? (
          <SkeletonRows count={8} />
        ) : data.transactions.length === 0 ? (
          <div className="panel-body">
            <EmptyState
              icon="exchange"
              title={status ? `No ${status.toLowerCase()} records` : "No circulation records"}
              message={
                status
                  ? "Try a different status filter to see other loans."
                  : "Issue a book to open the first record at this desk."
              }
            />
          </div>
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Book</th>
                  <th scope="col">Member</th>
                  <th scope="col">Issued</th>
                  <th scope="col">Due</th>
                  <th scope="col">Status</th>
                  <th scope="col">Fine</th>
                  <th scope="col">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.transactions.map((t) => (
                  <tr key={t._id}>
                    <td data-label="Book" className="cell-strong">
                      {t.book?.title}
                    </td>
                    <td data-label="Member">
                      <div className="cell-stack">
                        <span>{t.member?.name}</span>
                        <span className="muted mono">{t.member?.membershipId}</span>
                      </div>
                    </td>
                    <td data-label="Issued" className="numeric">
                      {new Date(t.issueDate).toLocaleDateString()}
                    </td>
                    <td data-label="Due" className="numeric">
                      {new Date(t.dueDate).toLocaleDateString()}
                    </td>
                    <td data-label="Status">
                      <StatusStamp status={t.status} />
                    </td>
                    <td data-label="Fine" className="numeric">
                      {t.fineAmount > 0 ? `₹${t.fineAmount.toFixed(2)}${t.finePaid ? " (paid)" : ""}` : "—"}
                    </td>
                    <td className="row-actions">
                      {t.status !== "Returned" && (
                        <button
                          type="button"
                          className="btn-ghost"
                          onClick={() => returnBook(t)}
                          aria-label={`Mark ${t.book?.title} as returned`}
                        >
                          <Icon name="undo" size={14} />
                          Return
                        </button>
                      )}
                      {t.status === "Returned" && t.fineAmount > 0 && !t.finePaid && (
                        <button
                          type="button"
                          className="btn-ghost"
                          onClick={() => payFine(t)}
                          aria-label={`Mark fine paid for ${t.book?.title}`}
                        >
                          <Icon name="check" size={14} />
                          Mark fine paid
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Pagination page={data.page} pages={data.pages} onChange={setPage} />

      {issueOpen && (
        <Modal title="Issue a book" onClose={() => setIssueOpen(false)} width={580}>
          {issueError && (
            <div className="alert-error" role="alert">
              <Icon name="alert" size={18} />
              <span>{issueError}</span>
            </div>
          )}
          <form onSubmit={submitIssue} className="stacked-form">
            <div className="field">
              <label htmlFor="issue-book">Book</label>
              {selectedBook ? (
                <div className="picked-chip">
                  <span>
                    <strong>{selectedBook.title}</strong>{" "}
                    <span className="muted">by {selectedBook.author}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedBook(null)}
                    aria-label="Clear selected book"
                  >
                    <Icon name="close" size={15} />
                  </button>
                </div>
              ) : (
                <>
                  <input
                    id="issue-book"
                    type="search"
                    placeholder="Search available books…"
                    value={bookQuery}
                    onChange={(e) => setBookQuery(e.target.value)}
                  />
                  <ul className="option-list">
                    {bookOptions.length === 0 ? (
                      <li className="option-empty">No available books match that search.</li>
                    ) : (
                      bookOptions.map((b) => (
                        <li key={b._id}>
                          <button
                            type="button"
                            className="option-button"
                            onClick={() => setSelectedBook(b)}
                          >
                            <strong>{b.title}</strong> <span className="muted">by {b.author}</span>
                            <span className="muted"> &middot; {b.availableCopies} available</span>
                          </button>
                        </li>
                      ))
                    )}
                  </ul>
                </>
              )}
            </div>

            <div className="field">
              <label htmlFor="issue-member">Member</label>
              {selectedMember ? (
                <div className="picked-chip">
                  <span>
                    <strong>{selectedMember.name}</strong>{" "}
                    <span className="muted mono">{selectedMember.membershipId}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedMember(null)}
                    aria-label="Clear selected member"
                  >
                    <Icon name="close" size={15} />
                  </button>
                </div>
              ) : (
                <>
                  <input
                    id="issue-member"
                    type="search"
                    placeholder="Search active members…"
                    value={memberQuery}
                    onChange={(e) => setMemberQuery(e.target.value)}
                  />
                  <ul className="option-list">
                    {memberOptions.length === 0 ? (
                      <li className="option-empty">No active members match that search.</li>
                    ) : (
                      memberOptions.map((m) => (
                        <li key={m._id}>
                          <button
                            type="button"
                            className="option-button"
                            onClick={() => setSelectedMember(m)}
                          >
                            <strong>{m.name}</strong>{" "}
                            <span className="muted mono">{m.membershipId}</span>
                          </button>
                        </li>
                      ))
                    )}
                  </ul>
                </>
              )}
            </div>

            <div className="form-actions">
              <button className="btn-primary full-width">Confirm issue</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

export default Transactions;
