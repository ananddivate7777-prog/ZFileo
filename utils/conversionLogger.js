const {
    createConversionRecord
} = require("../account/backend/conversionHistoryModel");


// =====================================================
// GET USER ID
// =====================================================

function getUserId(req) {

    if (
        req &&
        req.session &&
        req.session.userId
    ) {
        return req.session.userId;
    }

    return null;
}


// =====================================================
// NORMALIZE FORMAT
// =====================================================

function normalizeFormat(format) {

    if (!format) {
        return null;
    }

    return String(format)
        .trim()
        .toLowerCase()
        .replace(/^\./, "");
}


// =====================================================
// CLEAN ERROR MESSAGE
// =====================================================

function cleanErrorMessage(errorMessage) {

    if (!errorMessage) {
        return null;
    }

    return String(errorMessage).slice(0, 1000);
}


// =====================================================
// LOG SUCCESS
// =====================================================

async function logConversionSuccess({

    req,

    originalFilename,

    sourceFormat = null,

    targetFormat = null,

    toolName,

    fileSize = null,

    processingTimeMs = null

}) {

    try {

        const userId =
            getUserId(req);


        // ---------------------------------------------
        // USER NOT LOGGED IN
        // ---------------------------------------------

        if (!userId) {

            return false;

        }


        // ---------------------------------------------
        // SAVE RECORD
        // ---------------------------------------------

        await createConversionRecord({

            userId,

            originalFilename:
                originalFilename ||
                "Unknown file",

            sourceFormat:
                normalizeFormat(
                    sourceFormat
                ),

            targetFormat:
                normalizeFormat(
                    targetFormat
                ),

            toolName:
                toolName ||
                "Unknown Tool",

            status: "success",

            fileSize:
                fileSize || null,

            processingTimeMs:
                processingTimeMs || null,

            errorMessage: null

        });


        return true;

    } catch (error) {

        // IMPORTANT:
        // Logging failure must NEVER break
        // the actual conversion.

        console.error(
            "CONVERSION SUCCESS LOGGER ERROR:",
            error
        );

        return false;

    }

}


// =====================================================
// LOG FAILURE
// =====================================================

async function logConversionFailure({

    req,

    originalFilename,

    sourceFormat = null,

    targetFormat = null,

    toolName,

    fileSize = null,

    processingTimeMs = null,

    errorMessage = null

}) {

    try {

        const userId =
            getUserId(req);


        // ---------------------------------------------
        // USER NOT LOGGED IN
        // ---------------------------------------------

        if (!userId) {

            return false;

        }


        // ---------------------------------------------
        // SAVE RECORD
        // ---------------------------------------------

        await createConversionRecord({

            userId,

            originalFilename:
                originalFilename ||
                "Unknown file",

            sourceFormat:
                normalizeFormat(
                    sourceFormat
                ),

            targetFormat:
                normalizeFormat(
                    targetFormat
                ),

            toolName:
                toolName ||
                "Unknown Tool",

            status: "failed",

            fileSize:
                fileSize || null,

            processingTimeMs:
                processingTimeMs || null,

            errorMessage:
                cleanErrorMessage(
                    errorMessage
                )

        });


        return true;

    } catch (error) {

        // IMPORTANT:
        // Logging failure must NEVER replace
        // the original conversion error.

        console.error(
            "CONVERSION FAILURE LOGGER ERROR:",
            error
        );

        return false;

    }

}


// =====================================================
// EXPORTS
// =====================================================

module.exports = {

    logConversionSuccess,

    logConversionFailure

};