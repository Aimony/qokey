export interface EntryMeta {
    id: string
    title: string
    username: string
    email: string
    url: string | null
    favorite: boolean
    trash: boolean
    folder_id: string | null
    notes: string | null
    created_at: number
    updated_at: number
}

export interface EntryDetail extends EntryMeta {
    password: string
    notes: string | null
}

export interface VaultFolder {
    id: string
    name: string
    icon: string | null
    color: string | null
}
