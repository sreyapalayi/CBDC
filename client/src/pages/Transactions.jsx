import React, { useEffect, useState } from 'react';
import { userClient } from '../api.js';

export default function Transactions() {
	const aadhaar = localStorage.getItem('aadhaar');
	const [txs, setTxs] = useState([]);
	const [page, setPage] = useState(1);
	const [total, setTotal] = useState(0);
	const [pageSize] = useState(10);

	useEffect(() => {
		async function load() {
			const { data } = await userClient().get(`/users/${encodeURIComponent(aadhaar)}/transactions?page=${page}&pageSize=${pageSize}`);
			setTxs(data.transactions);
			setTotal(data.total);
		}
		load();
	}, [aadhaar, page, pageSize]);

	return (
		<div className="bg-white rounded-xl shadow p-6">
			<h1 className="text-xl font-semibold mb-4 text-primary">Transactions</h1>
			<div className="overflow-x-auto">
				<table className="min-w-full text-sm">
					<thead>
						<tr className="text-left text-slate-500">
							<th className="py-2 pr-4">Date</th>
							<th className="py-2 pr-4">Txn ID</th>
							<th className="py-2 pr-4">Type</th>
							<th className="py-2 pr-4">Amount</th>
							<th className="py-2 pr-4">Counterparty</th>
							<th className="py-2">Balance After</th>
						</tr>
					</thead>
					<tbody>
						{txs.map(t => (
							<tr key={t.tx_id} className="border-t">
								<td className="py-2 pr-4">{new Date(t.date).toLocaleString()}</td>
								<td className="py-2 pr-4 font-mono">{t.tx_id}</td>
								<td className={`py-2 pr-4 ${t.type === 'credit' ? 'text-green-700' : 'text-red-700'}`}>{t.type}</td>
								<td className="py-2 pr-4">₹{t.amount}</td>
								<td className="py-2 pr-4">{t.counterparty_aadhaar || '-'}</td>
								<td className="py-2">₹{t.balance_after?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
							</tr>
						))}
					</tbody>
				</table>
			</div>
			<div className="mt-4 flex items-center justify-between">
				<button disabled={page <= 1} onClick={() => setPage(p => Math.max(1, p - 1))} className="px-3 py-1 rounded border disabled:opacity-50">Prev</button>
				<p className="text-sm text-slate-600">Page {page} of {Math.max(1, Math.ceil(total / pageSize))}</p>
				<button disabled={page >= Math.ceil(total / pageSize)} onClick={() => setPage(p => p + 1)} className="px-3 py-1 rounded border disabled:opacity-50">Next</button>
			</div>
		</div>
	);
}


