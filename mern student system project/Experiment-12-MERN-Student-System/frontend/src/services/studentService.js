const base = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000').replace(/\/$/, '');

async function request(path, options = {}) {
  const response = await fetch(base + path, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers }
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Request failed');
  return data;
}

export const studentService = {
  list: () => request('/api/students'),
  add: (student) => request('/api/students', { method: 'POST', body: JSON.stringify(student) }),
  remove: (id) => request('/api/students/' + encodeURIComponent(id), { method: 'DELETE' })
};
