// =====================================================
// ZFileo - DESKTOP SYNC API
// TURSO / LOCAL SQLITE (SHARED DATABASE)
// =====================================================

const express = require("express");
const crypto = require("crypto");
const { all } = require("./database");

const router = express.Router();

const BATCH_SIZE = 500;

// =====================================================
// SECURE SECRET COMPARISON
// =====================================================

function safeCompare(a, b) {
    if (!a || !b) return false;

    const bufferA = Buffer.from(String(a));
    const bufferB = Buffer.from(String(b));

    if (bufferA.length !== bufferB.length) {
        return false;
    }

    return crypto.timingSafeEqual(bufferA, bufferB);
}

// =====================================================
// AUTHENTICATION
// =====================================================

function authenticateSync(req, res, next) {
    const suppliedSecret = req.headers["x-zfileo-sync-secret"];
    const expectedSecret = process.env.ZFILEO_SYNC_SECRET;

    if (!safeCompare(suppliedSecret, expectedSecret)) {
        return res.status(401).json({
            success: false,
            message: "Unauthorized"
        });
    }

    next();
}

// =====================================================
// CURSOR VALIDATION
// =====================================================

function parseCursor(value) {
    const parsed = Number(value);

    if (!Number.isSafeInteger(parsed) || parsed < 0) {
        return null;
    }

    return parsed;
}

// =====================================================
// SYNC ENDPOINT
// =====================================================

router.get("/", authenticateSync, async (req, res) => {
    try {
        const mode = req.query.mode || "users";
        const cursor = parseCursor(req.query.cursor ?? 0);

        if (cursor === null) {
            return res.status(400).json({
                success: false,
                message: "Invalid cursor"
            });
        }

        if (mode === "users") {
            const users = await all(
                `SELECT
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
                 LIMIT ?`,
                [cursor, BATCH_SIZE]
            );

            const nextCursor = users.length
                ? users[users.length - 1].id
                : cursor;

            return res.json({
                success: true,
                mode: "users",
                users,
                nextCursor,
                hasMore: users.length === BATCH_SIZE
            });
        }

        if (mode === "history") {
            const history = await all(
                `SELECT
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
                 LIMIT ?`,
                [cursor, BATCH_SIZE]
            );

            const nextCursor = history.length
                ? history[history.length - 1].id
                : cursor;

            return res.json({
                success: true,
                mode: "history",
                history,
                nextCursor,
                hasMore: history.length === BATCH_SIZE
            });
        }

        return res.status(400).json({
            success: false,
            message: "Invalid sync mode"
        });

    } catch (error) {
        console.error("[Sync API]", error);

        return res.status(500).json({
            success: false,
            message: "Sync failed"
        });
    }
});

module.exports = router;