import Icon from "./Icon";

// One shared treatment for "nothing to show here" so every list, table and
// grid in the app fails empty the same way.
const EmptyState = ({ icon = "inbox", title, message }) => (
  <div className="empty-note">
    <Icon name={icon} size={32} strokeWidth={1.5} />
    {title && <div className="empty-title">{title}</div>}
    {message && <p>{message}</p>}
  </div>
);

export default EmptyState;
