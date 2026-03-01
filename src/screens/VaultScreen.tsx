import { useState, useEffect, useCallback } from 'react'
import { invoke } from '@tauri-apps/api/core'
import { message, Modal, Space, Input, Typography, Grid, Drawer } from 'antd'
import { EntryForm } from '../components/EntryForm'
import { useTranslation } from 'react-i18next'
import { PasswordGenerator } from '../components/PasswordGenerator'
import { VaultSidebar } from '../components/vault/VaultSidebar'
import { VaultList } from '../components/vault/VaultList'
import { VaultDetail } from '../components/vault/VaultDetail'
import { VaultGraph } from '../components/vault/VaultGraph'
import { EntryMeta, EntryDetail, VaultFolder } from '../types'
import './VaultScreen.css'

const { Text } = Typography
const { useBreakpoint } = Grid

interface VaultScreenProps {
  onLocked: () => void
}

export function VaultScreen({ onLocked }: VaultScreenProps) {
  const screens = useBreakpoint()
  const { t } = useTranslation()
  // 优化断点判断：只要不是 md 以上就认为是移动端布局，确保极小宽度下也有 UI
  const isMobile = !screens.md
  const isTablet = screens.md && !screens.xl
  const isDesktop = screens.xl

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
  const [showMobileSidebar, setShowMobileSidebar] = useState(false)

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
      const entry = entries.find((e) => e.id === id)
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
      message.success('Entry added')
      await loadData()
    } catch (e) {
      console.error('Failed to add entry:', e)
      message.error('Failed to add entry')
      throw e
    }
  }

  const handleEditSubmit = async (data: any) => {
    if (!selectedId) return
    try {
      await invoke('update_entry', { id: selectedId, input: data })
      message.success('Entry updated')
      await loadData()
      const detail = await invoke<EntryDetail>('get_entry', { id: selectedId })
      setSelectedEntry(detail)
    } catch (e) {
      console.error('Failed to update entry:', e)
      message.error('Failed to update entry')
      throw e
    }
  }

  const handleChangePassword = async () => {
    if (!newPassword) {
      message.error(t('master_password.msg_req'))
      return
    }
    if (newPassword !== confirmPassword) {
      message.error(t('master_password.msg_mismatch'))
      return
    }

    setChangingPassword(true)
    try {
      const passwordBytes = new TextEncoder().encode(newPassword)
      await invoke('change_master_password', { newPassword: Array.from(passwordBytes) })
      message.success(t('master_password.msg_success'))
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

  // Filter entries based on activeTab
  let visibleEntries = entries.filter((e) => !e.trash) // default for all
  if (activeTab === 'trash') {
    visibleEntries = entries.filter((e) => e.trash)
  } else if (activeTab === 'favorites') {
    visibleEntries = entries.filter((e) => e.favorite && !e.trash)
  } else if (activeTab !== 'all') {
    // it's a folder id
    visibleEntries = entries.filter((e) => e.folder_id === activeTab && !e.trash)
  }

  const handleAddFolder = () => {
    setShowAddFolder(true)
  }

  const submitAddFolder = async () => {
    if (!newFolderName.trim()) return
    try {
      await invoke('add_folder', { name: newFolderName.trim() })
      await loadData()
      message.success(t('folder.msg_created'))
      setShowAddFolder(false)
      setNewFolderName('')
    } catch (e) {
      message.error(t('folder.msg_failed'))
    }
  }

  const handleRenameFolder = async (id: string, name: string) => {
    try {
      await invoke('update_folder', { id, name })
      await loadData()
    } catch (e) {
      message.error(t('folder.msg_failed'))
    }
  }

  const handleColorFolder = async (id: string, color: string | null) => {
    try {
      await invoke('update_folder', { id, color })
      await loadData()
    } catch (e) {
      message.error(t('folder.msg_failed'))
    }
  }

  const sidebarProps = {
    onAdd: () => {
      setView('add')
      if (isMobile || isTablet) setShowMobileSidebar(false)
    },
    onOpenGenerator: () => {
      setShowGenerator(true)
      if (isMobile || isTablet) setShowMobileSidebar(false)
    },
    onChangePassword: () => {
      setShowChangePassword(true)
      if (isMobile || isTablet) setShowMobileSidebar(false)
    },
    onLock: handleLock,
    activeTab: activeTab,
    setActiveTab: (tab: string) => {
      setActiveTab(tab)
      if (isMobile || isTablet) setShowMobileSidebar(false)
    },
    counts: {
      all: entries.filter((e) => !e.trash).length,
      favorites: entries.filter((e) => e.favorite && !e.trash).length,
      trash: entries.filter((e) => e.trash).length
    },
    folders: folders,
    onAddFolder: () => {
      handleAddFolder()
      if (isMobile || isTablet) setShowMobileSidebar(false)
    },
    onOpenVaultFolder: async () => {
      try {
        await invoke('open_vault_folder')
      } catch (e) {
        message.error('Failed to open folder')
      }
      if (isMobile || isTablet) setShowMobileSidebar(false)
    },
    onRenameFolder: handleRenameFolder,
    onColorFolder: handleColorFolder
  }

  return (
    <div
      className={`vault-screen-wrapper ${isMobile ? 'is-mobile' : ''} ${isTablet ? 'is-tablet' : ''} ${isDesktop ? 'is-desktop' : ''}`}
    >
      {/* Inline Sidebar for Desktop */}
      <div className="vs-sidebar-container">
        <VaultSidebar {...sidebarProps} />
      </div>

      {/* Drawer for Mobile/Tablet */}
      <Drawer
        placement="left"
        closable={false}
        onClose={() => setShowMobileSidebar(false)}
        open={showMobileSidebar && !isDesktop}
        width={260}
        styles={{ body: { padding: 0, background: 'var(--bg-secondary)' } }}
      >
        <VaultSidebar {...sidebarProps} />
      </Drawer>

      <div className="vs-main">
        {activeTab === 'graph' ? (
          <VaultGraph entries={entries} folders={folders} />
        ) : (
          <>
            <VaultList
              entries={visibleEntries}
              search={search}
              setSearch={setSearch}
              selectedId={selectedId}
              onSelect={handleSelect}
              onToggleSidebar={() => setShowMobileSidebar(true)}
              showMenuButton={!isDesktop}
            />

            <VaultDetail
              entry={selectedEntry}
              folderName={folders.find((f) => f.id === selectedEntry?.folder_id)?.name}
              folderColor={folders.find((f) => f.id === selectedEntry?.folder_id)?.color}
              isActive={!!selectedId}
              onEdit={() => setView('edit')}
              onDelete={handleDelete}
              onFavoriteToggle={handleFavoriteToggle}
              onRestore={handleRestore}
              onBack={isMobile ? () => setSelectedId(null) : undefined}
            />
          </>
        )}
      </div>

      {showGenerator && <PasswordGenerator onClose={() => setShowGenerator(false)} />}

      <Modal
        title={
          <span style={{ color: 'var(--text-primary)', fontSize: isMobile ? '1.1rem' : '1.25rem' }}>
            {t('master_password.title')}
          </span>
        }
        open={showChangePassword}
        onOk={handleChangePassword}
        onCancel={() => {
          setShowChangePassword(false)
          setNewPassword('')
          setConfirmPassword('')
        }}
        okText={t('master_password.btn_change')}
        cancelText={t('common.cancel')}
        confirmLoading={changingPassword}
        width={isMobile ? '92%' : 440}
        centered
        zIndex={1050}
        styles={{
          mask: { backdropFilter: 'blur(4px)' },
          body: { padding: isMobile ? '16px 20px' : '20px 24px' },
          header: { borderBottom: 'none', padding: isMobile ? '16px 20px 0' : '20px 24px 0' }
        }}
        okButtonProps={{ style: { background: 'var(--accent-primary)' } }}
      >
        <Space direction="vertical" style={{ width: '100%' }} size="middle">
          <Text style={{ color: 'var(--text-secondary)', display: 'block' }}>
            {t('master_password.desc')}
          </Text>
          <Input.Password
            placeholder={t('master_password.ph_new')}
            size="large"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            visibilityToggle
          />
          <Input.Password
            placeholder={t('master_password.ph_confirm')}
            size="large"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            visibilityToggle
          />
        </Space>
      </Modal>

      <Modal
        title={<span style={{ color: 'var(--text-primary)' }}>{t('folder.add_title')}</span>}
        open={showAddFolder}
        onOk={submitAddFolder}
        onCancel={() => {
          setShowAddFolder(false)
          setNewFolderName('')
        }}
        okText={t('folder.btn_create')}
        width={isMobile ? '92%' : 400}
        centered
        zIndex={1050}
        styles={{
          mask: { backdropFilter: 'blur(4px)' },
          body: { padding: isMobile ? '16px 20px' : '20px 24px' },
          header: { borderBottom: 'none', padding: isMobile ? '16px 20px 0' : '20px 24px 0' }
        }}
        okButtonProps={{ style: { background: 'var(--accent-primary)' } }}
      >
        <Space direction="vertical" style={{ width: '100%' }}>
          <Input
            placeholder={t('folder.ph_name')}
            size="large"
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            autoFocus
          />
        </Space>
      </Modal>

      {(view === 'add' || (view === 'edit' && selectedEntry)) && (
        <EntryForm
          mode={view === 'add' ? 'add' : 'edit'}
          folders={folders.map((f) => ({ label: f.name, value: f.id }))}
          initial={
            view === 'edit' && selectedEntry
              ? {
                  title: selectedEntry.title,
                  username: selectedEntry.username,
                  email: selectedEntry.email,
                  password: selectedEntry.password,
                  url: selectedEntry.url || undefined,
                  notes: selectedEntry.notes || undefined,
                  folder_id: selectedEntry.folder_id || undefined,
                  created_at: selectedEntry.created_at
                }
              : {
                  folder_id:
                    activeTab !== 'all' && activeTab !== 'favorites' && activeTab !== 'trash'
                      ? activeTab
                      : undefined
                }
          }
          onSubmit={view === 'add' ? handleAddSubmit : handleEditSubmit}
          onCancel={() => setView('list')}
        />
      )}
    </div>
  )
}
