import { useState, useEffect, useCallback } from 'react'
import { invoke } from '@tauri-apps/api/core'
import {
  Layout,
  List,
  Input,
  Button,
  Space,
  Typography,
  Avatar,
  Descriptions,
  message,
  Tooltip,
  Empty
} from 'antd'
import {
  SearchOutlined,
  PlusOutlined,
  LockOutlined,
  EditOutlined,
  DeleteOutlined,
  CopyOutlined,
  CheckOutlined,
  EyeOutlined,
  EyeInvisibleOutlined,
  AppstoreOutlined,
  KeyOutlined
} from '@ant-design/icons'
import { Modal } from 'antd'
import { EntryForm } from '../components/EntryForm'
import { PasswordGenerator } from '../components/PasswordGenerator'
import './VaultScreen.css'

const { Header, Sider, Content } = Layout
const { Title, Text, Paragraph } = Typography

interface EntryMeta {
  id: string
  title: string
  username: string
  url: string | null
  created_at: number
  updated_at: number
}

interface EntryDetail extends EntryMeta {
  password: string
  notes: string | null
}

interface VaultScreenProps {
  onLocked: () => void
}

export function VaultScreen({ onLocked }: VaultScreenProps) {
  const [entries, setEntries] = useState<EntryMeta[]>([])
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [selectedEntry, setSelectedEntry] = useState<EntryDetail | null>(null)
  const [showPassword, setShowPassword] = useState(false)
  const [copied, setCopied] = useState<string | null>(null)
  const [view, setView] = useState<'list' | 'add' | 'edit'>('list')
  const [showGenerator, setShowGenerator] = useState(false)
  const [showChangePassword, setShowChangePassword] = useState(false)
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [changingPassword, setChangingPassword] = useState(false)

  const loadEntries = useCallback(async () => {
    try {
      const result = await invoke<EntryMeta[]>('list_entries')
      setEntries(result)
    } catch (e) {
      console.error('Failed to load entries:', e)
      message.error('Failed to load entries')
    }
  }, [])

  useEffect(() => {
    loadEntries()
  }, [loadEntries])

  const handleSelect = async (id: string) => {
    if (selectedId === id) {
      setSelectedId(null)
      setSelectedEntry(null)
      setShowPassword(false)
      return
    }
    try {
      const detail = await invoke<EntryDetail>('get_entry', { id })
      setSelectedId(id)
      setSelectedEntry(detail)
      setShowPassword(false)
    } catch (e) {
      console.error('Failed to get entry:', e)
      message.error('Failed to load entry details')
    }
  }

  const handleDelete = async (id: string) => {
    try {
      await invoke('delete_entry', { id })
      setSelectedId(null)
      setSelectedEntry(null)
      message.success('Entry deleted')
      await loadEntries()
    } catch (e) {
      console.error('Failed to delete entry:', e)
      message.error('Failed to delete entry')
    }
  }

  const handleLock = async () => {
    try {
      await invoke('lock_vault')
      onLocked()
    } catch (e) {
      console.error('Failed to lock vault:', e)
    }
  }

  const handleCopy = async (text: string, field: string) => {
    await navigator.clipboard.writeText(text)
    setCopied(field)
    message.success(`${field} copied to clipboard`)
    setTimeout(() => setCopied(null), 2000)
    setTimeout(async () => {
      try {
        await navigator.clipboard.writeText('')
      } catch { }
    }, 30000)
  }

  const handleAddSubmit = async (data: any) => {
    try {
      await invoke('add_entry', { input: data })
      setView('list')
      message.success('Entry added')
      await loadEntries()
    } catch (e) {
      console.error('Failed to add entry:', e)
      message.error('Failed to add entry')
    }
  }

  const handleEditSubmit = async (data: any) => {
    if (!selectedId) return
    try {
      await invoke('update_entry', { id: selectedId, input: data })
      setView('list')
      setSelectedId(null)
      setSelectedEntry(null)
      message.success('Entry updated')
      await loadEntries()
    } catch (e) {
      console.error('Failed to update entry:', e)
      message.error('Failed to update entry')
    }
  }

  const handleChangePassword = async () => {
    if (!newPassword) {
      message.error('Please enter a new password')
      return
    }
    if (newPassword !== confirmPassword) {
      message.error('Passwords do not match')
      return
    }

    setChangingPassword(true)
    try {
      // Convert string to bytes for the backend
      const passwordBytes = new TextEncoder().encode(newPassword)
      await invoke('change_master_password', { newPassword: Array.from(passwordBytes) })
      message.success('Master password changed successfully')
      setShowChangePassword(false)
      setNewPassword('')
      setConfirmPassword('')
    } catch (e) {
      console.error('Failed to change master password:', e)
      message.error(typeof e === 'string' ? e : 'Failed to change master password')
    } finally {
      setChangingPassword(false)
    }
  }

  const filtered = entries.filter(
    (e) =>
      e.title.toLowerCase().includes(search.toLowerCase()) ||
      e.username.toLowerCase().includes(search.toLowerCase()) ||
      (e.url && e.url.toLowerCase().includes(search.toLowerCase()))
  )

  const formatDate = (ts: number) => {
    const d = new Date(ts * 1000)
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  }

  const getInitial = (title: string) => title.charAt(0).toUpperCase()

  const getAccentColor = (title: string) => {
    const colors = [
      '#6366f1',
      '#8b5cf6',
      '#ec4899',
      '#f59e0b',
      '#10b981',
      '#06b6d4',
      '#f43f5e',
      '#84cc16'
    ]
    let hash = 0
    for (let i = 0; i < title.length; i++) hash = title.charCodeAt(i) + ((hash << 5) - hash)
    return colors[Math.abs(hash) % colors.length]
  }

  if (view === 'add' || (view === 'edit' && selectedEntry)) {
    return (
      <Layout style={{ height: '100vh', background: 'var(--bg-primary)' }}>
        <Content
          style={{
            padding: '2rem',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center'
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '600px',
              background: 'var(--bg-card)',
              padding: '2rem',
              borderRadius: '16px',
              boxShadow: 'var(--shadow-lg)'
            }}
          >
            <EntryForm
              mode={view}
              initial={
                view === 'edit' && selectedEntry
                  ? {
                    title: selectedEntry.title,
                    username: selectedEntry.username,
                    password: selectedEntry.password,
                    url: selectedEntry.url || undefined,
                    notes: selectedEntry.notes || undefined
                  }
                  : undefined
              }
              onSubmit={view === 'add' ? handleAddSubmit : handleEditSubmit}
              onCancel={() => setView('list')}
            />
          </div>
        </Content>
      </Layout>
    )
  }

  return (
    <Layout style={{ height: '100vh' }}>
      {/* Titlebar */}
      <Header
        style={{
          background: '#0a0e1a',
          borderBottom: '1px solid #1f2937',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 20px',
          height: '60px'
        }}
        data-tauri-drag-region
      >
        <Space data-tauri-drag-region>
          <span style={{ fontSize: '24px' }}>🔐</span>
          <Title level={4} style={{ margin: 0, color: '#f1f5f9' }}>
            qokey
          </Title>
        </Space>
        <Space>
          <Tooltip title="Password Generator">
            <Button
              type="text"
              icon={<AppstoreOutlined />}
              style={{ color: '#fff' }}
              onClick={() => setShowGenerator(true)}
            />
          </Tooltip>
          <Tooltip title="Change Master Password">
            <Button
              type="text"
              icon={<KeyOutlined />}
              style={{ color: '#fff' }}
              onClick={() => setShowChangePassword(true)}
            />
          </Tooltip>
          <Tooltip title="Lock Vault">
            <Button
              type="text"
              icon={<LockOutlined />}
              style={{ color: '#fff' }}
              onClick={handleLock}
            />
          </Tooltip>
        </Space>
      </Header>

      <Layout>
        {/* Sidebar */}
        <Sider
          width={320}
          style={{
            background: '#111827',
            borderRight: '1px solid #1f2937',
            display: 'flex',
            flexDirection: 'column'
          }}
        >
          <div style={{ padding: '16px' }}>
            <Input
              prefix={<SearchOutlined style={{ color: '#64748b' }} />}
              placeholder="Search entries..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              allowClear
              size="large"
              style={{ background: '#1f2937', borderColor: 'transparent', color: '#fff' }}
            />
          </div>

          <div style={{ padding: '0 16px 16px' }}>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              block
              size="large"
              onClick={() => setView('add')}
              style={{ background: '#6366f1' }}
            >
              Add Entry
            </Button>
          </div>

          <div style={{ flex: 1, overflowY: 'auto' }} className="vault-entries">
            <List
              dataSource={filtered}
              locale={{
                emptyText: (
                  <Empty description="No entries found" image={Empty.PRESENTED_IMAGE_SIMPLE} />
                )
              }}
              renderItem={(entry) => (
                <List.Item
                  onClick={() => handleSelect(entry.id)}
                  style={{
                    padding: '12px 16px',
                    cursor: 'pointer',
                    borderBottom: '1px solid #1f2937',
                    background:
                      selectedId === entry.id ? 'rgba(99, 102, 241, 0.15)' : 'transparent',
                    transition: 'all 0.2s',
                    borderLeft:
                      selectedId === entry.id ? '3px solid #6366f1' : '3px solid transparent'
                  }}
                  className="vault-list-item"
                >
                  <List.Item.Meta
                    avatar={
                      <Avatar
                        style={{
                          backgroundColor: getAccentColor(entry.title),
                          verticalAlign: 'middle'
                        }}
                        size="large"
                      >
                        {getInitial(entry.title)}
                      </Avatar>
                    }
                    title={
                      <Text style={{ color: '#f1f5f9', fontSize: '15px' }}>{entry.title}</Text>
                    }
                    description={<Text style={{ color: '#94a3b8' }}>{entry.username || '—'}</Text>}
                  />
                </List.Item>
              )}
            />
          </div>
        </Sider>

        {/* Main Content */}
        <Content style={{ background: '#0a0e1a', padding: '32px', overflowY: 'auto' }}>
          {selectedEntry ? (
            <div className="animate-fade-in" style={{ maxWidth: '800px', margin: '0 auto' }}>
              <div style={{ display: 'flex', alignItems: 'center', marginBottom: '32px' }}>
                <Avatar
                  style={{
                    backgroundColor: getAccentColor(selectedEntry.title),
                    marginRight: '16px'
                  }}
                  size={64}
                >
                  <span style={{ fontSize: '24px' }}>{getInitial(selectedEntry.title)}</span>
                </Avatar>
                <div>
                  <Title level={2} style={{ margin: 0 }}>
                    {selectedEntry.title}
                  </Title>
                  <Text type="secondary">Updated {formatDate(selectedEntry.updated_at)}</Text>
                </div>
                <div style={{ marginLeft: 'auto' }}>
                  <Space>
                    <Button icon={<EditOutlined />} onClick={() => setView('edit')}>
                      Edit
                    </Button>
                    <Button
                      danger
                      icon={<DeleteOutlined />}
                      onClick={() => handleDelete(selectedEntry.id)}
                    >
                      Delete
                    </Button>
                  </Space>
                </div>
              </div>

              <Descriptions
                column={1}
                bordered
                size="middle"
                style={{ background: '#111827', borderRadius: '8px', overflow: 'hidden' }}
              >
                <Descriptions.Item
                  label="Username"
                  labelStyle={{ width: '150px', background: '#1a2035' }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}
                  >
                    <Text copyable={{ text: selectedEntry.username }}>
                      {selectedEntry.username || '—'}
                    </Text>
                  </div>
                </Descriptions.Item>

                <Descriptions.Item label="Password" labelStyle={{ background: '#1a2035' }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      width: '100%'
                    }}
                  >
                    <Text style={{ fontFamily: 'monospace', letterSpacing: '1px' }}>
                      {showPassword
                        ? selectedEntry.password
                        : '•'.repeat(Math.min(selectedEntry.password.length, 24))}
                    </Text>
                    <Space>
                      <Button
                        type="text"
                        icon={showPassword ? <EyeInvisibleOutlined /> : <EyeOutlined />}
                        onClick={() => setShowPassword(!showPassword)}
                      />
                      <Button
                        type="text"
                        icon={
                          copied === 'password' ? (
                            <CheckOutlined style={{ color: '#10b981' }} />
                          ) : (
                            <CopyOutlined />
                          )
                        }
                        onClick={() => handleCopy(selectedEntry.password, 'password')}
                      />
                    </Space>
                  </div>
                </Descriptions.Item>

                {selectedEntry.url && (
                  <Descriptions.Item label="URL" labelStyle={{ background: '#1a2035' }}>
                    <Text copyable={{ text: selectedEntry.url }}>
                      <a href={selectedEntry.url} target="_blank" rel="noopener noreferrer">
                        {selectedEntry.url}
                      </a>
                    </Text>
                  </Descriptions.Item>
                )}

                {selectedEntry.notes && (
                  <Descriptions.Item label="Notes" labelStyle={{ background: '#1a2035' }}>
                    <Paragraph style={{ margin: 0, whiteSpace: 'pre-wrap' }}>
                      {selectedEntry.notes}
                    </Paragraph>
                  </Descriptions.Item>
                )}
              </Descriptions>
            </div>
          ) : (
            <div
              style={{
                height: '100%',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center'
              }}
            >
              <Empty
                description={
                  <span style={{ color: '#64748b', fontSize: '16px' }}>
                    Select an entry to view details
                  </span>
                }
                image={Empty.PRESENTED_IMAGE_SIMPLE}
              />
            </div>
          )}
        </Content>
      </Layout>

      {showGenerator && <PasswordGenerator onClose={() => setShowGenerator(false)} />}

      <Modal
        title={<span style={{ color: '#f1f5f9' }}>Change Master Password</span>}
        open={showChangePassword}
        onOk={handleChangePassword}
        onCancel={() => {
          setShowChangePassword(false)
          setNewPassword('')
          setConfirmPassword('')
        }}
        okText="Change Password"
        confirmLoading={changingPassword}
        styles={{
          mask: { backdropFilter: 'blur(4px)' },
          body: { background: '#111827' },
          header: { background: '#111827', borderBottom: '1px solid #1f2937' }
        }}
        okButtonProps={{ style: { background: '#6366f1' } }}
      >
        <Space direction="vertical" style={{ width: '100%', padding: '20px 0' }}>
          <Text style={{ color: '#94a3b8', display: 'block', marginBottom: '12px' }}>
            Enter a new master password. This will re-encrypt your entire vault.
          </Text>
          <Input.Password
            placeholder="New master password"
            size="large"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            style={{ background: '#1f2937', borderColor: '#374151', color: '#fff' }}
          />
          <Input.Password
            placeholder="Confirm new password"
            size="large"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            style={{ background: '#1f2937', borderColor: '#374151', color: '#fff' }}
          />
        </Space>
      </Modal>
    </Layout>
  )
}
