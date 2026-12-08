import { useEffect, useState, useCallback } from "react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import Modal from "../components/Modal";
import Pagination from "../components/Pagination";
import StatusStamp from "../components/StatusStamp";
import EmptyState from "../components/EmptyState";
import Icon from "../components/Icon";
import { SkeletonCards } from "../components/Skeleton";

const emptyForm = {
  title: "",
  author: "",
  isbn: "",
  category: "",
  publisher: "",
  publishedYear: "",
  rackLocation: "",
  totalCopies: 1,
};

const Books = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const [data, setData] = useState({ books: [], categories: [], total: 0, page: 1, pages: 1 });
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [availability, setAvailability] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState("");

  const load = useCallback(() => {
    setLoading(true);
    api
      .get("/books", { params: { search, category, availability, page, limit: 8 } })
      .then((res) => setData(res.data))
      .catch((err) => setError(err.response?.data?.message || "Failed to load books"))
      .finally(() => setLoading(false));
  }, [search, category, availability, page]);

  useEffect(() => {
    const t = setTimeout(load, 250); // debounce search
    return () => clearTimeout(t);
  }, [load]);

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm);
    setFormError("");
    setModalOpen(true);
  };

  const openEdit = (book) => {
    setEditing(book);
    setForm({
      title: book.title,
      author: book.author,
      isbn: book.isbn,
      category: book.category,
      publisher: book.publisher || "",
      publishedYear: book.publishedYear || "",
      rackLocation: book.rackLocation || "",
      totalCopies: book.totalCopies,
    });
    setFormError("");
    setModalOpen(true);
  };

  const submit = async (e) => {
    e.preventDefault();
    setFormError("");
    try {
      if (editing) {
        await api.put(`/books/${editing._id}`, form);
      } else {
        await api.post("/books", form);
      }
      setModalOpen(false);
      load();
    } catch (err) {
      setFormError(err.response?.data?.message || "Could not save book");
    }
  };

  const remove = async (book) => {
    if (!window.confirm(`Remove "${book.title}" from the catalog?`)) return;
    try {
      await api.delete(`/books/${book._id}`);
      load();
    } catch (err) {
      alert(err.response?.data?.message || "Could not delete book");
    }
  };

  const isFiltered = Boolean(search || category || availability);

  return (
    <div>
      <header className="page-header">
        <div>
          <div className="eyebrow">Catalog</div>
          <h1>Book collection</h1>
        </div>
        {isAdmin && (
          <button type="button" className="btn-primary" onClick={openAdd}>
            <Icon name="plus" size={17} />
            Add book
          </button>
        )}
      </header>

      <div className="toolbar">
        <div className="search-field">
          <Icon name="search" size={16} />
          <label className="sr-only" htmlFor="book-search">
            Search books
          </label>
          <input
            id="book-search"
            type="search"
            className="search-input"
            placeholder="Search by title, author, or ISBN…"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
          />
        </div>
        <label className="sr-only" htmlFor="book-category">
          Filter by category
        </label>
        <select
          id="book-category"
          value={category}
          onChange={(e) => {
            setPage(1);
            setCategory(e.target.value);
          }}
        >
          <option value="">All categories</option>
          {data.categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <label className="sr-only" htmlFor="book-availability">
          Filter by availability
        </label>
        <select
          id="book-availability"
          value={availability}
          onChange={(e) => {
            setPage(1);
            setAvailability(e.target.value);
          }}
        >
          <option value="">Any availability</option>
          <option value="available">Available now</option>
          <option value="unavailable">Fully checked out</option>
        </select>
        {!loading && (
          <p className="result-count" aria-live="polite">
            {data.total} {data.total === 1 ? "title" : "titles"}
          </p>
        )}
      </div>

      {error && (
        <div className="alert-error" role="alert">
          <Icon name="alert" size={18} />
          <span>{error}</span>
        </div>
      )}

      <div className="card-grid" aria-busy={loading}>
        {loading ? (
          <SkeletonCards count={8} />
        ) : data.books.length === 0 ? (
          <EmptyState
            icon="books"
            title={isFiltered ? "No matching titles" : "The catalog is empty"}
            message={
              isFiltered
                ? "Try a different search term or clear the filters above."
                : isAdmin
                ? "Add the first book to start building the catalog."
                : "No titles have been added yet. An administrator can add books to the catalog."
            }
          />
        ) : (
          data.books.map((book) => (
            <article className="index-card" key={book._id}>
              <div className="index-card-top">
                <StatusStamp status={book.status} />
              </div>
              <h3>{book.title}</h3>
              <p className="index-author">{book.author}</p>
              <dl className="index-meta">
                <div>
                  <dt>ISBN</dt>
                  <dd>{book.isbn}</dd>
                </div>
                <div>
                  <dt>Category</dt>
                  <dd>{book.category}</dd>
                </div>
                <div>
                  <dt>Rack</dt>
                  <dd>{book.rackLocation || "—"}</dd>
                </div>
                <div>
                  <dt>Copies</dt>
                  <dd>
                    {book.availableCopies} / {book.totalCopies}
                  </dd>
                </div>
              </dl>
              {isAdmin && (
                <div className="index-actions">
                  <button
                    type="button"
                    className="btn-ghost"
                    onClick={() => openEdit(book)}
                    aria-label={`Edit ${book.title}`}
                  >
                    <Icon name="edit" size={14} />
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn-ghost danger"
                    onClick={() => remove(book)}
                    aria-label={`Delete ${book.title}`}
                  >
                    <Icon name="trash" size={14} />
                    Delete
                  </button>
                </div>
              )}
            </article>
          ))
        )}
      </div>

      <Pagination page={data.page} pages={data.pages} onChange={setPage} />

      {modalOpen && (
        <Modal
          title={editing ? "Edit book" : "Add a new book"}
          onClose={() => setModalOpen(false)}
          width={560}
        >
          {formError && (
            <div className="alert-error" role="alert">
              <Icon name="alert" size={18} />
              <span>{formError}</span>
            </div>
          )}
          <form onSubmit={submit} className="stacked-form">
            <div className="field">
              <label htmlFor="book-title">Title</label>
              <input
                id="book-title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="book-author">Author</label>
              <input
                id="book-author"
                value={form.author}
                onChange={(e) => setForm({ ...form, author: e.target.value })}
                required
              />
            </div>
            <div className="form-row">
              <div className="field">
                <label htmlFor="book-isbn">ISBN</label>
                <input
                  id="book-isbn"
                  value={form.isbn}
                  onChange={(e) => setForm({ ...form, isbn: e.target.value })}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="book-category-input">Category</label>
                <input
                  id="book-category-input"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  required
                />
              </div>
            </div>
            <div className="form-row">
              <div className="field">
                <label htmlFor="book-publisher">Publisher</label>
                <input
                  id="book-publisher"
                  value={form.publisher}
                  onChange={(e) => setForm({ ...form, publisher: e.target.value })}
                />
              </div>
              <div className="field">
                <label htmlFor="book-year">Published year</label>
                <input
                  id="book-year"
                  type="number"
                  value={form.publishedYear}
                  onChange={(e) => setForm({ ...form, publishedYear: e.target.value })}
                />
              </div>
            </div>
            <div className="form-row">
              <div className="field">
                <label htmlFor="book-rack">Rack location</label>
                <input
                  id="book-rack"
                  value={form.rackLocation}
                  onChange={(e) => setForm({ ...form, rackLocation: e.target.value })}
                  placeholder="e.g. A3-12"
                />
                <span className="field-hint">Where the copies are shelved.</span>
              </div>
              <div className="field">
                <label htmlFor="book-copies">Total copies</label>
                <input
                  id="book-copies"
                  type="number"
                  min={1}
                  value={form.totalCopies}
                  onChange={(e) => setForm({ ...form, totalCopies: e.target.value })}
                  required
                />
              </div>
            </div>
            <div className="form-actions">
              <button className="btn-primary full-width">
                {editing ? "Save changes" : "Add to catalog"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

export default Books;
