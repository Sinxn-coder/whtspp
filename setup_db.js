const { Client } = require('pg');

const connectionString = "postgresql://postgres.fnlirmkwfynguzitbfjq:muhammedjifrick9946052347@aws-1-ap-northeast-1.pooler.supabase.com:6543/postgres";

async function setupDatabase() {
    const client = new Client({
        connectionString,
    });

    try {
        await client.connect();
        console.log("Connected to Supabase PostgreSQL.");

        const createTableText = `
            CREATE TABLE IF NOT EXISTS users (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                phone VARCHAR(20) UNIQUE NOT NULL,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
                last_login TIMESTAMP WITH TIME ZONE DEFAULT NOW()
            );
        `;

        await client.query(createTableText);
        console.log("Table 'users' created successfully.");
        
    } catch (err) {
        console.error("Error setting up database:", err);
    } finally {
        await client.end();
    }
}

setupDatabase();
