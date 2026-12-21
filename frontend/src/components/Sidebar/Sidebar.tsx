import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { House, Clapperboard, Award, Heart, Ticket, Menu } from 'lucide-react';
import { Button } from '../ui';
import styles from './Sidebar.module.css';
import logo from '../../assets/moviesite logo.png';

const links = [
  ['/', 'Home', House],
  ['/movies', 'Movies', Clapperboard],
  ['/achievements', 'Achievements', Award],
  ['/my-bookings', 'My Bookings', Ticket],
  ['/favorites', 'Favorites', Heart],
] as const;

export default function Sidebar() {
  const { pathname } = useLocation();
  const [compact, setCompact] = useState(() => localStorage.getItem('mt-sidebar') === 'icon');
  const action = compact ? 'Ανάπτυξη μενού' : 'Σύμπτυξη μενού';
  return (
    <nav
      aria-label="Πλοήγηση"
      className={styles.sidebar}
      data-state={compact ? 'collapsed' : 'expanded'}
    >
      <Link to="/" className={styles.logo} aria-label="MovieTime – Αρχική">
        <span className={styles.mark}>
          <img src={logo} alt="" />
        </span>
        {!compact && <span className={styles.logoSubtitle}>cinemas</span>}
      </Link>

      <ul className={styles.navList} id="movie-links">
        {links.map(([to, label, Icon]) => {
          const active = pathname === to || (to === '/movies' && pathname.startsWith('/movie/'));
          return (
            <li key={to}>
              <Link
                className={styles.navLink}
                to={to}
                title={label}
                aria-label={label}
                aria-current={active ? 'page' : undefined}
              >
                <Icon className={styles.icon} aria-hidden />
                {!compact && <span className={styles.label}>{label}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
      <Button
        className={styles.trigger}
        variant="ghost"
        aria-label={action}
        title={action}
        aria-expanded={!compact}
        aria-controls="movie-links"
        onClick={() => {
          localStorage.setItem('mt-sidebar', compact ? 'full' : 'icon');
          setCompact(!compact);
        }}
      >
        <Menu size={24} strokeWidth={2} aria-hidden="true" />
      </Button>
    </nav>
  );
}
