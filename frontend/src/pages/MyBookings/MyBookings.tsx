import { beforeShow } from './showtime';
import { API_BASE } from '../../config/api';
import { Button, ConfirmCancel } from '../../components/ui';
import React, { useCallback, useEffect, useState } from 'react';
import { CalendarDays, MapPin, Ticket, XCircle } from 'lucide-react';
import { useAuth } from '../../Context/AuthContext';
import styles from './MyBookings.module.css';

interface Booking {
  _id: string;
  movieTitle: string;
  cinemaId: string;
  hall: string;
  date: string;
  time: string;
  seatIndexes: number[];
  rewardName?: string;
  status: 'confirmed' | 'cancelled';
}

const seatLabel = (index: number) =>
  `${String.fromCharCode(65 + Math.floor(index / 17))}-${(index % 17) + 1}`;

const MyBookings: React.FC = () => {
  const { isLoggedIn, token } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);

  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    let timer: number;
    function refresh() {
      window.clearTimeout(timer);
      const time = Date.now();
      setNow(time);
      timer = window.setTimeout(refresh, 60000 - (time % 60000));
    }
    refresh();
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, []);

  const loadBookings = useCallback(async () => {
    if (!token) return;
    const res = await fetch(API_BASE + '/api/bookings', {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    setNow(Date.now());
    setBookings(data.bookings);
  }, [token]);

  useEffect(() => {
    if (!isLoggedIn) {
      setLoading(false);
      return;
    }
    loadBookings()
      .catch((error) => setMessage(error.message))
      .finally(() => setLoading(false));
  }, [isLoggedIn, loadBookings]);

  const cancelBooking = async (item: Booking) => {
    const id = item._id;
    if (!beforeShow(item, Date.now())) {
      setNow(Date.now());
      return;
    }
    if (!token) return;
    const res = await fetch(`${API_BASE}/api/bookings/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    if (!res.ok) {
      setMessage(data.error);
      return;
    }
    setBookings((current) =>
      current.map((booking) => (booking._id === id ? data.booking : booking)),
    );
  };

  if (!isLoggedIn)
    return (
      <section className={styles.page}>
        <div className={styles.empty}>
          <Ticket size={42} />
          <h1>Οι κρατήσεις μου</h1>
          <p>Συνδεθείτε για να δείτε το ιστορικό σας.</p>
        </div>
      </section>
    );
  if (loading)
    return (
      <section className={styles.page}>
        <div className={styles.empty}>Φόρτωση κρατήσεων...</div>
      </section>
    );

  return (
    <section className={styles.page}>
      <header>
        <p>MY MOVIETIME</p>
        <h1>Οι κρατήσεις μου</h1>
      </header>
      {message && <p className={styles.message}>{message}</p>}
      {bookings.length === 0 ? (
        <div className={styles.empty}>
          <Ticket size={42} />
          <p>Δεν έχετε κάνει ακόμη κρατήσεις.</p>
        </div>
      ) : (
        <div className={styles.list}>
          {bookings.map((booking) => (
            <article
              className={`${styles.card} ${booking.status === 'cancelled' ? styles.cancelled : ''}`}
              key={booking._id}
            >
              <div className={styles.ticketIcon}>
                <Ticket />
              </div>
              <div className={styles.info}>
                <h2>{booking.movieTitle}</h2>
                <p>
                  <MapPin size={15} /> {booking.cinemaId} · {booking.hall}
                </p>
                <p>
                  <CalendarDays size={15} />{' '}
                  {new Date(booking.date).toLocaleDateString('el-GR', { timeZone: 'UTC' })} ·{' '}
                  {booking.time}
                </p>
                <p className={styles.seats}>
                  Θέσεις: {booking.seatIndexes.map(seatLabel).join(', ')}
                </p>
                {booking.rewardName && <small>Reward: {booking.rewardName}</small>}
              </div>
              <div className={styles.actions}>
                {booking.status === 'confirmed' ? (
                  !beforeShow(booking, now) ? (
                    <span className={styles.started}>Η προβολή έχει ξεκινήσει</span>
                  ) : (
                    <ConfirmCancel
                      title={booking.movieTitle}
                      onConfirm={() => cancelBooking(booking)}
                    >
                      <Button>
                        <XCircle size={16} /> Ακύρωση
                      </Button>
                    </ConfirmCancel>
                  )
                ) : (
                  <span>Ακυρώθηκε</span>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
};

export default MyBookings;
