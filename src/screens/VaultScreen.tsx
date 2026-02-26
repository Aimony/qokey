import { useState, useEffect, useCallback } from 'react'
import { invoke } from '@tauri-apps/api/core'
import { Layout, message, Modal, Space, Input, Typography } from 'antd'
import { EntryForm } from '../components/EntryForm'
import { PasswordGenerator } from '../components/PasswordGenerator'
import { VaultSidebar } from '../components/vault/VaultSidebar'
import { VaultList } from '../components/vault/VaultList'
import { VaultDetail } from '../components/vault/VaultDetail'
import { EntryMeta, EntryDetail, VaultFolder } from '../types'
import './VaultScreen.css'

const { Content } = Layout
const { Text } = Typography

interface VaultScreenProps {
  onLocked: () => void
}

export function VaultScreen({ onLocked }: VaultScreenProps) {
  const [entries, setEntries] = useState<EntryMeta[]>([])
  const [folders, setFolders] = useState<VaultFolder[]>([])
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
  const [showAddFolder, setShowAddFolder] = useState(false)
  const [newFolderName, setNewFolderName] = useState('')

  const loadData = useCallback(async () => {
    try {
      const [entriesRes, foldersRes] = await Promise.all([
        invoke<EntryMeta[]>('list_entries'),
        invoke<VaultFolder[]>('get_folders')
      ])
      setEntries(entriesRes)
      setFolders(foldersRes)
    } catch (e) {
      console.error('Failed to load data:', e)
      message.error('Failed to load data')
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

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
      // Check if already in trash
      const entry = entries.find(e => e.id === id)
      if (entry?.trash) {
        await invoke('delete_entry', { id })
        message.success('Entry permanently deleted')
      } else {
        await invoke('move_to_trash', { id })
        message.success('Entry moved to trash')
      }
      setSelectedId(null)
      setSelectedEntry(null)
      await loadData()
    } catch (e) {
      console.error('Failed to delete/move to trash entry:', e)
      message.error('Failed to delete entry')
    }
  }

  const handleFavoriteToggle = async (id: string) => {
    try {
      await invoke('toggle_favorite', { id })
      if (selectedId === id && selectedEntry) {
        setSelectedEntry({ ...selectedEntry, favorite: !selectedEntry.favorite })
      }
      await loadData()
    } catch (e) {
      message.error('Failed to update favorite status')
    }
  }

  const handleRestore = async (id: string) => {
    try {
      await invoke('restore_from_trash', { id })
      if (selectedId === id && selectedEntry) {
        setSelectedEntry({ ...selectedEntry, trash: false })
      }
      await loadData()
      message.success('Entry restored')
    } catch (e) {
      message.error('Failed to restore entry')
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
      await loadData()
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
      await loadData()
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
      <Layout style={{ height: '100vh', background: 'var(--bg-primary)' }}>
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
              background: 'var(--bg-secondary)',
              padding: '2rem',
              borderRadius: '16px',
              boxShadow: 'var(--shadow-lg)'
            }}
          >
            <EntryForm
              mode={view}
              folders={folders.map(f => ({ label: f.name, value: f.id }))}
              initial={
                view === 'edit' && selectedEntry
                  ? {
                    title: selectedEntry.title,
                    username: selectedEntry.username,
                    password: selectedEntry.password,
                    url: selectedEntry.url || undefined,
                    notes: selectedEntry.notes || undefined,
                    folder_id: selectedEntry.folder_id || undefined
                  }
                  : {
                    folder_id: (activeTab !== 'all' && activeTab !== 'favorites' && activeTab !== 'trash') ? activeTab : undefined
                  }
              }
              onSubmit={view === 'add' ? handleAddSubmit : handleEditSubmit}
              onCancel={() => setView('list')}
            />
          </div>
        </Content>
      </Layout>
    )
  }

  // Filter entries based on activeTab
  let visibleEntries = entries.filter(e => !e.trash) // default for all
  if (activeTab === 'trash') {
    visibleEntries = entries.filter(e => e.trash)
  } else if (activeTab === 'favorites') {
    visibleEntries = entries.filter(e => e.favorite && !e.trash)
  } else if (activeTab !== 'all') {
    // it's a folder id
    visibleEntries = entries.filter(e => e.folder_id === activeTab && !e.trash)
  }

  const handleAddFolder = () => {
    setShowAddFolder(true)
  }

  const submitAddFolder = async () => {
    if (!newFolderName.trim()) return
    try {
      await invoke('add_folder', { name: newFolderName.trim() })
      await loadData()
      message.success('Folder created')
      setShowAddFolder(false)
      setNewFolderName('')
    } catch (e) {
      message.error('Failed to create folder')
    }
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
        counts={{
          all: entries.filter(e => !e.trash).length,
          favorites: entries.filter(e => e.favorite && !e.trash).length,
          trash: entries.filter(e => e.trash).length,
        }}
        folders={folders}
        onAddFolder={handleAddFolder}
      />
      <div className="vs-main">
        <VaultList
          entries={visibleEntries}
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
            onFavoriteToggle={handleFavoriteToggle}
            onRestore={handleRestore}
          />
        ) : (
          <div className="vault-detail-col empty" data-tauri-drag-region>
            <div style={{ color: 'var(--text-muted)' }}>Select an entry to view details</div>
          </div>
        )}
      </div>

      {showGenerator && <PasswordGenerator onClose={() => setShowGenerator(false)} />}

      <Modal
        title={<span style={{ color: 'var(--text-primary)' }}>Change Master Password</span>}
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
          body: { background: 'var(--bg-secondary)' },
          header: { background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border-default)' }
        }}
        okButtonProps={{ style: { background: 'var(--accent-primary)' } }}
      >
        <Space direction="vertical" style={{ width: '100%', padding: '20px 0' }}>
          <Text style={{ color: 'var(--text-secondary)', display: 'block', marginBottom: '12px' }}>
            Enter a new master password. This will re-encrypt your entire vault.
          </Text>
          <Input.Password
            placeholder="New master password"
            size="large"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            style={{ background: 'var(--bg-input)', borderColor: 'var(--border-default)', color: 'var(--text-primary)' }}
          />
          <Input.Password
            placeholder="Confirm new password"
            size="large"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            style={{ background: 'var(--bg-input)', borderColor: 'var(--border-default)', color: 'var(--text-primary)' }}
          />
        </Space>
      </Modal>

      <Modal
        title={<span style={{ color: 'var(--text-primary)' }}>New Folder</span>}
        open={showAddFolder}
        onOk={submitAddFolder}
        onCancel={() => {
          setShowAddFolder(false)
          setNewFolderName('')
        }}
        okText="Create"
        styles={{
          mask: { backdropFilter: 'blur(4px)' },
          body: { background: 'var(--bg-secondary)' },
          header: { background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border-default)' }
        }}
        okButtonProps={{ style: { background: 'var(--accent-primary)' } }}
      >
        <Space direction="vertical" style={{ width: '100%', padding: '20px 0' }}>
          <Input
            placeholder="Folder Name"
            size="large"
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            style={{ background: 'var(--bg-input)', borderColor: 'var(--border-default)', color: 'var(--text-primary)' }}
            autoFocus
          />
        </Space>
      </Modal>
    </div>
  )
}
