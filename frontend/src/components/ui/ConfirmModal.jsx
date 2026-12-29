import Modal from './Modal'

export default function ConfirmModal({ title, message, confirmLabel = 'Delete', busyLabel = 'Deleting…', busy = false, onConfirm, onCancel }) {
  return (
    <Modal title={title} onClose={onCancel} busy={busy}>
      <p className="text-slate-700 leading-relaxed break-words">{message}</p>
      <div className="grid grid-cols-2 gap-2.5 mt-5">
        <button type="button" className="ui-btn ui-btn-plain" onClick={onCancel} disabled={busy}>Cancel</button>
        <button type="button" className="ui-btn ui-btn-danger" onClick={onConfirm} disabled={busy}>
          {busy ? busyLabel : confirmLabel}
        </button>
      </div>
    </Modal>
  )
}
