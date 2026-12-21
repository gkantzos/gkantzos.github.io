import { capacity, cinemaLayouts } from '../../cinemas';
import { API_BASE } from '../../backend';
import { Button } from '../../components/ui';
import React, { useCallback, useEffect, useState } from 'react';
import styles from './Home.module.css';
import { fetchPopularMovies, fetchUpcomingMovies } from '../../api';
import Cards from '../../components/Cards/Cards';
import { useNavigate } from 'react-router-dom';
import { useScreen } from '../../Context/ResponsiveContext';
import { useAuth } from '../../Context/AuthContext';
import AuthModal from '../../components/Auth/AuthModal';

const Home: React.FC = () => {
  const [popularMovies, setPopularMovies] = useState<any[]>([]);
  const [upcomingMovies, setUpcomingMovies] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'now' | 'upcoming'>('now');
  const [numMoviesToShow, setNumMoviesToShow] = useState(6);
  const navigate = useNavigate();
  const { isMobile, isTablet, isDesktop, isUltrawide } = useScreen();
  const { isLoggedIn, token } = useAuth();
  const [favoriteMovieIds, setFavoriteMovieIds] = useState<number[]>([]);
  const [showAuth, setShowAuth] = useState(false);

  useEffect(() => {
    fetchPopularMovies().then(data => setPopularMovies(data.results || []));
    fetchUpcomingMovies().then(data => setUpcomingMovies(data.results || []));
  }, []);

  useEffect(() => {
    if (!token) { setFavoriteMovieIds([]); return; }
    fetch(API_BASE + '/api/auth/favorites', { headers: { Authorization: `Bearer ${token}` } })
      .then(res => res.json())
      .then(data => setFavoriteMovieIds(data.favoriteMovieIds || []))
      .catch(() => setFavoriteMovieIds([]));
  }, [token]);

  // Αρχικός αριθμός ταινιών που θα εμφανίζονται, ανάλογα με το μέγεθος οθόνης
  const getInitialMoviesCount = useCallback(() => {
    if (isMobile) return 4;       // Mobile: αρχικά 2 ταινίες κάθετα
    if (isTablet) return 4;       // Tablet: 6 οριζόντια
    if (isDesktop) return 6;      // Desktop: 8 οριζόντια
    if (isUltrawide) return 6;   // Ultrawide: 12 οριζόντια
    return 6;
  }, [isMobile, isTablet, isDesktop, isUltrawide]);

  // Ενημερώνουμε το πλήθος εμφάνισης όταν αλλάζει το tab ή το μέγεθος οθόνης
  useEffect(() => {
    setNumMoviesToShow(getInitialMoviesCount());
  }, [activeTab, getInitialMoviesCount]);

  // Ταινίες που εμφανίζονται ανάλογα με tab και αριθμό
  const displayedMovies =
    activeTab === 'now'
      ? popularMovies.slice(0, numMoviesToShow)
      : upcomingMovies.slice(0, numMoviesToShow);

  // Λειτουργία "LOAD MORE"
  const handleShowMore = () => {
    const increment = isUltrawide ? 6 : 4;
    setNumMoviesToShow(prev => prev + increment);
  };

  const toggleFavorite = async (id: number) => {
    if (!isLoggedIn || !token) { setShowAuth(true); return; }
    const isFavorite = favoriteMovieIds.includes(id);
    const res = await fetch(`${API_BASE}/api/auth/favorites/${id}`, {
      method: isFavorite ? 'DELETE' : 'POST',
      headers: { Authorization: `Bearer ${token}` }
    });
    const data = await res.json();
    if (res.ok) setFavoriteMovieIds(data.favoriteMovieIds || []);
  };

  return (
    <section className={styles.homeSection}>
      <div className={styles.mainContent}>
        <h1>Welcome to MovieTime Cinemas</h1>
        <p>
          Experience the ultimate cinematic journey with premium Dolby Atmos sound and 8K screenings. MovieTime Cinemas offer you the comfort, quality, and entertainment you truly deserve.
        </p>
        <Button
          className={styles.bookingButton}
          onClick={() => navigate('/movies')}
        >
          Book a Ticket
        </Button>
      </div>

      <div className={styles.capacityWrapper}>
        <div className={styles.capacityPanel}>
          <div className={styles.capacityCard}>
            <h2>Star Avenue</h2>
            <p className={styles.seats}>{capacity('StarAvenue')} Seats</p>
            <p className={styles.halls}>{cinemaLayouts.StarAvenue.halls} Halls</p>
          </div>
        </div>
        <div className={styles.capacityPanel}>
          <div className={styles.capacityCard}>
            <h2>Cinema Boulevard</h2>
            <p className={styles.seats}>{capacity('CinemaBlvd')} Seats</p>
            <p className={styles.halls}>{cinemaLayouts.CinemaBlvd.halls} Halls</p>
          </div>
        </div>
      </div>

      <div className={styles.tabs}>
        <Button aria-pressed={activeTab === 'now'}
          className={`${styles.tabButton} ${activeTab === 'now' ? styles.active : ''}`}
          onClick={() => setActiveTab('now')}
        >
          POPULAR
        </Button>
        <Button aria-pressed={activeTab === 'upcoming'}
          className={`${styles.tabButton} ${activeTab === 'upcoming' ? styles.active : ''}`}
          onClick={() => setActiveTab('upcoming')}
        >
          UPCOMING
        </Button>
      </div>

      {/* Κάρτες ταινιών */}
      <div className={styles.cardsPageGrid}>
        <Cards
          movies={displayedMovies}
          onCardClick={(id) => navigate(`/movie/${id}`)}
          favoriteMovieIds={favoriteMovieIds}
          onToggleFavorite={toggleFavorite}
        />
      </div>

      {/* Κουμπί LOAD MORE αν υπάρχουν ακόμα ταινίες */}
      {((activeTab === 'now' && numMoviesToShow < popularMovies.length) ||
        (activeTab === 'upcoming' && numMoviesToShow < upcomingMovies.length)) && (
        <div className={styles.showMoreContainer}>
          <Button onClick={handleShowMore} className={styles.showMoreButton}>
            LOAD MORE...
          </Button>
        </div>
      )}
      {showAuth && <AuthModal onClose={() => setShowAuth(false)} />}
    </section>
  );
};

export default Home;
