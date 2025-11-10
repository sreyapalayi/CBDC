import React, { useEffect, useState } from 'react';
import { userClient } from '../api.js';
import { Link } from 'react-router-dom';

export default function Dashboard() {
	const [profile, setProfile] = useState(null);
	const aadhaar = localStorage.getItem('aadhaar');
	const name = localStorage.getItem('userName');

	useEffect(() => {
		async function load() {
			const { data } = await userClient().get(`/users/${encodeURIComponent(aadhaar)}`);
			setProfile(data);
		}
		load();
	}, [aadhaar]);

	if (!profile) return <div>Loading...</div>;

	return (
		<div className="grid md:grid-cols-3 gap-6">
			<div className="md:col-span-2 space-y-6">
				<div className="bg-white rounded-xl shadow p-6">
					<div className="flex items-center justify-between">
						<div className="flex items-center gap-4">
							{profile.profile_picture ? (
								<img src={profile.profile_picture} alt={name} className="w-20 h-20 rounded-full border-2 border-primary" />
							) : (
								<div className="w-20 h-20 rounded-full bg-primary flex items-center justify-center text-white text-2xl font-bold">
									{name?.charAt(0) || 'U'}
								</div>
							)}
							<div>
								<p className="text-slate-500">Welcome</p>
								<h2 className="text-2xl font-semibold">{name}</h2>
								<p className="text-sm text-slate-500">Aadhaar: {profile.aadhaar_mock}</p>
								<p className="text-sm text-slate-500">Phone: {profile.phone_mock}</p>
							</div>
						</div>
						<div className="text-right">
							<p className="text-slate-500">Wallet Balance</p>
							<p className="text-3xl font-bold text-green-700">₹{Number(profile.wallet_balance).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
						</div>
					</div>
					<div className="mt-6 flex gap-3">
						<Link to="/send" className="px-4 py-2 rounded-md bg-primary text-white">Send Money</Link>
						<Link to="/transactions" className="px-4 py-2 rounded-md bg-slate-200">View Transactions</Link>
					</div>
				</div>

				<div className="bg-white rounded-xl shadow p-6">
					<h3 className="text-lg font-semibold mb-4">Eligible Schemes</h3>
					<div className="grid sm:grid-cols-2 gap-4">
						{(profile.eligibleSchemes || []).map(s => (
							<div key={s.id} className="border rounded-lg p-4">
								<p className="font-medium">{s.title}</p>
								<p className="text-sm text-slate-600">{s.description}</p>
								<div className="mt-2 text-sm">
									<span className="font-semibold">Amount:</span> ₹{s.amount || 0} • <span className="font-semibold">Freq:</span> {s.frequency || 'N/A'}
								</div>
							</div>
						))}
					</div>
				</div>
			</div>
			<div className="space-y-6">
				<div className="bg-white rounded-xl shadow p-6">
					<h3 className="text-lg font-semibold mb-4">Profile</h3>
					<p className="text-sm"><span className="font-medium">Name:</span> {profile.name}</p>
					<p className="text-sm"><span className="font-medium">Aadhaar:</span> {profile.aadhaar_mock}</p>
					<p className="text-sm"><span className="font-medium">Address:</span> {profile.address}</p>
					<p className="text-sm"><span className="font-medium">Phone:</span> {profile.phone_mock}</p>
				</div>
			</div>
		</div>
	);
}


