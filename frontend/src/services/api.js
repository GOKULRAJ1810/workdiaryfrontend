import axios from 'axios';

const API = axios.create({ baseURL: '/api' });

export const workLogApi = {
  // CRUD
  create: (data) => API.post('/logs', data),
  getAll: () => API.get('/logs'),
  getByDate: (date) => API.get(`/logs/date/${date}`),
  getByRange: (start, end) => API.get(`/logs/range?start=${start}&end=${end}`),
  getByTag: (tag) => API.get(`/logs/tag/${tag}`),
  update: (id, data) => API.put(`/logs/${id}`, data),
  delete: (id) => API.delete(`/logs/${id}`),

  // Smart features
  query: (query) => API.post('/logs/query', { query }),
  weeklySummary: (weekStart) => API.get(`/logs/weekly-summary${weekStart ? `?weekStart=${weekStart}` : ''}`),

  // Export
  exportPdf: (start, end) => API.get(`/logs/export/pdf${buildExportParams(start, end)}`, { responseType: 'blob' }),
  exportCsv: (start, end) => API.get(`/logs/export/csv${buildExportParams(start, end)}`, { responseType: 'blob' }),
};

function buildExportParams(start, end) {
  if (start && end) return `?start=${start}&end=${end}`;
  return '';
}

export function downloadBlob(blob, filename) {
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  window.URL.revokeObjectURL(url);
}
