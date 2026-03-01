import { useState, useCallback } from 'react'
import { invoke } from '@tauri-apps/api/core'
import { message } from 'antd'
import { EntryMeta, VaultFolder } from '../types'

export function useVaultData() {
  const [entries, setEntries] = useState<EntryMeta[]>([])
  const [folders, setFolders] = useState<VaultFolder[]>([])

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

  return { entries, folders, loadData }
}
