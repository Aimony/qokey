import { Modal, Space, Input, Typography, Grid } from 'antd'
import { useTranslation } from 'react-i18next'

const { Text } = Typography
const { useBreakpoint } = Grid

interface ChangePasswordModalProps {
  open: boolean
  newPassword: string
  confirmPassword: string
  onNewPasswordChange: (val: string) => void
  onConfirmPasswordChange: (val: string) => void
  onOk: () => void
  onCancel: () => void
  confirmLoading: boolean
}

export function ChangePasswordModal({
  open,
  newPassword,
  confirmPassword,
  onNewPasswordChange,
  onConfirmPasswordChange,
  onOk,
  onCancel,
  confirmLoading
}: ChangePasswordModalProps) {
  const { t } = useTranslation()
  const screens = useBreakpoint()
  const isMobile = !screens.md

  return (
    <Modal
      title={
        <span style={{ color: 'var(--text-primary)', fontSize: isMobile ? '1.1rem' : '1.25rem' }}>
          {t('master_password.title')}
        </span>
      }
      open={open}
      onOk={onOk}
      onCancel={onCancel}
      okText={t('master_password.btn_change')}
      cancelText={t('common.cancel')}
      confirmLoading={confirmLoading}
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
          onChange={(e) => onNewPasswordChange(e.target.value)}
          visibilityToggle
          autoFocus
        />
        <Input.Password
          placeholder={t('master_password.ph_confirm')}
          size="large"
          value={confirmPassword}
          onChange={(e) => onConfirmPasswordChange(e.target.value)}
          visibilityToggle
        />
      </Space>
    </Modal>
  )
}
