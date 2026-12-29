export const STICKER_CATEGORIES = ['All', 'Badges', 'Accents', 'Icons', 'Callouts'];

export const STICKERS = [
  {
    id: 'badge-new',
    name: 'NEW Badge',
    category: 'Badges',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><rect x="16" y="64" width="168" height="72" rx="36" fill="#0ea5e9"/><rect x="22" y="70" width="156" height="60" rx="30" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="3"/><text x="100" y="114" font-family="Inter,Arial,sans-serif" font-weight="800" font-size="42" fill="#fff" text-anchor="middle" letter-spacing="4">NEW</text></svg>`,
  },
  {
    id: 'badge-sale',
    name: 'SALE Stamp',
    category: 'Badges',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><polygon points="100,12 121,34 152,28 158,58 188,68 176,97 190,125 162,141 161,172 130,170 109,192 84,173 53,182 44,152 14,142 26,113 12,85 40,69 41,38 72,40" fill="#ef4444" stroke="#fff" stroke-width="5"/><text x="100" y="114" font-family="Inter,Arial,sans-serif" font-weight="900" font-size="40" fill="#fff" text-anchor="middle" transform="rotate(-10 100 100)">SALE</text></svg>`,
  },
  {
    id: 'badge-pro',
    name: 'PRO Tag',
    category: 'Badges',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><rect x="18" y="62" width="164" height="76" rx="16" fill="#0f172a" stroke="#f59e0b" stroke-width="6"/><text x="100" y="115" font-family="Inter,Arial,sans-serif" font-weight="800" font-size="46" fill="#fbbf24" text-anchor="middle" letter-spacing="5">PRO</text></svg>`,
  },
  {
    id: 'badge-verified',
    name: 'Verified Check',
    category: 'Badges',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><circle cx="100" cy="100" r="78" fill="#10b981" stroke="#fff" stroke-width="8"/><path d="M62 103l25 25 51-54" fill="none" stroke="#fff" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  },
  {
    id: 'badge-hot',
    name: 'HOT Ribbon',
    category: 'Badges',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><path d="M22 72h156l-18 28 18 28H22l18-28z" fill="#f97316" stroke="#fff" stroke-width="5"/><text x="100" y="113" font-family="Inter,Arial,sans-serif" font-weight="900" font-size="38" fill="#fff" text-anchor="middle" letter-spacing="4">HOT</text></svg>`,
  },
  {
    id: 'badge-star-award',
    name: 'Top Pick',
    category: 'Badges',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><circle cx="100" cy="86" r="62" fill="#f59e0b" stroke="#fef3c7" stroke-width="6"/><polygon points="74,136 58,190 100,170 142,190 126,136" fill="#d97706"/><polygon points="100,48 111,72 138,75 118,93 124,119 100,106 76,119 82,93 62,75 89,72" fill="#fff"/></svg>`,
  },
  {
    id: 'accent-sparkles',
    name: 'Sparkles',
    category: 'Accents',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><path d="M98 20c5 48 15 58 63 63-48 5-58 15-63 63-5-48-15-58-63-63 48-5 58-15 63-63z" fill="#fde047" stroke="#f59e0b" stroke-width="3"/><path d="M152 118c2 20 6 24 26 26-20 2-24 6-26 26-2-20-6-24-26-26 20-2 24-6 26-26z" fill="#fff"/><path d="M44 128c2 14 5 17 19 19-14 2-17 5-19 19-2-14-5-17-19-19 14-2 17-5 19-19z" fill="#38bdf8"/></svg>`,
  },
  {
    id: 'accent-burst',
    name: 'Sun Burst',
    category: 'Accents',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><g stroke="#fbbf24" stroke-width="10" stroke-linecap="round"><line x1="100" y1="20" x2="100" y2="52"/><line x1="100" y1="148" x2="100" y2="180"/><line x1="20" y1="100" x2="52" y2="100"/><line x1="148" y1="100" x2="180" y2="100"/><line x1="43" y1="43" x2="66" y2="66"/><line x1="134" y1="134" x2="157" y2="157"/><line x1="157" y1="43" x2="134" y2="66"/><line x1="66" y1="134" x2="43" y2="157"/></g><circle cx="100" cy="100" r="30" fill="#fde047"/></svg>`,
  },
  {
    id: 'accent-arrow',
    name: 'Sketch Arrow',
    category: 'Accents',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><path d="M24 148C56 76 108 58 164 68" fill="none" stroke="#38bdf8" stroke-width="14" stroke-linecap="round"/><path d="M134 38l38 30-34 34" fill="none" stroke="#38bdf8" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  },
  {
    id: 'accent-underline',
    name: 'Brush Stroke',
    category: 'Accents',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><path d="M16 110c46-24 114-26 168-8 6 2 8 10 2 14-56-8-114-6-168 12-8 2-10-14-2-18z" fill="#fb7185"/></svg>`,
  },
  {
    id: 'accent-frame',
    name: 'Corner Frame',
    category: 'Accents',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><path d="M24 68V24h44M132 24h44v44M176 132v44h-44M68 176H24v-44" fill="none" stroke="#ffffff" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  },
  {
    id: 'icon-camera',
    name: 'Camera',
    category: 'Icons',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><rect x="20" y="60" width="160" height="108" rx="20" fill="#1e293b" stroke="#fff" stroke-width="8"/><path d="M68 60l14-24h36l14 24z" fill="#1e293b" stroke="#fff" stroke-width="8" stroke-linejoin="round"/><circle cx="100" cy="114" r="32" fill="#0ea5e9" stroke="#fff" stroke-width="8"/><circle cx="100" cy="114" r="14" fill="#0f172a"/><circle cx="152" cy="84" r="7" fill="#fb7185"/></svg>`,
  },
  {
    id: 'icon-crown',
    name: 'Crown',
    category: 'Icons',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><path d="M24 148L14 66l48 34 38-58 38 58 48-34-10 82z" fill="#fbbf24" stroke="#fff" stroke-width="7" stroke-linejoin="round"/><rect x="24" y="144" width="152" height="22" rx="8" fill="#f59e0b" stroke="#fff" stroke-width="6"/></svg>`,
  },
  {
    id: 'icon-bolt',
    name: 'Lightning',
    category: 'Icons',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><polygon points="118,16 40,114 96,114 82,184 160,86 104,86" fill="#fde047" stroke="#f59e0b" stroke-width="7" stroke-linejoin="round"/></svg>`,
  },
  {
    id: 'icon-heart',
    name: 'Heart',
    category: 'Icons',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><path d="M100 172C40 132 18 96 18 68c0-26 20-44 44-44 16 0 30 9 38 22 8-13 22-22 38-22 24 0 44 18 44 44 0 28-22 64-82 104z" fill="#f43f5e" stroke="#fff" stroke-width="7" stroke-linejoin="round"/><path d="M46 66c0-12 8-20 18-22" fill="none" stroke="rgba(255,255,255,0.65)" stroke-width="8" stroke-linecap="round"/></svg>`,
  },
  {
    id: 'icon-flame',
    name: 'Flame',
    category: 'Icons',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><path d="M104 18c8 34 48 56 48 100 0 34-24 62-56 62s-56-26-56-60c0-26 14-48 28-62-2 16 6 28 16 28 6-26 10-48 20-68z" fill="#f97316" stroke="#fff" stroke-width="6" stroke-linejoin="round"/><path d="M102 102c10 14 22 24 22 44 0 16-12 28-28 28s-26-12-26-28c0-18 18-28 32-44z" fill="#fde047"/></svg>`,
  },
  {
    id: 'icon-leaf',
    name: 'Leaf',
    category: 'Icons',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><path d="M36 164C34 86 86 34 166 34c2 80-48 132-130 130z" fill="#10b981" stroke="#fff" stroke-width="7" stroke-linejoin="round"/><path d="M34 168L130 72" stroke="#ecfdf5" stroke-width="8" stroke-linecap="round"/></svg>`,
  },
  {
    id: 'callout-speech',
    name: 'Speech Bubble',
    category: 'Callouts',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><path d="M26 42h148c10 0 16 7 16 16v74c0 9-6 16-16 16H94l-36 32v-32H26c-10 0-16-7-16-16V58c0-9 6-16 16-16z" fill="#fff" stroke="#0f172a" stroke-width="7" stroke-linejoin="round"/><circle cx="66" cy="95" r="9" fill="#0ea5e9"/><circle cx="100" cy="95" r="9" fill="#0ea5e9"/><circle cx="134" cy="95" r="9" fill="#0ea5e9"/></svg>`,
  },
  {
    id: 'callout-boom',
    name: 'WOW Burst',
    category: 'Callouts',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><polygon points="100,12 122,52 174,34 156,82 194,104 150,126 168,172 118,154 96,192 78,150 28,168 48,120 8,96 52,78 34,30 82,50" fill="#fde047" stroke="#0f172a" stroke-width="6" stroke-linejoin="round"/><text x="100" y="114" font-family="Inter,Arial,sans-serif" font-weight="900" font-size="38" fill="#0f172a" text-anchor="middle" transform="rotate(-6 100 100)">WOW!</text></svg>`,
  },
  {
    id: 'callout-pin',
    name: 'Location Pin',
    category: 'Callouts',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><path d="M100 18c-36 0-64 28-64 62 0 46 64 104 64 104s64-58 64-104c0-34-28-62-64-62z" fill="#ef4444" stroke="#fff" stroke-width="8" stroke-linejoin="round"/><circle cx="100" cy="80" r="24" fill="#fff"/></svg>`,
  },
];

export function renderStickerToCanvas(sticker, size = 512) {
  return new Promise((resolve, reject) => {
    const blob = new Blob([sticker.svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const ctx = c.getContext('2d');
      ctx.drawImage(img, 0, 0, size, size);
      URL.revokeObjectURL(url);
      resolve(c);
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}
