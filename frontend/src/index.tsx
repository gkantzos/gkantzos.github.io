import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';

const route = new URLSearchParams(window.location.search).get('route');
if (
  route &&
  /^\/(account|movies|movie\/\d+|book\/(StarAvenue|CinemaBlvd)\/\d+|achievements|my-bookings|favorites)\/?([?#].*)?$/.test(
    route,
  )
) {
  window.history.replaceState(null, '', route);
}

const root = ReactDOM.createRoot(document.getElementById('root') as HTMLElement);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
