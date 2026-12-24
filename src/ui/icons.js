// Les icônes de l'interface, dessinées pour Orbe (traits simples, 24 × 24, couleur du texte).
const svg = body => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

export const ICON = {
  gear: svg('<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/>'),
  home: svg('<path d="M3.5 11.5 12 4l8.5 7.5"/><path d="M6 10v9.5h12V10"/>'),
  play: svg('<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>'),
  solo: svg('<circle cx="12" cy="8" r="3.5"/><path d="M5 20c1.2-4 4-5.5 7-5.5s5.8 1.5 7 5.5"/>'),
  train: svg('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>'),
  browse: svg('<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5.5 5.5"/>'),
  stats: svg('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
  back: svg('<path d="M15 5l-7 7 7 7"/>'),
  dice: svg('<rect x="4" y="4" width="16" height="16" rx="3.5"/><circle cx="9" cy="9" r="1.2" fill="currentColor"/><circle cx="15" cy="15" r="1.2" fill="currentColor"/><circle cx="15" cy="9" r="1.2" fill="currentColor"/><circle cx="9" cy="15" r="1.2" fill="currentColor"/>'),
  mods: svg('<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>'),
  options: svg('<path d="M4 7h16M4 12h16M4 17h16"/>'),
  clock: svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
  note: svg('<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>'),
  close: svg('<path d="M6 6l12 12M18 6 6 18"/>'),
  replay: svg('<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4.5h4.5"/>'),
  bpm: svg('<path d="M7 20h10L14 4h-4z"/><path d="M12 15l5-8"/>'),
  len: svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
  circle: svg('<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="3.5"/>'),
  slider: svg('<path d="M6 16c0-5 4-8 12-8"/><circle cx="6" cy="16" r="3"/><circle cx="18" cy="8" r="3"/>'),
  spin: svg('<path d="M12 4a8 8 0 1 1-8 8"/><path d="M12 8a4 4 0 1 1-4 4"/>'),
  star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6.2 6.7.8-5 4.6 1.4 6.7L12 17.4l-6 3.4 1.4-6.7-5-4.6 6.7-.8z" fill="currentColor"/></svg>',
};

// les modes de jeu, comme les modes d'osu! : un dessin par mode (ready : déjà jouable dans Orbe)
export const MODES = [
  {id: 'orbe', name: 'Orbe', ready: true, icon: svg('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4"/>')},
  {id: 'touches', name: 'Rain', ready: true, icon: svg('<path d="M5 4v16M10 4v16M15 4v16M20 4v16"/><path d="M3.5 16h3M13.5 11h3" stroke-width="3"/>')},
  {id: 'tambour', name: 'Thunder', ready: true, icon: svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17"/><circle cx="12" cy="12" r="3.5" fill="currentColor"/>')},
  {id: 'aiguillage', ready: true, name: 'Rails', icon: svg('<path d="M12 21v-7M12 14c0-4-5-5-5-11M12 14c0-4 5-5 5-11"/>')},
  {id: 'pulsar', ready: true, name: 'Aegis', icon: svg('<circle cx="12" cy="12" r="2.5" fill="currentColor"/><path d="M5.5 8.5a8 8 0 0 1 6.5-4.5"/><path d="M12 3v3M21 12h-3M12 21v-3M3 12h3"/>')},
  {id: 'neotha', ready: true, name: 'Focus', icon: svg('<rect x="3.5" y="3.5" width="17" height="17" rx="2"/><path d="M9.2 3.5v17M14.8 3.5v17M3.5 9.2h17M3.5 14.8h17"/>')},
  {id: 'valse', ready: true, name: 'Orbit', icon: svg('<circle cx="8" cy="12" r="3.5"/><circle cx="16" cy="12" r="3.5" fill="currentColor"/><path d="M8 4.5a7.5 7.5 0 0 1 8 0M16 19.5a7.5 7.5 0 0 1-8 0"/>')},
  {id: 'cavale', ready: true, name: 'Dash', icon: svg('<path d="M3 18h18"/><path d="M6 14l3-4 3 3 3-5 3 6"/>')},
  {id: 'orbites', ready: true, name: 'Gravity', icon: svg('<circle cx="12" cy="12" r="3"/><ellipse cx="12" cy="12" rx="9.5" ry="4" transform="rotate(-25 12 12)"/>')},
  {id: 'forge', ready: true, name: 'Anvil', icon: svg('<path d="M4 15h16l-2 4H6z"/><path d="M8 15V11h8v4M14 3l-4 6"/>')},
  {id: 'prisme', ready: true, name: 'Kaleido', icon: svg('<path d="M12 3l8 9-8 9-8-9z"/><path d="M12 3v18M4 12h16"/>')},
  {id: 'ricochet', ready: true, name: 'Echo', icon: svg('<rect x="3.5" y="3.5" width="17" height="17" rx="2"/><path d="M7 17l4-10 6 6"/>')},
  {id: 'sillage', ready: true, name: 'Glide', icon: svg('<path d="M3 15c3 0 4-3 7-3s4 3 7 3 3-2 4-2"/><path d="M12 5l5 4h-10z"/>')},
  {id: 'liane', ready: true, name: 'Swing', icon: svg('<circle cx="12" cy="4.5" r="2"/><path d="M12 6.5L6.5 15M4 11a9.5 9.5 0 0 0 16 0"/><circle cx="5.5" cy="17" r="2.5" fill="currentColor"/>')},
  {id: 'titan', ready: true, name: 'Titan', icon: svg('<path d="M4 20v-6l3-5h10l3 5v6M9 9V5h6v4M9 20v-5h6v5"/><path d="M11 7h2" stroke-width="2.5"/>')},
];
