import { createDatabase } from '../server/db.js';
import { createApp } from '../server/index.js';

const db = createDatabase();
const app = createApp(db);

export default app;
