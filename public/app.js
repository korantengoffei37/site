const movieGrid = document.getElementById('movieGrid');
const searchInput = document.getElementById('searchInput');
const openBrowse = document.getElementById('openBrowse');
const refreshMovies = document.getElementById('refreshMovies');
const overlay = document.getElementById('videoOverlay');
const closeOverlay = document.getElementById('closeOverlay');
const qualitySelect = document.getElementById('qualitySelect');
const playButton = document.getElementById('playButton');
const downloadLink = document.getElementById('downloadLink');
const moviePlayer = document.getElementById('moviePlayer');
const detailTitle = document.getElementById('detailTitle');
const detailDescription = document.getElementById('detailDescription');
const detailGenre = document.getElementById('detailGenre');
const detailYear = document.getElementById('detailYear');
const detailLanguage = document.getElementById('detailLanguage');

let movies = [];
let selectedMovie = null;
let selectedQuality = '360p';

async function loadMovies() {
  try {
    const response = await fetch('/api/movies');
    movies = await response.json();
    renderMovies(movies);
  } catch (error) {
    movieGrid.innerHTML = '<p class="empty-state">Unable to load movies right now.</p>';
  }
}

function renderMovies(list) {
  const searchTerm = searchInput.value.trim().toLowerCase();
  const filtered = list.filter((movie) => {
    if (!searchTerm) return true;
    return [movie.title, movie.description, movie.genre, movie.year, movie.language]
      .join(' ')
      .toLowerCase()
      .includes(searchTerm);
  });

  if (!filtered.length) {
    movieGrid.innerHTML = '<p class="empty-state">No movies found.</p>';
    return;
  }

  movieGrid.innerHTML = filtered
    .map((movie) => {
      const hasPoster = movie.poster || '';
      const imageUrl = hasPoster ? movie.poster : 'https://via.placeholder.com/420x240?text=No+Poster';
      return `
        <div class="movie-card">
          <div class="movie-thumb" style="background-image: url('${imageUrl}')"></div>
          <div class="movie-info">
            <div>
              <h3>${movie.title}</h3>
              <p>${movie.genre} · ${movie.year}</p>
            </div>
            <button class="button button-small" data-id="${movie.id}">Watch</button>
          </div>
        </div>
      `;
    })
    .join('');

  document.querySelectorAll('.movie-card button').forEach((button) => {
    button.addEventListener('click', () => {
      const id = Number(button.dataset.id);
      const movie = movies.find((item) => item.id === id);
      if (movie) {
        openMovieDetail(movie);
      }
    });
  });
}

function openMovieDetail(movie) {
  selectedMovie = movie;
  selectedQuality = Object.keys(movie.versions)[0] || '360p';

  detailTitle.textContent = movie.title;
  detailDescription.textContent = movie.description;
  detailGenre.textContent = movie.genre;
  detailYear.textContent = movie.year;
  detailLanguage.textContent = movie.language;

  qualitySelect.innerHTML = Object.keys(movie.versions)
    .map((quality) => `<option value="${quality}">${quality}</option>`)
    .join('');

  qualitySelect.value = selectedQuality;
  updatePlayerSource();
  overlay.classList.remove('hidden');
}

function updatePlayerSource() {
  if (!selectedMovie) return;
  selectedQuality = qualitySelect.value;
  const source = `/api/stream/${selectedMovie.id}/${selectedQuality}`;
  moviePlayer.src = source;
  downloadLink.href = `/api/download/${selectedMovie.id}/${selectedQuality}`;
  downloadLink.textContent = `Download ${selectedQuality}`;
}

openBrowse.addEventListener('click', () => {
  document.getElementById('browse').scrollIntoView({ behavior: 'smooth' });
});
refreshMovies.addEventListener('click', loadMovies);
searchInput.addEventListener('input', () => renderMovies(movies));
closeOverlay.addEventListener('click', () => {
  moviePlayer.pause();
  moviePlayer.src = '';
  overlay.classList.add('hidden');
});
qualitySelect.addEventListener('change', updatePlayerSource);
playButton.addEventListener('click', () => {
  if (moviePlayer.src) {
    moviePlayer.play();
  }
});

loadMovies();
