import { useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Icon from "./Icon";

const links = [
  { to: "/", label: "Dashboard", icon: "dashboard", end: true },
  { to: "/books", label: "Books", icon: "books" },
  { to: "/members", label: "Students", icon: "users" },
  { to: "/transactions", label: "Circulation", icon: "exchange" },
];

const Sidebar = () => {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  // The sidebar is an off-canvas drawer below 960px: close it whenever the
  // route changes so a tap on a nav item reveals the page behind it.
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Escape closes the drawer, and the page behind it must not scroll while
  // the scrim is up.
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open]);

  const brand = (
    <div className="brand">
      <span className="brand-mark" aria-hidden="true">
        Sat
      </span>
      <div>
        <div className="brand-name">Satpuda Education</div>
        <div className="brand-sub">Library Register</div>
      </div>
    </div>
  );

  return (
    <>
      <header className="topbar">
        <button
          type="button"
          className="icon-button"
          onClick={() => setOpen(true)}
          aria-label="Open navigation menu"
          aria-expanded={open}
          aria-controls="primary-navigation"
        >
          <Icon name="menu" size={22} />
        </button>
        {brand}
      </header>

      {open && (
        <button
          type="button"
          className="scrim"
          aria-label="Close navigation menu"
          onClick={() => setOpen(false)}
        />
      )}

      <aside id="primary-navigation" className={`sidebar${open ? " open" : ""}`}>
        {brand}

        <nav className="nav-links" aria-label="Main">
          <div className="nav-section-label">Manage</div>
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) => "nav-link" + (isActive ? " active" : "")}
            >
              <Icon name={l.icon} size={18} />
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="user-chip">
            <div className="user-avatar" aria-hidden="true">
              {user?.name?.[0]?.toUpperCase()}
            </div>
            <div className="user-meta">
              <div className="user-name">{user?.name}</div>
              <div className="user-role">{user?.role}</div>
            </div>
          </div>
          <button type="button" className="btn-ghost" onClick={logout}>
            <Icon name="logout" size={16} />
            Sign out
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
