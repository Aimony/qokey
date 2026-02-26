import React from 'react'
import ReactDOM from 'react-dom/client'
import { ConfigProvider, theme } from 'antd'
import App from './App'
import { ThemeProvider, useTheme } from './contexts/ThemeContext'
import './styles/global.css' // ensure global styles load

const ThemeWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { theme: currentTheme } = useTheme();

  return (
    <ConfigProvider
      theme={{
        algorithm: currentTheme === 'light' ? theme.defaultAlgorithm : theme.darkAlgorithm,
        token: {
          colorPrimary: currentTheme === 'light' ? '#4f46e5' : '#6366f1',
          colorBgBase: currentTheme === 'light' ? '#f8fafc' : '#0a0e1a',
          colorBgContainer: currentTheme === 'light' ? '#ffffff' : '#13192f',
          colorBgElevated: currentTheme === 'light' ? '#ffffff' : '#1a2035',
          fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
          borderRadius: 8
        }
      }}
    >
      {children}
    </ConfigProvider>
  );
};

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <ThemeProvider>
      <ThemeWrapper>
        <App />
      </ThemeWrapper>
    </ThemeProvider>
  </React.StrictMode>
)
