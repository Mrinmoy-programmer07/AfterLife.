import { Link } from 'react-router-dom';

const ROLES = [
  {
    to: '/owner',
    title: 'I own a vault',
    line: 'Deposit XLM, choose guardians and heirs, and prove you are alive.',
    action: 'Open my vault',
  },
  {
    to: '/guardian',
    title: 'I guard someone\u2019s vault',
    line: 'Watch an owner\u2019s clock and confirm when they have gone quiet.',
    action: 'Watch a vault',
  },
  {
    to: '/beneficiary',
    title: 'I was left something',
    line: 'See what is yours, how much has vested, and claim it.',
    action: 'Check my share',
  },
];

export default function RolePicker() {
  return (
    <section className="picker">
      <h1>Which side of the vault are you on?</h1>
      <ul className="picker__list">
        {ROLES.map((r) => (
          <li key={r.to}>
            <Link to={r.to} className="picker__item">
              <span className="picker__title">{r.title}</span>
              <span className="picker__line">{r.line}</span>
              <span className="picker__action">{r.action}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
