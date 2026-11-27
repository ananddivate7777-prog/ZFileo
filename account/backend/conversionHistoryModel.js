const sqlite3 = require("sqlite3").verbose();
const path = require("path");


// =====================================================
// DATABASE
// =====================================================

const dbPath = path.join(
    __dirname,
    "../../data/ZFileo.db"
);

const db = new sqlite3.Database(
    dbPath,
    (error) => {

        if (error) {

            console.error(
                "CONVERSION HISTORY DATABASE ERROR:",
                error
            );

            return;
        }

        console.log(
            "ConversionHistoryModel connected to ZFileo.db"
        );
    }
);


// =====================================================
// DATABASE HELPERS
// =====================================================

function run(sql, params = []) {

    return new Promise(
        (resolve, reject) => {

            db.run(
                sql,
                params,
                function (error) {

                    if (error) {

                        reject(error);
                        return;
                    }

                    resolve({
                        lastID: this.lastID,
                        changes: this.changes
                    });
                }
            );
        }
    );
}


function get(sql, params = []) {

    return new Promise(
        (resolve, reject) => {

            db.get(
                sql,
                params,
                (error, row) => {

                    if (error) {

                        reject(error);
                        return;
                    }

                    resolve(
                        row || null
                    );
                }
            );
        }
    );
}


function all(sql, params = []) {

    return new Promise(
        (resolve, reject) => {

            db.all(
                sql,
                params,
                (error, rows) => {

                    if (error) {

                        reject(error);
                        return;
                    }

                    resolve(
                        rows || []
                    );
                }
            );
        }
    );
}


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

    if (!userId) {

        throw new Error(
            "User ID is required."
        );
    }


    if (!originalFilename) {

        throw new Error(
            "Original filename is required."
        );
    }


    if (!toolName) {

        throw new Error(
            "Tool name is required."
        );
    }


    if (
        status !== "success" &&
        status !== "failed"
    ) {

        throw new Error(
            "Status must be success or failed."
        );
    }


    const result = await run(
        `
        INSERT INTO conversion_history
        (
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
        )
        VALUES
        (
            ?,
            ?,
            ?,
            ?,
            ?,
            ?,
            ?,
            ?,
            ?,
            CURRENT_TIMESTAMP
        )
        `,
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


    return getConversionById(
        result.lastID
    );
}


// =====================================================
// GET CONVERSION BY ID
// =====================================================

async function getConversionById(
    conversionId
) {

    return get(
        `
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
        WHERE id = ?
        LIMIT 1
        `,
        [
            conversionId
        ]
    );
}


// =====================================================
// GET USER CONVERSION COUNT
// =====================================================

async function getTotalConversions(
    userId
) {

    const row = await get(
        `
        SELECT
            COUNT(*) AS total
        FROM conversion_history
        WHERE user_id = ?
        `,
        [
            userId
        ]
    );


    return row
        ? row.total
        : 0;
}


// =====================================================
// GET SUCCESSFUL CONVERSION COUNT
// =====================================================

async function getSuccessfulConversions(
    userId
) {

    const row = await get(
        `
        SELECT
            COUNT(*) AS total
        FROM conversion_history
        WHERE user_id = ?
        AND status = 'success'
        `,
        [
            userId
        ]
    );


    return row
        ? row.total
        : 0;
}


// =====================================================
// GET FAILED CONVERSION COUNT
// =====================================================

async function getFailedConversions(
    userId
) {

    const row = await get(
        `
        SELECT
            COUNT(*) AS total
        FROM conversion_history
        WHERE user_id = ?
        AND status = 'failed'
        `,
        [
            userId
        ]
    );


    return row
        ? row.total
        : 0;
}


// =====================================================
// GET FILES PROCESSED
// =====================================================
//
// For now every conversion record represents one
// processed file.
//
// Later, if a tool processes multiple files at once,
// this can be expanded without changing the dashboard.
//

async function getFilesProcessed(
    userId
) {

    const row = await get(
        `
        SELECT
            COUNT(*) AS total
        FROM conversion_history
        WHERE user_id = ?
        `,
        [
            userId
        ]
    );


    return row
        ? row.total
        : 0;
}


// =====================================================
// GET RECENT CONVERSIONS
// =====================================================

async function getRecentConversions(
    userId,
    limit = 10
) {

    const safeLimit =
        Math.min(
            Math.max(
                parseInt(limit, 10) || 10,
                1
            ),
            50
        );


    return all(
        `
        SELECT
            id,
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
        WHERE user_id = ?
        ORDER BY created_at DESC, id DESC
        LIMIT ?
        `,
        [
            userId,
            safeLimit
        ]
    );
}


// =====================================================
// GET DASHBOARD STATISTICS
// =====================================================

async function getDashboardStats(
    userId
) {

    const row = await get(
        `
        SELECT

            COUNT(*) AS total_conversions,

            SUM(
                CASE
                    WHEN status = 'success'
                    THEN 1
                    ELSE 0
                END
            ) AS successful_conversions,

            SUM(
                CASE
                    WHEN status = 'failed'
                    THEN 1
                    ELSE 0
                END
            ) AS failed_conversions

        FROM conversion_history

        WHERE user_id = ?
        `,
        [
            userId
        ]
    );


    return {

        totalConversions:
            row?.total_conversions || 0,

        successfulConversions:
            row?.successful_conversions || 0,

        failedConversions:
            row?.failed_conversions || 0,

        filesProcessed:
            row?.total_conversions || 0
    };
}


// =====================================================
// DELETE USER CONVERSION HISTORY
// =====================================================

async function deleteUserConversionHistory(
    userId
) {

    if (!userId) {

        throw new Error(
            "User ID is required."
        );
    }


    const result = await run(
        `
        DELETE FROM conversion_history
        WHERE user_id = ?
        `,
        [
            userId
        ]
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