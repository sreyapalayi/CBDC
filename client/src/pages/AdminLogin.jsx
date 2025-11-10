import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authClient } from '../api.js';

export default function AdminLogin() {
	const [username, setUsername] = useState('admin_demo');
	const [password, setPassword] = useState('Admin@1234');
	const [message, setMessage] = useState('');
	const navigate = useNavigate();

	async function onSubmit(e) {
		e.preventDefault();
		setMessage('');
		try {
			const { data } = await authClient.post('/auth/admin/login', { username, password });
			localStorage.setItem('adminToken', data.token);
			navigate('/admin/panel');
		} catch (err) {
			setMessage(err?.response?.data?.error || 'Login failed');
		}
	}

	return (
		<div className="max-w-md mx-auto">
			<div className="bg-white rounded-xl shadow p-6">
				<h1 className="text-xl font-semibold mb-4 text-primary">Admin Login</h1>
				<form onSubmit={onSubmit} className="space-y-4">
					<div>
						<label className="block text-sm font-medium">Username</label>
						<input className="mt-1 w-full rounded-md border-slate-300" value={username} onChange={e => setUsername(e.target.value)} />
					</div>
					<div>
						<label className="block text-sm font-medium">Password</label>
						<input className="mt-1 w-full rounded-md border-slate-300" type="password" value={password} onChange={e => setPassword(e.target.value)} />
					</div>
					<button className="w-full bg-primary hover:bg-primary-light text-white rounded-md py-2">Enter</button>
				</form>
				{message && <p className="mt-3 text-sm">{message}</p>}
			</div>
		</div>
	);
}


