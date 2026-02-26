import { useState, useEffect, useCallback } from 'react'
import { invoke } from '@tauri-apps/api/core'
import { Layout, message, Modal, Space, Input, Typography } from 'antd'
import { EntryForm } from '../components/EntryForm'
import { PasswordGenerator } from '../components/PasswordGenerator'
import { VaultSidebar } from '../components/vault/VaultSidebar'
import { VaultList } from '../components/vault/VaultList'
import { VaultDetail } from '../components/vault/VaultDetail'
import { EntryMeta, EntryDetail } from '../types'
import './VaultScreen.css'

const { Content } = Layout
const { Text } = Typography

interface VaultScreenProps {
  onLocked: () => void
}

export function VaultScreen({ onLocked }: VaultScreenProps) {
  const [entries, setEntries] = useState<EntryMeta[]>([])
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [selectedEntry, setSelectedEntry] = useState<EntryDetail | null>(null)
  const [view, setView] = useState<'list' | 'add' | 'edit'>('list')
  const [showGenerator, setShowGenerator] = useState(false)
  const [showChangePassword, setShowChangePassword] = useState(false)
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [changingPassword, setChangingPassword] = useState(false)
  const [activeTab, setActiveTab] = useState('all')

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
      return
    }
    try {
      const detail = await invoke<EntryDetail>('get_entry', { id })
      setSelectedId(id)
      setSelectedEntry(detail)
      if (view !== 'list') setView('list')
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

  if (view === 'add' || (view === 'edit' && selectedEntry)) {
    return (
      <Layout style={{ height: '100vh', background: '#0a0e1a' }}>
        <Content
          style={{
            padding: '2rem',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center'
          }}
          data-tauri-drag-region
        >
          <div
            style={{
              width: '100%',
              maxWidth: '600px',
              background: '#111827',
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
    <div className="vault-screen-wrapper">
      <VaultSidebar
        onAdd={() => setView('add')}
        onOpenGenerator={() => setShowGenerator(true)}
        onChangePassword={() => setShowChangePassword(true)}
        onLock={handleLock}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
      />
      <div className="vs-main">
        <VaultList
          entries={entries}
          search={search}
          setSearch={setSearch}
          selectedId={selectedId}
          onSelect={handleSelect}
        />
        {selectedId ? (
          <VaultDetail
            entry={selectedEntry}
            onEdit={() => setView('edit')}
            onDelete={handleDelete}
          />
        ) : (
          <div className="vault-detail-col empty" data-tauri-drag-region>
            <div style={{ color: '#64748b' }}>Select an entry to view details</div>
          </div>
        )}
      </div>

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
    </div>
  )
}
