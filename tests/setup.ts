const openDialogs: HTMLDialogElement[] = [];

if (typeof window !== 'undefined' && typeof HTMLDialogElement !== 'undefined') {
  const dialogPrototype = HTMLDialogElement.prototype;

  if (typeof dialogPrototype.showModal !== 'function') {
    Object.defineProperty(dialogPrototype, 'showModal', {
      configurable: true,
      writable: true,
      value(this: HTMLDialogElement) {
        if (this.hasAttribute('open')) {
          throw new DOMException('The dialog is already open.', 'InvalidStateError');
        }
        this.setAttribute('open', '');
        if (!openDialogs.includes(this)) openDialogs.push(this);
      },
    });
  }

  if (typeof dialogPrototype.close !== 'function') {
    Object.defineProperty(dialogPrototype, 'close', {
      configurable: true,
      writable: true,
      value(this: HTMLDialogElement) {
        if (!this.hasAttribute('open')) return;
        this.removeAttribute('open');
        const index = openDialogs.indexOf(this);
        if (index >= 0) openDialogs.splice(index, 1);
        this.dispatchEvent(new Event('close'));
      },
    });
  }

  window.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    const topDialog = openDialogs[openDialogs.length - 1];
    if (topDialog === undefined) return;
    const cancelEvent = new Event('cancel', { bubbles: false, cancelable: true });
    const shouldClose = topDialog.dispatchEvent(cancelEvent);
    if (shouldClose) topDialog.close();
  });
}
