const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors({
  origin: [
    /^http:\/\/localhost(:\d+)?$/,
    /^https:\/\/([\w-]+\.)*vercel\.app$/,
  ],
}));
app.use(express.json());

app.use('/api/auth', require('./routes/auth'));
app.use('/api/scores', require('./routes/scores'));

if (require.main === module) {
  const PORT = 3001;
  const server = app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
  server.on('error', (err) => {
    console.error(`Failed to start server: ${err.message}`);
    process.exit(1);
  });
}

module.exports = app;
