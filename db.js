const { Pool } = require('pg');

// PostgreSQL connection config
const pool = new Pool({
  user: 'postgres',
  host: '172.30.6.12',
  database: 'voicecalls',
  password: 'P@ssw0rd',
  port: 5000, // Default PostgreSQL port
});



pool.connect()
  .then(() => console.log('Connected to PostgreSQL!'))
  .catch(err => console.error('Connection error', err));

module.exports = pool;
