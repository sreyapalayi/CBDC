import React, { useEffect, useState } from 'react';
import { adminClient } from '../api.js';

export default function AdminPanel() {
	const [schemes, setSchemes] = useState([]);
	const [form, setForm] = useState({ code: '', title: '', description: '', amount: 0, frequency: 'monthly' });
	const [assign, setAssign] = useState({ schemeId: '', aadhaars: '' });
	const [logs, setLogs] = useState([]);
	const [message, setMessage] = useState('');
	const [searchQuery, setSearchQuery] = useState('');
	const [searchResults, setSearchResults] = useState([]);
	const [selectedUser, setSelectedUser] = useState(null);
	const [userTransactions, setUserTransactions] = useState(null);

	async function load() {
		const { data } = await adminClient().get('/schemes');
		setSchemes(data);
		const logsRes = await adminClient().get('/admin/logs');
		setLogs(logsRes.data);
	}

	useEffect(() => {
		load();
	}, []);

	async function createScheme(e) {
		e.preventDefault();
		setMessage('');
		try {
			await adminClient().post('/admin/schemes', {
				...form,
				amount: Number(form.amount)
			});
			setForm({ code: '', title: '', description: '', amount: 0, frequency: 'monthly' });
			await load();
			setMessage('Scheme created');
		} catch (err) {
			setMessage(err?.response?.data?.error || 'Failed to create scheme');
		}
	}

	async function assignScheme(e) {
		e.preventDefault();
		setMessage('');
		try {
			const aadhaars = assign.aadhaars.split(',').map(s => s.trim()).filter(Boolean);
			await adminClient().post(`/admin/schemes/${assign.schemeId}/assign`, { aadhaars });
			setAssign({ schemeId: '', aadhaars: '' });
			setMessage('Assigned successfully');
		} catch (err) {
			setMessage(err?.response?.data?.error || 'Failed to assign');
		}
	}

	async function runPayments(id) {
		setMessage('');
		try {
			await adminClient().post('/admin/payments/run', { schemeId: id });
			await load();
			setMessage('Payment run triggered');
		} catch (err) {
			setMessage(err?.response?.data?.error || 'Failed to run payments');
		}
	}

	async function searchUsers() {
		if (!searchQuery.trim()) return;
		try {
			const { data } = await adminClient().get(`/admin/users/search?q=${encodeURIComponent(searchQuery)}`);
			setSearchResults(data);
		} catch (err) {
			setMessage(err?.response?.data?.error || 'Search failed');
		}
	}

	async function viewUserTransactions(aadhaar) {
		try {
			const { data } = await adminClient().get(`/admin/users/${encodeURIComponent(aadhaar)}/transactions`);
			setUserTransactions(data);
			setSelectedUser(aadhaar);
		} catch (err) {
			setMessage(err?.response?.data?.error || 'Failed to load transactions');
		}
	}

	return (
		<div className="grid md:grid-cols-2 gap-6">
			<div className="bg-white rounded-xl shadow p-6">
				<h2 className="text-lg font-semibold mb-4 text-primary">Schemes</h2>
				<div className="space-y-3">
					{schemes.map(s => (
						<div key={s.id} className="border rounded-lg p-3">
							<div className="flex items-center justify-between">
								<div>
									<p className="font-medium">{s.title} <span className="text-xs text-slate-500">({s.code})</span></p>
									<p className="text-sm text-slate-600">{s.description}</p>
								</div>
								<button onClick={() => runPayments(s.id)} className="px-3 py-1 rounded bg-green-600 text-white">Run Payment</button>
							</div>
							<p className="text-sm mt-1">Amount: ₹{s.amount || 0} • Freq: {s.frequency || 'N/A'}</p>
						</div>
					))}
				</div>
				<form onSubmit={createScheme} className="mt-6 space-y-3">
					<h3 className="font-semibold">Create Scheme</h3>
					<input className="w-full rounded border-slate-300" placeholder="Code" value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value }))} />
					<input className="w-full rounded border-slate-300" placeholder="Title" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
					<input className="w-full rounded border-slate-300" placeholder="Description" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
					<input type="number" step="0.01" className="w-full rounded border-slate-300" placeholder="Amount" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} />
					<select className="w-full rounded border-slate-300" value={form.frequency} onChange={e => setForm(f => ({ ...f, frequency: e.target.value }))}>
						<option value="monthly">monthly</option>
						<option value="one-time">one-time</option>
					</select>
					<button className="px-4 py-2 rounded bg-primary text-white">Create</button>
				</form>
			</div>
			<div className="space-y-6">
				<div className="bg-white rounded-xl shadow p-6">
					<h2 className="text-lg font-semibold mb-4 text-primary">User Search & Transactions</h2>
					<div className="space-y-3">
						<div className="flex gap-2">
							<input 
								className="flex-1 rounded border-slate-300" 
								placeholder="Search by Aadhaar or name" 
								value={searchQuery} 
								onChange={e => setSearchQuery(e.target.value)}
								onKeyPress={e => e.key === 'Enter' && searchUsers()}
							/>
							<button onClick={searchUsers} className="px-4 py-2 rounded bg-primary text-white">Search</button>
						</div>
						{searchResults.length > 0 && (
							<div className="border rounded p-3 max-h-60 overflow-y-auto">
								{searchResults.map(u => (
									<div key={u.id} className="flex items-center justify-between p-2 hover:bg-slate-50 rounded">
										<div className="flex items-center gap-3">
											{u.profile_picture ? (
												<img src={u.profile_picture} alt={u.name} className="w-10 h-10 rounded-full" />
											) : (
												<div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-white text-sm font-bold">
													{u.name?.charAt(0) || 'U'}
												</div>
											)}
											<div>
												<p className="font-medium">{u.name}</p>
												<p className="text-xs text-slate-500">{u.aadhaar_mock}</p>
												<p className="text-xs text-slate-500">Balance: ₹{Number(u.wallet_balance).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
											</div>
										</div>
										<button onClick={() => viewUserTransactions(u.aadhaar_mock)} className="px-3 py-1 rounded bg-blue-600 text-white text-sm">View Tx</button>
									</div>
								))}
							</div>
						)}
					</div>
					{userTransactions && (
						<div className="mt-4 border rounded p-4 max-h-96 overflow-y-auto">
							<div className="flex items-center justify-between mb-3">
								<h3 className="font-semibold">Transactions for {selectedUser}</h3>
								<button onClick={() => { setUserTransactions(null); setSelectedUser(null); }} className="text-sm text-slate-500">Close</button>
							</div>
							<p className="text-sm text-slate-600 mb-2">Total: {userTransactions.total} transactions</p>
							<div className="space-y-2">
								{userTransactions.transactions.map(tx => (
									<div key={tx.tx_id} className="border rounded p-2 text-sm">
										<div className="flex items-center justify-between">
											<div>
												<p className="font-medium">{tx.type === 'credit' ? 'Credit' : 'Debit'}: ₹{Number(tx.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
												<p className="text-xs text-slate-600">{tx.note}</p>
												{tx.from_name && <p className="text-xs text-slate-500">From: {tx.from_name} ({tx.from_aadhaar})</p>}
												{tx.to_name && <p className="text-xs text-slate-500">To: {tx.to_name} ({tx.to_aadhaar})</p>}
											</div>
											<div className="text-right">
												<p className="text-xs text-slate-500">{new Date(tx.date).toLocaleString()}</p>
												<p className="text-xs font-medium">Balance: ₹{Number(tx.balance_after).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
											</div>
										</div>
									</div>
								))}
							</div>
						</div>
					)}
				</div>
				<div className="bg-white rounded-xl shadow p-6">
					<h2 className="text-lg font-semibold mb-4 text-primary">Assign Eligibility</h2>
					<form onSubmit={assignScheme} className="space-y-3">
						<select className="w-full rounded border-slate-300" value={assign.schemeId} onChange={e => setAssign(a => ({ ...a, schemeId: e.target.value }))}>
							<option value="">Select scheme</option>
							{schemes.map(s => <option key={s.id} value={s.id}>{s.title}</option>)}
						</select>
						<textarea className="w-full rounded border-slate-300" rows="3" placeholder="Comma-separated Aadhaar IDs" value={assign.aadhaars} onChange={e => setAssign(a => ({ ...a, aadhaars: e.target.value }))}></textarea>
						<button className="px-4 py-2 rounded bg-primary text-white">Assign</button>
					</form>
				</div>
				<div className="bg-white rounded-xl shadow p-6">
					<h2 className="text-lg font-semibold mb-4 text-primary">Audit Logs</h2>
					<ul className="space-y-2 text-sm">
						{logs.map(l => (
							<li key={l.id} className="border rounded p-2">
								<p className="font-medium">{l.action}</p>
								<p className="text-slate-600">{l.details}</p>
								<p className="text-xs text-slate-500">{new Date(l.created_at).toLocaleString()}</p>
							</li>
						))}
					</ul>
				</div>
				{message && <p className="text-sm">{message}</p>}
			</div>
		</div>
	);
}


