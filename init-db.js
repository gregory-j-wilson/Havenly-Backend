const { pool } = require('./config/database');
const fs = require('fs');
const path = require('path');

async function initDatabase() {
  try {
    console.log('🔄 Initializing database...');
    
    // Read schema file
    const schemaPath = path.join(__dirname, 'schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');
    
    // Execute schema
    await pool.query(schema);
    
    console.log('✅ Database tables created successfully!');
    console.log('📊 Tables: users, groups, group_members, posts, comments, messages, conversations');
    
    // Check table counts
    const tables = ['users', 'groups', 'posts', 'messages'];
    for (const table of tables) {
      const result = await pool.query(`SELECT COUNT(*) FROM ${table}`);
      console.log(`   - ${table}: ${result.rows[0].count} rows`);
    }
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Database initialization failed:', error);
    process.exit(1);
  }
}

initDatabase();