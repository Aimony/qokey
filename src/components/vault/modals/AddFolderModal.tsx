import { Modal, Space, Input, Grid } from 'antd'
import { useTranslation } from 'react-i18next'

const { useBreakpoint } = Grid

interface AddFolderModalProps {
  open: boolean
  folderName: string
  onFolderNameChange: (val: string) => void
  onOk: () => void
  onCancel: () => void
}

export function AddFolderModal({
  open,
  folderName,
  onFolderNameChange,
  onOk,
  onCancel
}: AddFolderModalProps) {
  const { t } = useTranslation()
  const screens = useBreakpoint()
  const isMobile = !screens.md

  return (
    <Modal
      title={<span style={{ color: 'var(--text-primary)' }}>{t('folder.add_title')}</span>}
      open={open}
      onOk={onOk}
      onCancel={onCancel}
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
          value={folderName}
          onChange={(e) => onFolderNameChange(e.target.value)}
          autoFocus
        />
      </Space>
    </Modal>
  )
}
