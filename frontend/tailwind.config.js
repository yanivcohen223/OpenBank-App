/** @type {import('tailwindcss').Config} */
/*{
export default {
  content: [
    "./index.html",
    "./src/**//*.{js,ts,jsx,tsx}",
],
theme: {
extend: {
  fontFamily: {
    sans: ['"Inter"', 'sans-serif'],
  },
  colors: {
    // Modern Clean Light Theme
    brand: {
      50: '#f0f9ff',
      100: '#e0f2fe',
      500: '#0ea5e9', // Sky 500
      600: '#0284c7', // Sky 600
      700: '#0369a1', // Sky 700
    },
    slate: {
      50: '#f8fafc', // Main BG
      100: '#f1f5f9', // Secondary BG
      200: '#e2e8f0', // Borders
      600: '#475569', // Muted Text
      800: '#1e293b', // Headings
      900: '#0f172a', // Bold Headings
    },
    success: '#10b981', // Emerald 500
    warn: '#f59e0b',    // Amber 500
    danger: '#ef4444',  // Red 500
  },
  boxShadow: {
    'soft': '0 4px 20px -2px rgba(0, 0, 0, 0.05)',
    'card': '0 0 0 1px rgba(0,0,0,0.03), 0 2px 8px rgba(0,0,0,0.04)',
  },
  backgroundImage: {
    'gradient-brand': 'linear-gradient(135deg, #0ea5e9 0%, #3b82f6 100%)',
    'subtle-mesh': "url('https://grainy-gradients.vercel.app/noise.svg')", // Subtle texture
  }
},
},
plugins: [],
}
}*/

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // הגדרת פלטת הצבעים המותאמת אישית של הבנק (Brand)
        brand: {
          50: '#eff6ff',
          100: '#dbeafe',
          200: '#bfdbfe',
          300: '#93c5fd',
          400: '#60a5fa',
          500: '#3b82f6', // צבע הראשי (Blue-500)
          600: '#2563eb',
          700: '#1d4ed8',
          800: '#1e40af',
          900: '#1e3a8a',
          950: '#172554',
        },
      },
      // הגדרת הצללית המיוחדת לכרטיסים
      boxShadow: {
        'card': '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
      }
    },
  },
  plugins: [],
}