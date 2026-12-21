const API_KEY = process.env.REACT_APP_TMDB_API_KEY;
const BASE_URL = 'https://api.themoviedb.org/3';

export async function fetchPopularMovies() {
  const response = await fetch(`${BASE_URL}/movie/popular?api_key=${API_KEY}&language=en-US`);
  if (!response.ok) throw new Error('Failed to fetch popular movies');
  return response.json();
}

export async function fetchMovieDetails(id: number) {
  const response = await fetch(`${BASE_URL}/movie/${id}?api_key=${API_KEY}&language=en-US`);
  if (!response.ok) throw new Error('Failed to fetch movie details');
  return response.json();
}

export async function fetchUpcomingMovies() {
  const response = await fetch(`${BASE_URL}/movie/upcoming?api_key=${API_KEY}&language=en-US`);
  if (!response.ok) throw new Error('Failed to fetch upcoming movies');
  return response.json();
}

export async function fetchMovieVideos(movieId: number) {
  const response = await fetch(
    `${BASE_URL}/movie/${movieId}/videos?api_key=${API_KEY}&language=en-US`,
  );
  if (!response.ok) throw new Error('Failed to fetch movie videos');
  return response.json();
}

export const fetchMovieCredits = async (movieId: number) => {
  const response = await fetch(
    `${BASE_URL}/movie/${movieId}/credits?api_key=${API_KEY}&language=en-US`,
  );
  if (!response.ok) {
    throw new Error('Failed to fetch credits');
  }
  return response.json();
};
