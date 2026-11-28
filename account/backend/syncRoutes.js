
const express = require("express");
const crypto = require("crypto");
const sqlite3 = require("sqlite3").verbose();
const path = require("path");

const router = express.Router();

const dbPath = path.join(__dirname, "../../data/ZFileo.db");
const db = new sqlite3.Database(dbPath);

const BATCH_SIZE = 500;

function safeCompare(a, b) {
    if (typeof a !== "string" || typeof b !== "string") return false;

    const first = Buffer.from(a);
    const second = Buffer.from(b);

    return first.length === second.length &&
        crypto.timingSafeEqual(first, second);
}

function authenticateSync(req, res, next) {
    const expected = process.env.ZFILEO_SYNC_SECRET;
    const supplied = req.get("x-zfileo-sync-secret");

    if (!expected || !safeCompare(expected, supplied)) {
        return res.status(401).json({
            success: false,
            message: "Unauthorized."
        });
    }

    next();
}

function getRows(sql, params = []) {
    return new Promise((resolve, reject) => {
        db.all(sql, params, (error, rows) => {
            if (error) return reject(error);
            resolve(rows || []);
        });
    });
}

function parseCursor(value) {
    if (value === undefined) return 0;

    const parsed = Number(value);

    if (!Number.isSafeInteger(parsed) || parsed < 0) {
        return null;
    }

    return parsed;
}

router.get("/", authenticateSync, async (req, res) => {
    try {
        const mode = req.query.mode;

        if (!["users", "history"].includes(mode)) {
            return res.status(400).json({
                success: false,
                message: "Invalid sync mode."
            });
        }

        const cursor = parseCursor(req.query.cursor);

        if (cursor === null) {
            return res.status(400).json({
                success: false,
                message: "Invalid cursor."
            });
        }

        if (mode === "users") {
            const users = await getRows(`
                SELECT
                    id,
                    full_name,
                    email,
                    auth_provider,
                    status,
                    role,
                    created_at,
                    last_login_at,
                    email_verified_at
                FROM users
                WHERE id > ?
                ORDER BY id ASC
                LIMIT ?
            `, [cursor, BATCH_SIZE]);

            return res.json({
                success: true,
                mode: "users",
                users,
                nextCursor: users.length
                    ? users[users.length - 1].id
                    : cursor,
                hasMore: users.length === BATCH_SIZE
            });
        }

        const history = await getRows(`
            SELECT
                id,
                user_id,
                original_filename,
                source_format,
                target_format,
                tool_name,
                status,
                file_size,
                processing_time_ms,
                error_message,
                created_at
            FROM conversion_history
            WHERE id > ?
            ORDER BY id ASC
            LIMIT ?
        `, [cursor, BATCH_SIZE]);

        return res.json({
            success: true,
            mode: "history",
            history,
            nextCursor: history.length
                ? history[history.length - 1].id
                : cursor,
            hasMore: history.length === BATCH_SIZE
        });

    } catch (error) {
        console.error("[Sync API]", error);

        return res.status(500).json({
            success: false,
            message: "Sync failed."
        });
    }
});

module.exports = router;
