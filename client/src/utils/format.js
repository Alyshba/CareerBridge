export const formatDate = (v) => (v ? new Date(v).toLocaleDateString() : "-");
export const formatDateTime = (v) => (v ? new Date(v).toLocaleString() : "-");

const SERVER = (import.meta.env.VITE_API_URL || "").replace(/\/api\/?$/, "");
export const fileUrl = (path) => (path ? `${SERVER}${path}` : "#");