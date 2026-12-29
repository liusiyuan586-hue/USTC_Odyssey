export function brand(title: string, subtitle: string) {
  const el = document.createElement('div')
  el.className = 'brand'
  el.innerHTML = `<svg viewBox="0 0 40 40" fill="none" stroke="currentColor"><circle cx="20" cy="20" r="16"/><path d="M20 0V8M20 32V40M0 20H8M32 20H40M10 30L16 16L30 10L24 24Z"/><path fill="currentColor" d="M30 10L16 16L24 24Z"/></svg><div><strong>${title}</strong><small>${subtitle}</small></div>`
  document.body.append(el)
  return el
}
