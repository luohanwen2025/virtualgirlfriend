const API_BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || '请求失败');
  return data;
}

export const auth = {
  register: (body) => request('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  login: (body) => request('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  me: () => request('/auth/me'),
};

export const characters = {
  list: () => request('/characters'),
  get: (id) => request(`/characters/${id}`),
};

export const chat = {
  listConversations: () => request('/chat/conversations'),
  createConversation: (body) => request('/chat/conversations', { method: 'POST', body: JSON.stringify(body) }),
  getMessages: (id) => request(`/chat/conversations/${id}/messages`),
  sendMessage: (id, body) => request(`/chat/conversations/${id}/messages`, { method: 'POST', body: JSON.stringify(body) }),
};

export const images = {
  generate: (body) => request('/images/generate', { method: 'POST', body: JSON.stringify(body) }),
  status: (taskId) => request(`/images/status/${taskId}`),
};

export const email = {
  sendLoveLetter: () => request('/email/send-love-letter', { method: 'POST' }),
};
