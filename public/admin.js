const loginBox = document.getElementById('loginBox');
const uploadBox = document.getElementById('uploadBox');
const movieListBox = document.getElementById('movieListBox');
const loginForm = document.getElementById('loginForm');
const adminEmail = document.getElementById('adminEmail');
const adminPassword = document.getElementById('adminPassword');
const adminError = document.getElementById('adminError');
const logoutButton = document.getElementById('logoutButton');
const movieForm = document.getElementById('movieForm');
const uploadSuccess = document.getElementById('uploadSuccess');
const uploadError = document.getElementById('uploadError');
const movieList = document.getElementById('movieList');

async function checkUser() {
  try {
    const res = await fetch('/api/user');
    const data = await res.json();
    if (data.user && data.user.admin) {
      showAdminPanel();
      loadAdminMovies();
    }
  } catch (error) {
    console.error(error);
  }
}

function showAdminPanel() {
  loginBox.classList.add('hidden');
  uploadBox.classList.remove('hidden');
  movieListBox.classList.remove('hidden');
  adminError.classList.add('hidden');
}

function showLogin() {
  loginBox.classList.remove('hidden');
  uploadBox.classList.add('hidden');
  movieListBox.classList.add('hidden');
}

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  adminError.classList.add('hidden');
  uploadError.classList.add('hidden');
  uploadSuccess.classList.add('hidden');

  const email = adminEmail.value.trim();
  const password = adminPassword.value;

  try {
    const res = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });

    if (!res.ok) {
      const errorData = await res.json();
      adminError.textContent = errorData.error || 'Invalid login.';
      adminError.classList.remove('hidden');
      return;
    }

    showAdminPanel();
    loadAdminMovies();
  } catch (error) {
    adminError.textContent = 'Unable to log in. Please try again.';
    adminError.classList.remove('hidden');
  }
});

logoutButton.addEventListener('click', async () => {
  await fetch('/api/logout', { method: 'POST' });
  showLogin();
});

movieForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  uploadSuccess.classList.add('hidden');
  uploadError.classList.add('hidden');

  const title = document.getElementById('title').value.trim();
  const description = document.getElementById('description').value.trim();
  const year = document.getElementById('year').value;
  const genre = document.getElementById('genre').value.trim();
  const language = document.getElementById('language').value.trim();
  const poster = document.getElementById('poster').files[0];
  const video360 = document.getElementById('video360').files[0];
  const video480 = document.getElementById('video480').files[0];
  const video720 = document.getElementById('video720').files[0];
  const video1080 = document.getElementById('video1080').files[0];

  const formData = new FormData();
  formData.append('title', title);
  formData.append('description', description);
  formData.append('year', year);
  formData.append('genre', genre);
  formData.append('language', language);
  if (poster) formData.append('poster', poster);
  if (video360) formData.append('video360', video360);
  if (video480) formData.append('video480', video480);
  if (video720) formData.append('video720', video720);
  if (video1080) formData.append('video1080', video1080);

  try {
    const res = await fetch('/api/admin/movie', {
      method: 'POST',
      body: formData
    });

    const result = await res.json();
    if (!res.ok) {
      uploadError.textContent = result.error || 'Upload failed.';
      uploadError.classList.remove('hidden');
      return;
    }

    uploadSuccess.textContent = 'Movie uploaded successfully.';
    uploadSuccess.classList.remove('hidden');
    movieForm.reset();
    loadAdminMovies();
  } catch (error) {
    uploadError.textContent = 'Upload failed. Check your connection.';
    uploadError.classList.remove('hidden');
  }
});

async function loadAdminMovies() {
  try {
    const res = await fetch('/api/admin/movies');
    if (!res.ok) {
      throw new Error('Unauthorized or unable to load movies.');
    }
    const movies = await res.json();
    movieList.innerHTML = movies.length
      ? movies
          .map(
            (movie) => `
            <div class="admin-movie-card">
              <div>
                <h3>${movie.title}</h3>
                <p>${movie.genre} · ${movie.year} · ${movie.language}</p>
              </div>
              <div>
                <a class="button button-small button-secondary" href="/api/download/${movie.id}/${Object.keys(movie.versions)[0]}" download>Download</a>
              </div>
            </div>`
          )
          .join('')
      : '<p class="empty-state">No movies uploaded yet.</p>';
  } catch (error) {
    movieList.innerHTML = '<p class="empty-state">Unable to load admin movies.</p>';
  }
}

checkUser();
