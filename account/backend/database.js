const path = require("path");
const sqlite3 = require("sqlite3").verbose();
const { createClient } = require("@libsql/client");

const url = process.env.TURSO_DATABASE_URL;
const token = process.env.TURSO_AUTH_TOKEN;

if (Boolean(url) !== Boolean(token)) {
    throw new Error("Both TURSO_DATABASE_URL and TURSO_AUTH_TOKEN are required.");
}

const useTurso = Boolean(url && token);

if (process.env.NODE_ENV === "production" && !useTurso) {
    throw new Error("Turso credentials are missing in production.");
}

let client;
let localDb;

if (useTurso) {
    client = createClient({
        url,
        authToken: token
    });
    console.log("ZFileo database: Turso");
} else {
    const dbPath = path.join(__dirname, "../../data/ZFileo.db");
    localDb = new sqlite3.Database(dbPath);
    console.log("ZFileo database: Local SQLite");
}

function run(sql, params = []) {
    if (useTurso) {
        return client.execute({ sql, args: params }).then(result => ({
            lastID: Number(result.lastInsertRowid || 0),
            changes: Number(result.rowsAffected || 0)
        }));
    }

    return new Promise((resolve, reject) => {
        localDb.run(sql, params, function (error) {
            if (error) return reject(error);
            resolve({
                lastID: this.lastID,
                changes: this.changes
            });
        });
    });
}

function get(sql, params = []) {
    if (useTurso) {
        return client.execute({ sql, args: params }).then(result => {
            const row = result.rows[0];
            return row ? { ...row } : null;
        });
    }

    return new Promise((resolve, reject) => {
        localDb.get(sql, params, (error, row) => {
            if (error) return reject(error);
            resolve(row || null);
        });
    });
}

function all(sql, params = []) {
    if (useTurso) {
        return client.execute({ sql, args: params }).then(result =>
            result.rows.map(row => ({ ...row }))
        );
    }

    return new Promise((resolve, reject) => {
        localDb.all(sql, params, (error, rows) => {
            if (error) return reject(error);
            resolve(rows || []);
        });
    });
}

async function initializeDatabase() {
    if (useTurso) {
        await client.execute("PRAGMA foreign_keys = ON");
    } else {
        await run("PRAGMA foreign_keys = ON");
    }

    await run(`
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            full_name TEXT NOT NULL,
            email TEXT NOT NULL UNIQUE,
            password_hash TEXT,
            google_sub TEXT UNIQUE,
            auth_provider TEXT NOT NULL DEFAULT 'local',
            email_verified_at TEXT,
            role TEXT NOT NULL DEFAULT 'user',
            status TEXT NOT NULL DEFAULT 'active',
            session_version INTEGER NOT NULL DEFAULT 1,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            last_login_at TEXT
        )
    `);

    await run(`
        CREATE TABLE IF NOT EXISTS conversion_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            original_filename TEXT NOT NULL,
            source_format TEXT,
            target_format TEXT,
            tool_name TEXT NOT NULL,
            status TEXT NOT NULL CHECK (status IN ('success', 'failed')),
            file_size INTEGER,
            processing_time_ms INTEGER,
            error_message TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )
    `);

    await run(`
        CREATE TABLE IF NOT EXISTS sessions (
            sid TEXT PRIMARY KEY,
            sess TEXT NOT NULL,
            expires INTEGER NOT NULL
        )
    `);

    await run(`
        CREATE INDEX IF NOT EXISTS idx_conversion_user_created
        ON conversion_history(user_id, created_at)
    `);

    await run(`
        CREATE INDEX IF NOT EXISTS idx_sessions_expires
        ON sessions(expires)
    `);

    console.log("ZFileo database schema initialized.");
}

module.exports = {
    run,
    get,
    all,
    initializeDatabase,
    useTurso
};
