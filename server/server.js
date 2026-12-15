import 'dotenv/config'; // must stay first, so every other file sees the settings
import connectDB from './config/db.js';
import createApp from './app.js';

const missing = ['MONGO_URI', 'JWT_SECRET'].filter((name) => !process.env[name]);
if (missing.length) {
  console.error(`Missing settings in server/.env: ${missing.join(', ')}`);
  process.exit(1);
}

connectDB();

const app = createApp();

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
