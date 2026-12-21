const PALETTES = [
  { bg: '#dcefea', a: '#0b6e6a', b: '#f3b443' },
  { bg: '#fbe9c6', a: '#f3b443', b: '#131c26' },
  { bg: '#e4e0f4', a: '#5b4bb7', b: '#fbe9c6' },
  { bg: '#fadbd3', a: '#c4420e', b: '#131c26' },
];

export default function Banner({ seed }: { seed: string }) {
  const h = [...seed].reduce((n, c) => n + c.charCodeAt(0), 0);
  const p = PALETTES[h % PALETTES.length];
  const flip = h % 2 === 0;
  return (
    <div className="banner" style={{ background: p.bg }}>
      <div className="shape" style={{ width: 120, height: 120, borderRadius: '50%', background: p.a, top: -30, [flip ? 'right' : 'left']: -20 }} />
      <div className="shape" style={{ width: 56, height: 56, borderRadius: 14, background: p.b, bottom: 18, [flip ? 'left' : 'right']: 22 }} />
    </div>
  );
}
