let dismissCurrent: (() => void) | undefined

export function dismissToast() {
  dismissCurrent?.()
}

export function showToast(kind: 'success' | 'error', message: string) {
  dismissToast()
  const toast = document.getElementById('site-toast')!
  const icon = toast.querySelector<HTMLElement>(':scope > i')!
  const close = toast.querySelector('button')!
  const status = toast.querySelector('p')!
  let dismissTimer: number | undefined
  const dismiss = () => {
    window.clearTimeout(dismissTimer)
    delete toast.dataset.kind
    status.textContent = ''
    icon.hidden = true
    close.hidden = true
    dismissCurrent = undefined
  }
  dismissCurrent = dismiss
  toast.dataset.kind = kind
  icon.className = kind === 'success' ? 'ph ph-check-circle' : 'ph ph-warning-circle'
  icon.hidden = false
  close.hidden = false
  close.onclick = dismiss
  status.textContent = message
  if (kind === 'success') {
    dismissTimer = window.setTimeout(() => {
      if (!toast.contains(document.activeElement)) dismiss()
    }, 5500)
  }
}
