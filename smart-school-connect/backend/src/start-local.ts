import app = require('./app');
import { connectDatabase } from './config/database';
import { env } from './config/env';

connectDatabase()
  .then(() => {
    app.listen(env.PORT, () => console.log(`API ready on http://localhost:${env.PORT}  (health: /api/health)`));
  })
  .catch((err: Error) => {
    console.error('Could not connect to MongoDB. Check MONGODB_URI and your Atlas network access list.\n', err.message);
    process.exit(1);
  });
