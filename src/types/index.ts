export interface EntryMeta {
    id: string
    title: string
    username: string
    url: string | null
    created_at: number
    updated_at: number
}

export interface EntryDetail extends EntryMeta {
    password: string
    notes: string | null
}
