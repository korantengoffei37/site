const express = require('express');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const session = require('express-session');

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_EMAIL = 'korantengoffei37@gmail.com';
const ADMIN_PASSWORD = 'Admin@123';
const DATA_FILE = path.join(__dirname, 'db.json');
const UPLOAD_DIR = path.join(__dirname, 'uploads');
const POSTER_DIR = path.join(UPLOAD_DIR, 'posters');
const VIDEO_DIR = path.join(UPLOAD_DIR, 'videos');

function ensureStorage() {
  [UPLOAD_DIR, POSTER_DIR, VIDEO_DIR].forEach((dir) => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  });

  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify({ movies: [] }, null, 2));
  }
}

function loadDb() {
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
}

function saveDb(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

ensureStorage();

const storage = multer.diskStorage({
  destination(req, file, cb) {
    const target = file.fieldname === 'poster' ? POSTER_DIR : VIDEO_DIR;
    cb(null, target);
  },
  filename(req, file, cb) {
    const ext = path.extname(file.originalname);
    const name = `${file.fieldname}-${Date.now()}${ext}`;
    cb(null, name);
  }
});

const upload = multer({
  storage,
  fileFilter(req, file, cb) {
    if (file.fieldname === 'poster') {
      const valid = /\.(jpg|jpeg|png|gif)$/i.test(file.originalname);
      return cb(valid ? null : new Error('Poster must be an image.'), valid);
    }

    const validVideo = /\.(mp4|webm|mov|mkv)$/i.test(file.originalname);
    return cb(validVideo ? null : new Error('Video must be mp4/webm/mov/mkv.'), validVideo);
  }
});

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(
  session({
    secret: 'movie-app-secret-2026',
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 24 * 60 * 60 * 1000 }
  })
);

app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

function adminOnly(req, res, next) {
  if (req.session.user && req.session.user.admin) {
    return next();
  }
  return res.status(401).json({ error: 'Unauthorized' });
}

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

app.post('/api/login', (req, res) => {
  const { email, password } = req.body;
  if (email === ADMIN_EMAIL && password === ADMIN_PASSWORD) {
    req.session.user = { email, admin: true };
    return res.json({ email, admin: true });
  }
  return res.status(401).json({ error: 'Invalid login credentials' });
});

app.post('/api/logout', (req, res) => {
  req.session.destroy(() => {
    res.json({ ok: true });
  });
});

app.get('/api/user', (req, res) => {
  if (req.session.user) {
    return res.json({ user: req.session.user });
  }
  return res.json({ user: null });
});

app.get('/api/movies', (req, res) => {
  const db = loadDb();
  res.json(db.movies || []);
});

app.get('/api/admin/movies', adminOnly, (req, res) => {
  const db = loadDb();
  res.json(db.movies || []);
});

app.post(
  '/api/admin/movie',
  adminOnly,
  upload.fields([
    { name: 'poster', maxCount: 1 },
    { name: 'video360', maxCount: 1 },
    { name: 'video480', maxCount: 1 },
    { name: 'video720', maxCount: 1 },
    { name: 'video1080', maxCount: 1 }
  ]),
  (req, res) => {
    const { title, description, year, genre, language } = req.body;
    if (!title || !description || !year) {
      return res.status(400).json({ error: 'Title, description, and year are required.' });
    }

    const db = loadDb();
    const movieId = db.movies.length ? db.movies[db.movies.length - 1].id + 1 : 1;
    const poster = req.files.poster?.[0] ? `/uploads/posters/${path.basename(req.files.poster[0].path)}` : '';

    const versions = {};
    ['360', '480', '720', '1080'].forEach((quality) => {
      const file = req.files[`video${quality}`]?.[0];
      if (file) {
        versions[`${quality}p`] = `/uploads/videos/${path.basename(file.path)}`;
      }
    });

    if (!Object.keys(versions).length) {
      return res.status(400).json({ error: 'Please upload at least one video quality.' });
    }

    const movie = {
      id: movieId,
      title,
      description,
      year,
      genre: genre || 'Movie',
      language: language || 'English',
      poster,
      versions,
      createdAt: new Date().toISOString()
    };

    db.movies.push(movie);
    saveDb(db);
    return res.json({ movie });
  }
);

app.get('/api/stream/:id/:quality', (req, res) => {
  const { id, quality } = req.params;
  const db = loadDb();
  const movie = db.movies.find((item) => item.id === Number(id));
  if (!movie) {
    return res.status(404).json({ error: 'Movie not found.' });
  }

  const filePath = movie.versions[quality];
  if (!filePath) {
    return res.status(404).json({ error: 'Quality not available.' });
  }

  const fullPath = path.join(__dirname, filePath);
  if (!fs.existsSync(fullPath)) {
    return res.status(404).json({ error: 'Video file missing on server.' });
  }

  const stat = fs.statSync(fullPath);
  const fileSize = stat.size;
  const range = req.headers.range;

  if (range) {
    const parts = range.replace(/bytes=/, '').split('-');
    const start = parseInt(parts[0], 10);
    const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
    const chunkSize = end - start + 1;

    if (start >= fileSize) {
      res.status(416).set({ 'Content-Range': `bytes */${fileSize}` }).end();
      return;
    }

    const fileStream = fs.createReadStream(fullPath, { start, end });
    res.writeHead(206, {
      'Content-Range': `bytes ${start}-${end}/${fileSize}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': chunkSize,
      'Content-Type': 'video/mp4'
    });
    fileStream.pipe(res);
  } else {
    res.writeHead(200, {
      'Content-Length': fileSize,
      'Content-Type': 'video/mp4'
    });
    fs.createReadStream(fullPath).pipe(res);
  }
});

app.get('/api/download/:id/:quality', (req, res) => {
  const { id, quality } = req.params;
  const db = loadDb();
  const movie = db.movies.find((item) => item.id === Number(id));
  if (!movie) {
    return res.status(404).json({ error: 'Movie not found.' });
  }

  const filePath = movie.versions[quality];
  if (!filePath) {
    return res.status(404).json({ error: 'Quality not available.' });
  }

  const fullPath = path.join(__dirname, filePath);
  if (!fs.existsSync(fullPath)) {
    return res.status(404).json({ error: 'Video file missing on server.' });
  }

  res.download(fullPath, `${movie.title}-${quality}.mp4`);
});

app.listen(PORT, () => {
  console.log(`Movie app backend running on http://localhost:${PORT}`);
});
