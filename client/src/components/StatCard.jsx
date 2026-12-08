import Icon from "./Icon";

const StatCard = ({ label, value, hint, tone = "default", icon }) => (
  <div className={`stat-card tone-${tone}`}>
    <div className="stat-card-top">
      <div className="stat-label">{label}</div>
      {icon && (
        <span className="stat-icon">
          <Icon name={icon} size={17} />
        </span>
      )}
    </div>
    <div className="stat-value">{value}</div>
    {hint && <div className="stat-hint">{hint}</div>}
  </div>
);

export default StatCard;
