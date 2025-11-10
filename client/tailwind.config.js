/** @type {import('tailwindcss').Config} */
export default {
	content: ['./index.html', './src/**/*.{js,jsx}'],
	theme: {
		extend: {
			colors: {
				primary: {
					DEFAULT: '#0f4c81',
					light: '#16639f',
					dark: '#0b3b64'
				},
				accent: '#e0b100'
			}
		}
	},
	plugins: [require('@tailwindcss/forms')]
};


