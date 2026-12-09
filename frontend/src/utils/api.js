
const API_BASE_URL = 'http://localhost:5000/api';

export function getToken() {
  return localStorage.getItem('token');
}

export function getCurrentUser() {
  const savedUser = localStorage.getItem('user');

  if (!savedUser) {
    return null;
  }

  try {
    return JSON.parse(savedUser);
  } catch {
    return null;
  }
}

export async function apiFetch(path, options = {}) {
  const token = getToken();

  const headers = {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...options.headers,
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  
const responseText = await response.text();

let data = {};

if (responseText) {
  try {
    data = JSON.parse(responseText);
  } catch {
    throw new Error(
      `Server returned an invalid response (HTTP ${response.status}).`
    );
  }
}

if (!response.ok) {
  throw new Error(data.message || `Request failed (HTTP ${response.status}).`);
}

return data;
}