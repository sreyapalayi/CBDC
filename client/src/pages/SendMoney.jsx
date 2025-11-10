import React, { useState } from 'react';
import { userClient } from '../api.js';

export default function SendMoney() {
	const [toAadhaar, setToAadhaar] = useState('');
	const [amount, setAmount] = useState('');
	const [note, setNote] = useState('');
	const [message, setMessage] = useState('');
	const fromAadhaar = localStorage.getItem('aadhaar');

	async function onSubmit(e) {
		e.preventDefault();
		setMessage('');
		try {
			const { data } = await userClient().post('/tx/send', {
				fromAadhaar,
				toAadhaar: toAadhaar.trim(),
				amount: Number(amount),
				note
			});
			setMessage(`Success! Transaction ID: ${data.debit_tx_id}. New balance: ₹${data.from_balance_after.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`);
			setToAadhaar('');
			setAmount('');
			setNote('');
			// Refresh dashboard balance by reloading page after 2 seconds
			setTimeout(() => {
				window.location.href = '/';
			}, 2000);
		} catch (err) {
			setMessage(err?.response?.data?.error || 'Transfer failed');
		}
	}

	return (
		<div className="max-w-md mx-auto">
			<div className="bg-white rounded-xl shadow p-6">
				<h1 className="text-xl font-semibold mb-4 text-primary">Send Money</h1>
				<form onSubmit={onSubmit} className="space-y-4">
					<div>
						<label className="block text-sm font-medium">Recipient Aadhaar</label>
						<input className="mt-1 w-full rounded-md border-slate-300" value={toAadhaar} onChange={e => setToAadhaar(e.target.value)} placeholder="8000 0000 0002" />
					</div>
					<div>
						<label className="block text-sm font-medium">Amount (₹)</label>
						<input className="mt-1 w-full rounded-md border-slate-300" value={amount} onChange={e => setAmount(e.target.value)} type="number" step="0.01" />
					</div>
					<div>
						<label className="block text-sm font-medium">Note (optional)</label>
						<input className="mt-1 w-full rounded-md border-slate-300" value={note} onChange={e => setNote(e.target.value)} placeholder="Payment for services" />
					</div>
					<button type="submit" className="w-full bg-primary hover:bg-primary-light text-white rounded-md py-2">Send</button>
				</form>
				{message && <p className="mt-3 text-sm">{message}</p>}
			</div>
		</div>
	);
}


