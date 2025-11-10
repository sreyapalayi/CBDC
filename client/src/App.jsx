import React from 'react';
import { Routes, Route, Link, useNavigate, Navigate } from 'react-router-dom';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import SendMoney from './pages/SendMoney.jsx';
import Transactions from './pages/Transactions.jsx';
import AdminLogin from './pages/AdminLogin.jsx';
import AdminPanel from './pages/AdminPanel.jsx';

function Layout({ children }) {
	return (
		<div className="min-h-screen bg-slate-50">
			<header className="bg-primary text-white shadow-sm">
				<div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
					<Link className="font-semibold text-xl" to="/">CBDC Demo</Link>
					<nav className="space-x-4">
						<Link className="hover:underline" to="/dashboard">Dashboard</Link>
						<Link className="hover:underline" to="/transactions">Transactions</Link>
						<Link className="hover:underline" to="/send">Send</Link>
						<Link className="hover:underline" to="/admin">Admin</Link>
					</nav>
				</div>
			</header>
			<main className="max-w-6xl mx-auto px-4 py-6">{children}</main>
			<footer className="py-8 text-center text-sm text-slate-500">CBDC Demo • For demo only</footer>
		</div>
	);
}

function RequireUser({ children }) {
	const token = localStorage.getItem('token');
	return token ? children : <Navigate to="/" replace />;
}

export default function App() {
	return (
		<Layout>
			<Routes>
				<Route index element={<Login />} />
				<Route path="/dashboard" element={<RequireUser><Dashboard /></RequireUser>} />
				<Route path="/send" element={<RequireUser><SendMoney /></RequireUser>} />
				<Route path="/transactions" element={<RequireUser><Transactions /></RequireUser>} />
				<Route path="/admin" element={<AdminLogin />} />
				<Route path="/admin/panel" element={<AdminPanel />} />
			</Routes>
		</Layout>
	);
}


