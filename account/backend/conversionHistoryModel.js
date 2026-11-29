// =====================================================
// ZFileo - CONVERSION HISTORY MODEL
// TURSO / LOCAL SQLITE (SHARED DATABASE)
// =====================================================

const { run, get, all } = require("./database");

// =====================================================
// CREATE CONVERSION RECORD
// =====================================================

async function createConversionRecord({
    userId,
    originalFilename,
    sourceFormat = null,
    targetFormat = null,
    toolName,
    status,
    fileSize = null,
    processingTimeMs = null,
    errorMessage = null
}) {
    if (!userId || !originalFilename || !toolName || !status) {
        throw new Error("Missing required conversion history fields.");
    }

    if (!["success", "failed"].includes(status)) {
        throw new Error("Invalid conversion status.");
    }

    const result = await run(
        `INSERT INTO conversion_history (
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
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`,
        [
            userId,
            originalFilename,
            sourceFormat,
            targetFormat,
            toolName,
            status,
            fileSize,
            processingTimeMs,
            errorMessage
        ]
    );

    return getConversionById(result.lastID);
}

// =====================================================
// GET CONVERSION BY ID
// =====================================================

async function getConversionById(id) {
    return get(
        `SELECT * FROM conversion_history
         WHERE id = ?
         LIMIT 1`,
        [id]
    );
}

// =====================================================
// TOTAL CONVERSIONS
// =====================================================

async function getTotalConversions(userId) {
    const row = await get(
        `SELECT COUNT(*) AS total
         FROM conversion_history
         WHERE user_id = ?`,
        [userId]
    );

    return row?.total || 0;
}

// =====================================================
// SUCCESSFUL CONVERSIONS
// =====================================================

async function getSuccessfulConversions(userId) {
    const row = await get(
        `SELECT COUNT(*) AS total
         FROM conversion_history
         WHERE user_id = ?
         AND status = 'success'`,
        [userId]
    );

    return row?.total || 0;
}

// =====================================================
// FAILED CONVERSIONS
// =====================================================

async function getFailedConversions(userId) {
    const row = await get(
        `SELECT COUNT(*) AS total
         FROM conversion_history
         WHERE user_id = ?
         AND status = 'failed'`,
        [userId]
    );

    return row?.total || 0;
}

// =====================================================
// FILES PROCESSED
// =====================================================

async function getFilesProcessed(userId) {
    const row = await get(
        `SELECT COALESCE(SUM(file_size), 0) AS total
         FROM conversion_history
         WHERE user_id = ?
         AND status = 'success'`,
        [userId]
    );

    return row?.total || 0;
}

// =====================================================
// RECENT CONVERSIONS
// =====================================================

async function getRecentConversions(userId, limit = 10) {
    const safeLimit = Math.max(
        1,
        Math.min(50, parseInt(limit, 10) || 10)
    );

    return all(
        `SELECT *
         FROM conversion_history
         WHERE user_id = ?
         ORDER BY created_at DESC, id DESC
         LIMIT ?`,
        [userId, safeLimit]
    );
}

// =====================================================
// DASHBOARD STATISTICS
// =====================================================

async function getDashboardStats(userId) {
    const row = await get(
        `SELECT
            COUNT(*) AS totalConversions,
            SUM(CASE WHEN status = 'success' THEN 1 ELSE 0 END) AS successfulConversions,
            SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) AS failedConversions,
            COALESCE(SUM(
                CASE WHEN status = 'success' THEN file_size ELSE 0 END
            ), 0) AS filesProcessed
         FROM conversion_history
         WHERE user_id = ?`,
        [userId]
    );

    return {
        totalConversions: row?.totalConversions || 0,
        successfulConversions: row?.successfulConversions || 0,
        failedConversions: row?.failedConversions || 0,
        filesProcessed: row?.filesProcessed || 0
    };
}

// =====================================================
// DELETE USER CONVERSION HISTORY
// =====================================================

async function deleteUserConversionHistory(userId) {
    const result = await run(
        `DELETE FROM conversion_history
         WHERE user_id = ?`,
        [userId]
    );

    return result.changes;
}

// =====================================================
// EXPORTS
// =====================================================

module.exports = {
    createConversionRecord,
    getConversionById,
    getTotalConversions,
    getSuccessfulConversions,
    getFailedConversions,
    getFilesProcessed,
    getRecentConversions,
    getDashboardStats,
    deleteUserConversionHistory
};