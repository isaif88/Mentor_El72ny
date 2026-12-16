const USE_MOCKS = process.env.NEXT_PUBLIC_USE_MOCKS === 'true';
const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api';

class ApiError extends Error {
  constructor(code, message, details = null) {
    super(message);
    this.code = code;
    this.details = details;
  }
}

async function request(endpoint, options = {}) {
  const url = `${BASE_URL}${endpoint}`;
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const config = {
    ...options,
    headers,
  };

  if (USE_MOCKS) {
    const { mockRequest } = await import('./mocks/index.js');
    return mockRequest(endpoint, config);
  }

  const response = await fetch(url, config);

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const error = data?.error || { code: 'UNKNOWN_ERROR', message: 'An error occurred' };
    throw new ApiError(error.code, error.message, error.details);
  }

  return data;
}

const api = {
  get: (endpoint) => request(endpoint, { method: 'GET' }),
  post: (endpoint, body) => request(endpoint, { method: 'POST', body: JSON.stringify(body) }),
  put: (endpoint, body) => request(endpoint, { method: 'PUT', body: JSON.stringify(body) }),
  patch: (endpoint, body) => request(endpoint, { method: 'PATCH', body: JSON.stringify(body) }),
  delete: (endpoint) => request(endpoint, { method: 'DELETE' }),
};

export { api, ApiError };
