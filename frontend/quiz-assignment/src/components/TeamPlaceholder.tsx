export default function TeamPlaceholder({ title, service }: { title: string; service: string }) {
  return (
    <div className="card" style={{ maxWidth: 560 }}>
      <span className="pill sun">Another team member</span>
      <h2 style={{ margin: '14px 0 8px' }}>{title}</h2>
      <p className="muted">
        This page is built by the {service} owner. It sits in the menu so the website looks exactly like the design;
        it will be replaced when the team puts all the pages together.
      </p>
    </div>
  );
}
