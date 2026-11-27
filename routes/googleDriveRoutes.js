const express = require("express");

const router = express.Router();

const googleDriveService =
    require("../services/googleDriveService");


/* =====================================================
   GOOGLE PICKER CONFIG
===================================================== */

router.get("/config", (req, res) => {
    try {
        const config =
            googleDriveService.getPickerConfig();

        if (
            !config.clientId ||
            !config.apiKey ||
            !config.appId
        ) {
            return res.status(500).json({
                success: false,

                message:
                    "Google Picker configuration is missing."
            });
        }

        res.json({
            success: true,

            clientId: config.clientId,

            apiKey: config.apiKey,

            appId: config.appId
        });

    } catch (error) {

        console.error(
            "Google Picker Config Error:",
            error
        );

        res.status(500).json({
            success: false,

            message:
                "Unable to load Google Picker configuration."
        });
    }
});


/* =====================================================
   OLD AUTH ROUTE
   Kept so existing Google setup does not break.
===================================================== */

router.get("/auth", (req, res) => {
    try {

        const authUrl =
            googleDriveService.getAuthUrl();

        res.redirect(authUrl);

    } catch (error) {

        console.error(
            "Google Drive Auth Error:",
            error
        );

        res.status(500).json({
            success: false,

            message:
                "Unable to start Google Drive authentication."
        });
    }
});


/* =====================================================
   OLD CALLBACK
   Kept for compatibility.
===================================================== */

router.get("/callback", async (req, res) => {

    try {

        const { code } = req.query;

        if (!code) {
            return res.status(400).send(
                "Google authorization code was not received."
            );
        }

        const tokens =
            await googleDriveService.getTokensFromCode(code);

        if (!req.session) {
            return res.status(500).send(
                "Session is not configured on the server."
            );
        }

        req.session.googleDriveTokens = tokens;

        req.session.save((err) => {

            if (err) {

                console.error(
                    "Google Drive Session Save Error:",
                    err
                );

                return res.status(500).send(
                    "Unable to save Google Drive session."
                );
            }

            res.redirect(
                "/?googleDrive=connected"
            );
        });

    } catch (error) {

        console.error(
            "Google Drive Callback Error:",
            error
        );

        res.status(500).send(
            "Google Drive authentication failed."
        );
    }
});


/* =====================================================
   OLD FILE LIST ROUTE
===================================================== */

router.get("/files", async (req, res) => {

    try {

        if (!req.session?.googleDriveTokens) {

            return res.status(401).json({
                success: false,

                message:
                    "Google Drive is not connected.",

                requiresAuth: true
            });
        }

        const files =
            await googleDriveService.listFiles(
                req.session.googleDriveTokens
            );

        res.json({
            success: true,

            files
        });

    } catch (error) {

        console.error(
            "Google Drive List Files Error:",
            error
        );

        res.status(500).json({
            success: false,

            message:
                "Unable to load Google Drive files."
        });
    }
});


/* =====================================================
   OLD FILE INFO ROUTE
===================================================== */

router.get("/file/:fileId", async (req, res) => {

    try {

        if (!req.session?.googleDriveTokens) {

            return res.status(401).json({
                success: false,

                message:
                    "Google Drive is not connected.",

                requiresAuth: true
            });
        }

        const file =
            await googleDriveService.getFile(
                req.session.googleDriveTokens,

                req.params.fileId
            );

        res.json({
            success: true,

            file
        });

    } catch (error) {

        console.error(
            "Google Drive File Error:",
            error
        );

        res.status(500).json({
            success: false,

            message:
                "Unable to get Google Drive file."
        });
    }
});


/* =====================================================
   NEW GOOGLE PICKER DOWNLOAD
===================================================== */

router.post("/picker-download", async (req, res) => {

    try {

        const {
            fileId,
            accessToken
        } = req.body || {};

        /* ---------------------------------------------
           Validate request
        --------------------------------------------- */

        if (!fileId) {

            return res.status(400).json({
                success: false,

                message:
                    "Google Drive file ID is required."
            });
        }

        if (!accessToken) {

            return res.status(401).json({
                success: false,

                message:
                    "Google Drive access token is required."
            });
        }

        /* ---------------------------------------------
           Download selected file
        --------------------------------------------- */

        const result =
            await googleDriveService.downloadPickerFile(
                accessToken,
                fileId
            );

        /* ---------------------------------------------
           Response headers
        --------------------------------------------- */

        res.setHeader(
            "Content-Type",

            result.mimeType ||
            "application/octet-stream"
        );

        res.setHeader(
            "Content-Disposition",

            `attachment; filename="${encodeURIComponent(
                result.name
            )}"`
        );

        /* ---------------------------------------------
           Stream file
        --------------------------------------------- */

        result.stream.pipe(res);

    } catch (error) {

        console.error(
            "Google Picker Download Error:",
            error
        );

        if (!res.headersSent) {

            res.status(500).json({
                success: false,

                message:
                    "Unable to download the selected Google Drive file."
            });
        }
    }
});


/* =====================================================
   OLD DOWNLOAD ROUTE
===================================================== */

router.get("/download/:fileId", async (req, res) => {

    try {

        if (!req.session?.googleDriveTokens) {

            return res.status(401).json({
                success: false,

                message:
                    "Google Drive is not connected.",

                requiresAuth: true
            });
        }

        const fileInfo =
            await googleDriveService.getFile(
                req.session.googleDriveTokens,

                req.params.fileId
            );

        const stream =
            await googleDriveService.downloadFile(
                req.session.googleDriveTokens,

                req.params.fileId
            );

        res.setHeader(
            "Content-Type",

            fileInfo.mimeType ||
            "application/octet-stream"
        );

        if (fileInfo.name) {

            res.setHeader(
                "Content-Disposition",

                `attachment; filename="${encodeURIComponent(
                    fileInfo.name
                )}"`
            );
        }

        stream.pipe(res);

    } catch (error) {

        console.error(
            "Google Drive Download Error:",
            error
        );

        res.status(500).json({
            success: false,

            message:
                "Unable to download Google Drive file."
        });
    }
});


/* =====================================================
   DISCONNECT
===================================================== */

router.get("/disconnect", (req, res) => {

    if (req.session) {
        delete req.session.googleDriveTokens;
    }

    res.json({
        success: true,

        message:
            "Google Drive disconnected."
    });
});


module.exports = router;