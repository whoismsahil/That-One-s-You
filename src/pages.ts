/**
 * The studio and About are full-screen pages. They are dialogs underneath, which keeps
 * keyboard focus inside and closes on Escape, with a history entry so Back works too.
 */
export function asPage(dialog: HTMLDialogElement) {
  const id = dialog.id

  dialog.addEventListener('close', () => {
    // Closed from the page itself: step back over the entry that opening added.
    if (history.state?.page === id) history.back()
  })
  addEventListener('popstate', () => {
    if (dialog.open && history.state?.page !== id) dialog.close()
  })

  return function open() {
    if (dialog.open) return
    dialog.showModal()
    dialog.scrollTop = 0
    history.pushState({ page: id }, '')
  }
}
