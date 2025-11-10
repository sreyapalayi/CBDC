import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authClient } from '../api.js';

export default function Login() {
	const [aadhaar, setAadhaar] = useState('');
	const [otpPhase, setOtpPhase] = useState(false);
	const [otp, setOtp] = useState('');
	const [message, setMessage] = useState('');
	const navigate = useNavigate();

	async function requestOtp(e) {
		e.preventDefault();
		setMessage('');
		try {
			await authClient.post('/auth/request-otp', { aadhaar });
			setOtpPhase(true);
			setMessage('OTP sent (mock). Use 000000.');
		} catch (err) {
			setMessage(err?.response?.data?.error || 'Failed to request OTP');
		}
	}

	async function verifyOtp(e) {
		e.preventDefault();
		setMessage('');
		try {
			const { data } = await authClient.post('/auth/verify-otp', { aadhaar, otp });
			localStorage.setItem('token', data.token);
			localStorage.setItem('aadhaar', data.user.aadhaar_mock);
			localStorage.setItem('userName', data.user.name);
			navigate('/dashboard');
		} catch (err) {
			setMessage(err?.response?.data?.error || 'Invalid OTP');
		}
	}

	return (
		<div className="max-w-md mx-auto">
			<div className="bg-white rounded-xl shadow p-6 mt-8">
				<h1 className="text-2xl font-semibold text-primary mb-4">Login with Aadhaar (Mock)</h1>
				{!otpPhase ? (
					<form onSubmit={requestOtp} className="space-y-4">
						<div>
							<label className="block text-sm font-medium">Aadhaar (Mock)</label>
							<input className="mt-1 w-full rounded-md border-slate-300" value={aadhaar} onChange={e => setAadhaar(e.target.value)} placeholder="8000 0000 0001" />
						</div>
						<button type="submit" className="w-full bg-primary hover:bg-primary-light text-white rounded-md py-2">Send OTP</button>
					</form>
				) : (
					<form onSubmit={verifyOtp} className="space-y-4">
						<div>
							<label className="block text-sm font-medium">Enter OTP</label>
							<input className="mt-1 w-full rounded-md border-slate-300" value={otp} onChange={e => setOtp(e.target.value)} placeholder="000000" />
						</div>
						<button type="submit" className="w-full bg-primary hover:bg-primary-light text-white rounded-md py-2">Verify & Enter</button>
					</form>
				)}
				{message && <p className="mt-3 text-sm text-slate-600">{message}</p>}
			</div>
			<div className="text-center text-sm mt-4">
				<p>Demo Aadhaar: 8000 0000 0001 ... 0006</p>
			</div>
		</div>
	);
}


