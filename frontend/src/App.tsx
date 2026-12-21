import './App.css';
import AccountPage from './pages/Account/AccountPage';
import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ResponsiveProvider } from './Context/ResponsiveContext';
import { AuthProvider } from './Context/AuthContext';
import Sidebar from './components/Sidebar/Sidebar';
import Home from './pages/Home/Home';
import Movies from './pages/Movies/Movies';
import MovieDetails from './pages/MovieDetails/MovieDetails';
import Footer from './components/Footer/Footer';
import StarEffect from './components/StarEffect/StarEffect';
import ScrollToTop from './components/ScrollToTop/ScrollToTop';
import Booking from './pages/Booking/Booking';
import LoginButton from './components/LoginButton/LoginButton';
import Achievements from './pages/Achievements/Achievements';
import MyBookings from './pages/MyBookings/MyBookings';
import Favorites from './pages/Favorites/Favorites';

const App: React.FC = () => (
  <BrowserRouter>
    <AuthProvider>
      <ResponsiveProvider>
        <>
          <StarEffect />
          <ScrollToTop />
          <LoginButton />
          <div className="app-shell">
            <div className="cinema-layout">
              <Sidebar />
              <div className="page-content">
                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route path="/account" element={<AccountPage />} />
                  <Route path="/movies" element={<Movies />} />
                  <Route path="/movie/:id" element={<MovieDetails />} />
                  <Route path="/book/:cinemaName/:movieId" element={<Booking />} />
                  <Route path="/achievements" element={<Achievements />} />
                  <Route path="/my-bookings" element={<MyBookings />} />
                  <Route path="/favorites" element={<Favorites />} />
                </Routes>
              </div>
            </div>
            <Footer />
          </div>
        </>
      </ResponsiveProvider>
    </AuthProvider>
  </BrowserRouter>
);

export default App;
