// Texteingaben bei einem notwendigen Neuzeichnen erhalten. Schlüssel werden vom jeweiligen Spiel vergeben.
(function (root) {
  function snapshot(el) {
    return el ? { key: el.dataset.inputKey, value: el.value, focused: el.ownerDocument.activeElement === el,
      start: el.selectionStart, end: el.selectionEnd, direction: el.selectionDirection, disabled: el.disabled } : null;
  }
  function restore(el, old, opts = {}) {
    if (!el) return false;
    const same = !!old && old.key === el.dataset.inputKey;
    if (same && opts.value !== false) el.value = old.value;
    if (same && opts.disabled) el.disabled = old.disabled;
    if (!el.disabled && (same ? old.focused : opts.autofocus)) {
      el.focus({ preventScroll: true });
      if (same && old.start != null && typeof el.setSelectionRange === "function") el.setSelectionRange(old.start, old.end, old.direction || "none");
    }
    return same;
  }
  root.S10Input = { snapshot, restore };
})(typeof window !== "undefined" ? window : globalThis);
