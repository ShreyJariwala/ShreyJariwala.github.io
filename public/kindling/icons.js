const paths = {
  search: 'M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 1 1 13 0M16 16l5 5',
  plus: 'M5 12h14M12 5v14',
  close: 'M6 6l12 12M6 18L18 6',
  shuffle:
    'M3 6h2c6 0 7 12 13 12h3m-3-3 3 3-3 3M3 18h2q3 0 5-3.5M14 9q2-3 4-3h3m-3-3 3 3-3 3',
  grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  list: 'M4 5h1m4 0h11M4 12h1m4 0h11M4 19h1m4 0h11',
  sort: 'M7 20V4L3 8m14-4v16l4-4',
  down: 'M6 9l6 6 6-6',
  star: 'M12 2.5l3 6.2 6.9 1-5 4.8 1.2 6.8-6.1-3.2-6.1 3.2 1.2-6.8-5-4.8 6.9-1z',
  Web: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M3 12h18M12 3c-5 4-5 14 0 18 5-4 5-14 0-18',
  Notes: 'M4 3h16v12l-6 6H4zM14 21v-6h6M8 8h8M8 12h4',
  open: 'M9 5H4v15h15v-5M13 4h7v7M20 4 10 14',
  settings:
    'M10 2h4l.7 2.6 2 .9 2.5-1.1 2 3.5-2.1 1.9v4.4l2.1 1.9-2 3.5-2.5-1.1-2 .9L14 22h-4l-.7-2.6-2-.9-2.5 1.1-2-3.5 2.1-1.9V9.8L2.8 7.9l2-3.5 2.5 1.1 2-.9zM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
  tag: 'M3 3h9l10 10-9 9L3 12zM8 8h.2',
}
const logos = {
  YouTube:
    '<rect x="0" y="4" width="24" height="16" rx="5" fill="#f00"/><path d="M10 8v8l7-4z" fill="white"/>',
  Instagram:
    '<rect x="2" y="2" width="20" height="20" rx="6" fill="#e33d72"/><circle cx="12" cy="12" r="4.6" stroke="white" stroke-width="2"/><circle cx="18" cy="6.5" r="1.3" fill="white"/>',
  Reddit:
    '<circle cx="12" cy="12" r="12" fill="#ff4500"/><g fill="white"><ellipse cx="12" cy="14" rx="8" ry="5.5"/><circle cx="4.7" cy="12" r="2.2"/><circle cx="19.3" cy="12" r="2.2"/><circle cx="18" cy="6" r="1.6"/></g><path stroke="white" d="M12 9l1-4 5 1"/><g fill="#ff4500"><circle cx="9" cy="13.5" r="1.3"/><circle cx="15" cy="13.5" r="1.3"/></g><path stroke="#ff4500" d="M9 16q3 2 6 0"/>',
}
export const icon = (name) =>
  `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">${logos[name] || `<path d="${paths[name]}" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round"/>`}</svg>`
