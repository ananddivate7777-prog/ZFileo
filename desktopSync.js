
require("dotenv").config();

const sqlite3 = require("sqlite3").verbose();
const path = require("path");

const API_URL = process.env.ZFILEO_SYNC_URL;
const SYNC_SECRET = process.env.ZFILEO_SYNC_SECRET;

const DB_PATH = path.join(__dirname, "data", "ZFileo.db");
const BATCH_SIZE = 500;

if (!API_URL || !SYNC_SECRET) {
    console.error("Missing sync configuration.");
    process.exit(1);
}

const db = new sqlite3.Database(DB_PATH);

function run(sql, params = []) {
    return new Promise((resolve, reject) => {
        db.run(sql, params, function (error) {
            if (error) return reject(error);
            resolve({ changes: this.changes });
        });
    });
}

function get(sql, params = []) {
    return new Promise((resolve, reject) => {
        db.get(sql, params, (error, row) => {
            if (error) return reject(error);
            resolve(row || null);
        });
    });
}

async function initialize() {
    await run("PRAGMA foreign_keys = ON");

    await run(`
        CREATE TABLE IF NOT EXISTS sync_state (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL
        )
    `);

    await run(`
        INSERT OR IGNORE INTO sync_state (key, value)
        VALUES ('history_cursor', '0')
    `);
}

async function getHistoryCursor() {
    const row = await get(
        "SELECT value FROM sync_state WHERE key = 'history_cursor'"
    );

    return Number(row?.value || 0);
}

async function saveHistoryCursor(value) {
    await run(
        "UPDATE sync_state SET value = ? WHERE key = 'history_cursor'",
        [String(value)]
    );
}

async function fetchBatch(mode, cursor) {
    const url = new URL(API_URL);

    url.searchParams.set("mode", mode);
    url.searchParams.set("cursor", String(cursor));

    const response = await fetch(url, {
        method: "GET",
        headers: {
            "x-zfileo-sync-secret": SYNC_SECRET
        },
        signal: AbortSignal.timeout(60000)
    });

    if (!response.ok) {
        throw new Error(`Sync API returned HTTP ${response.status}`);
    }

    const result = await response.json();

    if (!result.success || result.mode !== mode) {
        throw new Error("Invalid production sync response.");
    }

    return result;
}

async function saveUsers(users) {
    await run("BEGIN IMMEDIATE");

    try {
        for (const user of users) {
            await run(`
                INSERT INTO users (
                    id, full_name, email, auth_provider,
                    status, role, created_at,
                    last_login_at, email_verified_at
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(id) DO UPDATE SET
                    full_name = excluded.full_name,
                    email = excluded.email,
                    auth_provider = excluded.auth_provider,
                    status = excluded.status,
                    role = excluded.role,
                    created_at = excluded.created_at,
                    last_login_at = excluded.last_login_at,
                    email_verified_at = excluded.email_verified_at
            `, [
                user.id,
                user.full_name,
                user.email,
                user.auth_provider,
                user.status,
                user.role,
                user.created_at,
                user.last_login_at,
                user.email_verified_at
            ]);
        }

        await run("COMMIT");

    } catch (error) {
        await run("ROLLBACK");
        throw error;
    }
}

async function saveHistory(history, nextCursor) {
    await run("BEGIN IMMEDIATE");

    try {
        for (const item of history) {
            await run(`
                INSERT INTO conversion_history (
                    id, user_id, original_filename,
                    source_format, target_format,
                    tool_name, status, file_size,
                    processing_time_ms, error_message, created_at
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(id) DO UPDATE SET
                    user_id = excluded.user_id,
                    original_filename = excluded.original_filename,
                    source_format = excluded.source_format,
                    target_format = excluded.target_format,
                    tool_name = excluded.tool_name,
                    status = excluded.status,
                    file_size = excluded.file_size,
                    processing_time_ms = excluded.processing_time_ms,
                    error_message = excluded.error_message,
                    created_at = excluded.created_at
            `, [
                item.id,
                item.user_id,
                item.original_filename,
                item.source_format,
                item.target_format,
                item.tool_name,
                item.status,
                item.file_size,
                item.processing_time_ms,
                item.error_message,
                item.created_at
            ]);
        }

        await saveHistoryCursor(nextCursor);

        await run("COMMIT");

    } catch (error) {
        await run("ROLLBACK");
        throw error;
    }
}

async function syncUsers() {
    let cursor = 0;
    let total = 0;

    while (true) {
        const result = await fetchBatch("users", cursor);

        if (!Array.isArray(result.users)) {
            throw new Error("Invalid users response.");
        }

        await saveUsers(result.users);

        total += result.users.length;
        cursor = result.nextCursor;

        if (!result.hasMore) break;

        if (result.users.length === 0) {
            throw new Error("Users sync stopped unexpectedly.");
        }
    }

    return total;
}

async function syncHistory() {
    let cursor = await getHistoryCursor();
    let total = 0;

    while (true) {
        const result = await fetchBatch("history", cursor);

        if (!Array.isArray(result.history)) {
            throw new Error("Invalid history response.");
        }

        await saveHistory(result.history, result.nextCursor);

        total += result.history.length;
        cursor = result.nextCursor;

        if (!result.hasMore) break;

        if (result.history.length === 0) {
            throw new Error("History sync stopped unexpectedly.");
        }
    }

    return total;
}

async function startSync() {
    try {
        await initialize();

        console.log("ZFileo desktop sync started.");

        const users = await syncUsers();
        const history = await syncHistory();

        console.log("Sync completed successfully.");
        console.log("Users refreshed:", users);
        console.log("New history records:", history);

    } catch (error) {
        console.error("ZFILEO SYNC FAILED:", error.message);
        process.exitCode = 1;

    } finally {
        db.close();
    }
}

startSync();
