import { useEffect, useState } from "react";
import api from "../api/axios";
import StatCard from "../components/StatCard";
import EmptyState from "../components/EmptyState";
import Icon from "../components/Icon";
import StatusStamp from "../components/StatusStamp";
import { SkeletonStats, SkeletonRows } from "../components/Skeleton";

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/dashboard/stats")
      .then((res) => setStats(res.data))
      .catch((err) => setError(err.response?.data?.message || "Failed to load dashboard"));
  }, []);

  const header = (
    <header className="page-header">
      <div>
        <div className="eyebrow">Overview</div>
        <h1>Reading room dashboard</h1>
      </div>
    </header>
  );

  if (error)
    return (
      <div>
        {header}
        <div className="alert-error" role="alert">
          <Icon name="alert" size={18} />
          <span>{error}</span>
        </div>
      </div>
    );

  if (!stats)
    return (
      <div>
        {header}
        <div className="stat-grid" aria-busy="true" aria-label="Loading dashboard figures">
          <SkeletonStats count={5} />
        </div>
        <div className="panel">
          <SkeletonRows count={5} />
        </div>
      </div>
    );

  return (
    <div>
      {header}

      <div className="stat-grid">
        <StatCard
          label="Titles in catalog"
          value={stats.totalBooks}
          hint={`${stats.totalCopies} total copies`}
          icon="books"
        />
        <StatCard
          label="Registered members"
          value={stats.totalMembers}
          hint={`${stats.activeMembers} active`}
          icon="users"
        />
        <StatCard label="Books on loan" value={stats.issuedCount} tone="blue" icon="exchange" />
        <StatCard
          label="Overdue loans"
          value={stats.overdueCount}
          tone={stats.overdueCount > 0 ? "red" : "default"}
          icon="clock"
        />
        <StatCard
          label="Outstanding fines"
          value={`₹${stats.outstandingFines.toFixed(2)}`}
          tone="amber"
          icon="rupee"
        />
      </div>

      <div className="panel-grid">
        <section className="panel">
          <div className="panel-header">
            <h2>Recent circulation activity</h2>
            <Icon name="history" size={18} className="muted" />
          </div>
          {stats.recentTransactions.length === 0 ? (
            <div className="panel-body">
              <EmptyState
                icon="exchange"
                title="No circulation yet"
                message="Issue a book from the circulation desk and it will appear here."
              />
            </div>
          ) : (
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col">Book</th>
                    <th scope="col">Member</th>
                    <th scope="col">Status</th>
                    <th scope="col">Issued</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.recentTransactions.map((t) => (
                    <tr key={t._id}>
                      <td data-label="Book" className="cell-strong">
                        {t.book?.title}
                      </td>
                      <td data-label="Member">{t.member?.name}</td>
                      <td data-label="Status">
                        <StatusStamp status={t.status} />
                      </td>
                      <td data-label="Issued" className="numeric">
                        {new Date(t.issueDate).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="panel">
          <div className="panel-header">
            <h2>Catalog by category</h2>
            <Icon name="tag" size={18} className="muted" />
          </div>
          <div className="panel-body">
            {stats.categoryBreakdown.length === 0 ? (
              <EmptyState
                icon="books"
                title="Nothing catalogued"
                message="Add books to the catalog to see how the collection breaks down."
              />
            ) : (
              <ul className="category-list">
                {stats.categoryBreakdown.map((c) => (
                  <li key={c._id}>
                    <span>{c._id || "Uncategorized"}</span>
                    <span className="category-count">{c.count}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

export default Dashboard;
