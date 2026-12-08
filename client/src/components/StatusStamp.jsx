// Status pill. Follows the reference site's badge language: fully rounded,
// tinted surface, uppercase wide-tracked label with a leading tone dot.
const toneMap = {
  Available: "stamp-green",
  "All copies issued": "stamp-amber",
  Issued: "stamp-blue",
  Overdue: "stamp-red",
  Returned: "stamp-green",
  Active: "stamp-green",
  Suspended: "stamp-red",
  Expired: "stamp-amber",
};

const StatusStamp = ({ status }) => (
  <span className={`status-stamp ${toneMap[status] || "stamp-blue"}`}>{status}</span>
);

export default StatusStamp;
