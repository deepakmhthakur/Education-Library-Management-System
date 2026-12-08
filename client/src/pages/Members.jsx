import { useEffect, useState, useCallback } from "react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import Modal from "../components/Modal";
import Pagination from "../components/Pagination";
import StatusStamp from "../components/StatusStamp";
import EmptyState from "../components/EmptyState";
import Icon from "../components/Icon";
import { SkeletonRows } from "../components/Skeleton";

const BRANCHES = ["B.ED 1st", "B.ED 2nd", "D.ED 1st", "D.ED 2nd"];
const COURSES = ["B.ED", "D.ED"];

const emptyForm = { name: "", email: "", phone: "", address: "", branch: "B.ED 1st", course: "B.ED" };

const Members = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const [data, setData] = useState({ members: [], total: 0, page: 1, pages: 1 });
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [branchFilter, setBranchFilter] = useState("");
  const [courseFilter, setCourseFilter] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState("");

  const [detail, setDetail] = useState(null); // { member, history }

  const load = useCallback(() => {
    setLoading(true);
    api
      .get("/members", { params: { search, status, branch: branchFilter, course: courseFilter, page, limit: 8 } })
      .then((res) => setData(res.data))
      .catch((err) => setError(err.response?.data?.message || "Failed to load members"))
      .finally(() => setLoading(false));
  }, [search, status, branchFilter, courseFilter, page]);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm);
    setFormError("");
    setModalOpen(true);
  };

  const openEdit = (member) => {
    setEditing(member);
    setForm({
      name: member.name,
      email: member.email,
      phone: member.phone || "",
      address: member.address || "",
      branch: member.branch || "B.ED 1st",
      course: member.course || "B.ED",
    });
    setFormError("");
    setModalOpen(true);
  };

  const viewDetail = (member) => {
    api.get(`/members/${member._id}`).then((res) => setDetail(res.data));
  };

  const submit = async (e) => {
    e.preventDefault();
    setFormError("");
    try {
      if (editing) {
        await api.put(`/members/${editing._id}`, form);
      } else {
        await api.post("/members", form);
      }
      setModalOpen(false);
      load();
    } catch (err) {
      setFormError(err.response?.data?.message || "Could not save member");
    }
  };

  const changeStatus = async (member, newStatus) => {
    await api.put(`/members/${member._id}`, { status: newStatus });
    load();
  };

  const remove = async (member) => {
    if (!window.confirm(`Remove member "${member.name}"?`)) return;
    try {
      await api.delete(`/members/${member._id}`);
      load();
    } catch (err) {
      alert(err.response?.data?.message || "Could not delete member");
    }
  };

  const isFiltered = Boolean(search || status || branchFilter || courseFilter);

  return (
    <div>
      <header className="page-header">
        <div>
          <div className="eyebrow">Membership</div>
          <h1>Students register</h1>
        </div>
        <button type="button" className="btn-primary" onClick={openAdd}>
          <Icon name="plus" size={17} />
          Add student
        </button>
      </header>

      <div className="toolbar">
        <div className="search-field">
          <Icon name="search" size={16} />
          <label className="sr-only" htmlFor="member-search">
            Search students
          </label>
          <input
            id="member-search"
            type="search"
            className="search-input"
            placeholder="Search by name, email, or membership ID…"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
          />
        </div>
        <label className="sr-only" htmlFor="member-status">
          Filter by status
        </label>
        <select
          id="member-status"
          value={status}
          onChange={(e) => {
            setPage(1);
            setStatus(e.target.value);
          }}
        >
          <option value="">Any status</option>
          <option value="Active">Active</option>
          <option value="Suspended">Suspended</option>
          <option value="Expired">Expired</option>
        </select>
        <label className="sr-only" htmlFor="member-branch">
          Filter by branch
        </label>
        <select
          id="member-branch"
          value={branchFilter}
          onChange={(e) => {
            setPage(1);
            setBranchFilter(e.target.value);
          }}
        >
          <option value="">Any branch</option>
          {BRANCHES.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
        <label className="sr-only" htmlFor="member-course">
          Filter by course
        </label>
        <select
          id="member-course"
          value={courseFilter}
          onChange={(e) => {
            setPage(1);
            setCourseFilter(e.target.value);
          }}
        >
          <option value="">Any course</option>
          {COURSES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        {!loading && (
          <p className="result-count" aria-live="polite">
            {data.total} {data.total === 1 ? "student" : "students"}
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
        ) : data.members.length === 0 ? (
          <div className="panel-body">
            <EmptyState
              icon="users"
              title={isFiltered ? "No matching students" : "No students registered"}
              message={
                isFiltered
                  ? "Try a different search term or clear the filters above."
                  : "Add the first student to open the membership register."
              }
            />
          </div>
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Member</th>
                  <th scope="col">Membership ID</th>
                  <th scope="col">Branch / Course</th>
                  <th scope="col">Contact</th>
                  <th scope="col">Status</th>
                  <th scope="col">Fine due</th>
                  <th scope="col">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.members.map((m) => (
                  <tr key={m._id}>
                    <td data-label="Member">
                      <button
                        type="button"
                        className="link-button"
                        onClick={() => viewDetail(m)}
                        aria-label={`View details for ${m.name}`}
                      >
                        {m.name}
                      </button>
                    </td>
                    <td data-label="Membership ID" className="mono">
                      {m.membershipId}
                    </td>
                    <td data-label="Branch / Course">
                      <div className="cell-stack">
                        <span>{m.branch}</span>
                        <span className="muted">{m.course}</span>
                      </div>
                    </td>
                    <td data-label="Contact">
                      <div className="cell-stack">
                        <span>{m.email}</span>
                        <span className="muted">{m.phone}</span>
                      </div>
                    </td>
                    <td data-label="Status">
                      <StatusStamp status={m.status} />
                    </td>
                    <td data-label="Fine due" className="numeric">
                      {m.outstandingFine > 0 ? `₹${m.outstandingFine.toFixed(2)}` : "—"}
                    </td>
                    <td className="row-actions">
                      <button
                        type="button"
                        className="btn-ghost"
                        onClick={() => openEdit(m)}
                        aria-label={`Edit ${m.name}`}
                      >
                        <Icon name="edit" size={14} />
                        Edit
                      </button>
                      {isAdmin && m.status !== "Suspended" && (
                        <button
                          type="button"
                          className="btn-ghost"
                          onClick={() => changeStatus(m, "Suspended")}
                          aria-label={`Suspend ${m.name}`}
                        >
                          <Icon name="userX" size={14} />
                          Suspend
                        </button>
                      )}
                      {isAdmin && m.status === "Suspended" && (
                        <button
                          type="button"
                          className="btn-ghost"
                          onClick={() => changeStatus(m, "Active")}
                          aria-label={`Reactivate ${m.name}`}
                        >
                          <Icon name="userCheck" size={14} />
                          Reactivate
                        </button>
                      )}
                      {isAdmin && (
                        <button
                          type="button"
                          className="btn-ghost danger"
                          onClick={() => remove(m)}
                          aria-label={`Delete ${m.name}`}
                        >
                          <Icon name="trash" size={14} />
                          Delete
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

      {modalOpen && (
        <Modal
          title={editing ? "Edit member" : "Add a new student"}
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
              <label htmlFor="member-name">Full name</label>
              <input
                id="member-name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="member-email">Email</label>
              <input
                id="member-email"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
              />
            </div>
            <div className="form-row">
              <div className="field">
                <label htmlFor="member-branch-input">Branch</label>
                <select
                  id="member-branch-input"
                  value={form.branch}
                  onChange={(e) => setForm({ ...form, branch: e.target.value })}
                  required
                >
                  {BRANCHES.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="member-course-input">Course</label>
                <select
                  id="member-course-input"
                  value={form.course}
                  onChange={(e) => setForm({ ...form, course: e.target.value })}
                  required
                >
                  {COURSES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="field">
              <label htmlFor="member-phone">Phone</label>
              <input
                id="member-phone"
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="member-address">Address</label>
              <input
                id="member-address"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
            </div>
            <div className="form-actions">
              <button className="btn-primary full-width">
                {editing ? "Save changes" : "Add student"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {detail && (
        <Modal title={detail.member.name} onClose={() => setDetail(null)} width={620}>
          <div className="member-detail">
            <dl className="index-meta">
              <div>
                <dt>Membership ID</dt>
                <dd className="mono">{detail.member.membershipId}</dd>
              </div>
              <div>
                <dt>Branch</dt>
                <dd>{detail.member.branch}</dd>
              </div>
              <div>
                <dt>Course</dt>
                <dd>{detail.member.course}</dd>
              </div>
              <div>
                <dt>Joined</dt>
                <dd>{new Date(detail.member.joinedDate).toLocaleDateString()}</dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd>
                  <StatusStamp status={detail.member.status} />
                </dd>
              </div>
              <div>
                <dt>Outstanding fine</dt>
                <dd>₹{detail.member.outstandingFine.toFixed(2)}</dd>
              </div>
            </dl>
            <h4>Loan history</h4>
            {detail.history.length === 0 ? (
              <EmptyState
                icon="exchange"
                title="No loans yet"
                message="This student has not borrowed anything from the library."
              />
            ) : (
              <div className="table-scroll">
                <table className="data-table compact">
                  <thead>
                    <tr>
                      <th scope="col">Book</th>
                      <th scope="col">Issued</th>
                      <th scope="col">Due</th>
                      <th scope="col">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {detail.history.map((t) => (
                      <tr key={t._id}>
                        <td data-label="Book" className="cell-strong">
                          {t.book?.title}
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
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
};

export default Members;
