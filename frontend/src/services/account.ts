import { API_BASE } from '../config/api';
export const profileUrl = API_BASE + '/api/auth/profile';

export async function patchAccount(url: string, token: string, body: object) {
  const response = await fetch(url, {
    method: 'PATCH',
    headers: {
      Authorization: 'Bearer ' + token,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Η αποθήκευση απέτυχε.');
  return data;
}
