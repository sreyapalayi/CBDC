import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:4000/api';

export function userClient() {
	const token = localStorage.getItem('token');
	return axios.create({
		baseURL: API_BASE,
		headers: token ? { Authorization: `Bearer ${token}` } : {}
	});
}

export function adminClient() {
	const token = localStorage.getItem('adminToken');
	return axios.create({
		baseURL: API_BASE,
		headers: token ? { Authorization: `Bearer ${token}` } : {}
	});
}

export const authClient = axios.create({ baseURL: API_BASE });


