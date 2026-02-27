import React from 'react'
import ReactDOM from 'react-dom/client'
import { ConfigProvider, theme } from 'antd'
import zhCN from 'antd/locale/zh_CN'
import enUS from 'antd/locale/en_US'
import App from './App'
import { ThemeProvider, useTheme } from './contexts/ThemeContext'
import './styles/global.css' // ensure global styles load
import './i18n'
import { useTranslation } from 'react-i18next'

// Disable default context menu
document.addEventListener('contextmenu', (e) => {
  e.preventDefault()
})

const ThemeWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { resolvedTheme: currentTheme } = useTheme()
  const { i18n } = useTranslation()

  return (
    <ConfigProvider
      locale={i18n.language.startsWith('en') ? enUS : zhCN}
      theme={{
        algorithm: currentTheme === 'light' ? theme.defaultAlgorithm : theme.darkAlgorithm,
        token: {
          colorPrimary: currentTheme === 'light' ? '#4f46e5' : '#6366f1',
          colorBgBase: currentTheme === 'light' ? '#f8fafc' : '#0a0e1a',
          colorBgContainer: currentTheme === 'light' ? '#ffffff' : '#111827',
          colorBgElevated: currentTheme === 'light' ? '#ffffff' : '#1a2035',
          colorText: currentTheme === 'light' ? '#0f172a' : '#f1f5f9',
          colorTextSecondary: currentTheme === 'light' ? '#475569' : '#94a3b8',
          colorBorder:
            currentTheme === 'light' ? 'rgba(15, 23, 42, 0.12)' : 'rgba(148, 163, 184, 0.12)',
          fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
          borderRadius: 8,
          controlHeight: 40
        },
        components: {
          Modal: {
            contentBg: currentTheme === 'light' ? '#ffffff' : '#111827',
            headerBg: currentTheme === 'light' ? '#ffffff' : '#111827'
          },
          Input: {
            colorBgContainer: currentTheme === 'light' ? '#ffffff' : 'rgba(15, 20, 35, 0.8)',
            colorBorder:
              currentTheme === 'light' ? 'rgba(15, 23, 42, 0.12)' : 'rgba(148, 163, 184, 0.2)'
          },
          Select: {
            colorBgContainer: currentTheme === 'light' ? '#ffffff' : 'rgba(15, 20, 35, 0.8)',
            colorBorder:
              currentTheme === 'light' ? 'rgba(15, 23, 42, 0.12)' : 'rgba(148, 163, 184, 0.2)'
          }
        }
      }}
    >
      {children}
    </ConfigProvider>
  )
}

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <ThemeProvider>
      <ThemeWrapper>
        <App />
      </ThemeWrapper>
    </ThemeProvider>
  </React.StrictMode>
)
