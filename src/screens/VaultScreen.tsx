import { useState, useEffect, useCallback } from 'react'
import { invoke } from '@tauri-apps/api/core'
import { message, Grid, Drawer } from 'antd'
import { EntryForm } from '../components/EntryForm'
import { useTranslation } from 'react-i18next'
import { PasswordGenerator } from '../components/PasswordGenerator'
import { VaultSidebar } from '../components/vault/VaultSidebar'
import { VaultList } from '../components/vault/VaultList'
import { VaultDetail } from '../components/vault/VaultDetail'
import { VaultGraph } from '../components/vault/VaultGraph'
import { ChangePasswordModal } from '../components/vault/modals/ChangePasswordModal'
import { AddFolderModal } from '../components/vault/modals/AddFolderModal'
import { useVaultData } from '../hooks/useVaultData'
import { EntryDetail } from '../types'
import './VaultScreen.css'

const { useBreakpoint } = Grid

interface VaultScreenProps {
  onLocked: () => void
}

export function VaultScreen({ onLocked }: VaultScreenProps) {
  const screens = useBreakpoint()
  const { t } = useTranslation()
  const isMobile = !screens.md
  const isTablet = screens.md && !screens.xl
  const isDesktop = screens.xl

  const { entries, folders, loadData } = useVaultData()

  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [selectedEntry, setSelectedEntry] = useState<EntryDetail | null>(null)
  const [view, setView] = useState<'list' | 'add' | 'edit'>('list')
  const [showGenerator, setShowGenerator] = useState(false)
  const [activeTab, setActiveTab] = useState('all')
  const [showMobileSidebar, setShowMobileSidebar] = useState(false)

  // Change Password modal state
  const [showChangePassword, setShowChangePassword] = useState(false)
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [changingPassword, setChangingPassword] = useState(false)

  // Add Folder modal state
  const [showAddFolder, setShowAddFolder] = useState(false)
  const [newFolderName, setNewFolderName] = useState('')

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

  const handleAddFolder = async () => {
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

  const closeMobileSidebar = useCallback(() => {
    if (isMobile || isTablet) setShowMobileSidebar(false)
  }, [isMobile, isTablet])

  // Entries filtered by activeTab
  let visibleEntries = entries.filter((e) => !e.trash)
  if (activeTab === 'trash') visibleEntries = entries.filter((e) => e.trash)
  else if (activeTab === 'favorites') visibleEntries = entries.filter((e) => e.favorite && !e.trash)
  else if (activeTab !== 'all')
    visibleEntries = entries.filter((e) => e.folder_id === activeTab && !e.trash)

  const sidebarProps = {
    onAdd: () => {
      setView('add')
      closeMobileSidebar()
    },
    onOpenGenerator: () => {
      setShowGenerator(true)
      closeMobileSidebar()
    },
    onChangePassword: () => {
      setShowChangePassword(true)
      closeMobileSidebar()
    },
    onLock: handleLock,
    activeTab,
    setActiveTab: (tab: string) => {
      setActiveTab(tab)
      closeMobileSidebar()
    },
    counts: {
      all: entries.filter((e) => !e.trash).length,
      favorites: entries.filter((e) => e.favorite && !e.trash).length,
      trash: entries.filter((e) => e.trash).length
    },
    folders,
    onAddFolder: () => {
      setShowAddFolder(true)
      closeMobileSidebar()
    },
    onOpenVaultFolder: async () => {
      try {
        await invoke('open_vault_folder')
      } catch (e) {
        message.error('Failed to open folder')
      }
      closeMobileSidebar()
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
          <VaultGraph
            entries={entries}
            folders={folders}
            onToggleSidebar={() => setShowMobileSidebar(true)}
            showMenuButton={!isDesktop}
          />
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
              folders={folders}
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

      <ChangePasswordModal
        open={showChangePassword}
        newPassword={newPassword}
        confirmPassword={confirmPassword}
        onNewPasswordChange={setNewPassword}
        onConfirmPasswordChange={setConfirmPassword}
        onOk={handleChangePassword}
        onCancel={() => {
          setShowChangePassword(false)
          setNewPassword('')
          setConfirmPassword('')
        }}
        confirmLoading={changingPassword}
      />

      <AddFolderModal
        open={showAddFolder}
        folderName={newFolderName}
        onFolderNameChange={setNewFolderName}
        onOk={handleAddFolder}
        onCancel={() => {
          setShowAddFolder(false)
          setNewFolderName('')
        }}
      />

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
