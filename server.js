
require("dotenv").config();

const express = require("express");
const session = require("express-session");
const SQLiteStore = require("connect-sqlite3")(session);
const helmet = require("helmet");
const rateLimitPackage = require("express-rate-limit");
const path = require("path");
const cors = require("cors");

// =====================================================
// RATE LIMIT COMPATIBILITY
// =====================================================

const rateLimit =
    rateLimitPackage.rateLimit ||
    rateLimitPackage;


// =====================================================
// PROJECT MODULES - STARTUP DIAGNOSTICS
// =====================================================

console.log("CHECK 1: authRoutes");
const authRoutes = require("./account/backend/authRoutes");

console.log("CHECK 2: dashboardRoutes");
const dashboardRoutes = require("./account/backend/dashboardRoutes");

console.log("CHECK 3: syncRoutes");
const syncRoutes = require("./account/backend/syncRoutes");

// Current Google-only userModel directly uses
// the existing ZFileo SQLite database.

console.log("CHECK 4: userModel");
require("./account/backend/userModel");

console.log("CHECK 5: converterRoutes");
const converterRoutes = require("./routes/converterRoutes");

console.log("CHECK 6: googleDriveRoutes");
const googleDriveRoutes = require("./routes/googleDriveRoutes");

console.log("CHECK 7: dropboxRoutes");
const dropboxRoutes = require("./routes/dropboxRoutes");

console.log("CHECK 8: fileManager");
const {
    getFilePath
} = require("./utils/fileManager");

console.log("CHECK 9: ALL PROJECT MODULES LOADED");


// =====================================================
// APP
// =====================================================

const app = express();

app.use(cors({
    origin: "https://zfileo.com",
    credentials: true
}));

const PORT =
    process.env.PORT || 3000;

const isProduction =
    process.env.NODE_ENV === "production";


console.log("CHECK 10: tempCleanup");
const { startCleanupScheduler, markDownloaded } = require("./utils/tempCleanup");

console.log("CHECK 11: security module");
const initializeSecurity = require("./security/security");

console.log("CHECK 12: initializeSecurity");
initializeSecurity(app);

console.log("CHECK 13: SECURITY INITIALIZED");


// ==========================================
// BLOCK FILE SOURCE TEST - ALL URL VARIATIONS
// ==========================================

app.use((req, res, next) => {

    let requestPath = req.originalUrl.split("?")[0];

    try {
        // Decode encoded URL multiple times
        for (let i = 0; i < 5; i++) {
            const decoded = decodeURIComponent(requestPath);

            if (decoded === requestPath) break;

            requestPath = decoded;
        }
    } catch (error) {
        return res.status(404).send("404 - Page Not Found");
    }

    // Normalize URL
    requestPath = requestPath
        .replace(/\\/g, "/")
        .replace(/\/+/g, "/")
        .toLowerCase();

    // Block file access
    if (
        /(?:^|\/)filesourcetest\/file-source\.html(?:\/|$)/i.test(requestPath)
    ) {
        return res.status(404).send("404 - Page Not Found");
    }

    next();

});


// ==========================================
// Direct Source File Access Restrictions
// ==========================================

app.use((req, res, next) => {

    const filePath = req.path.toLowerCase();

    // Files that should never be publicly served
    const privateExtensions = [
        ".py",
        ".env",
        ".map"
    ];

    // Block direct access to private source files
    if (privateExtensions.some(ext => filePath.endsWith(ext))) {
        return res.status(404).send("Not Found");
    }

    // Block direct browser navigation to frontend assets
    const frontendExtensions = [
        ".js",
        ".css"
    ];

    const isFrontendAsset = frontendExtensions.some(
        ext => filePath.endsWith(ext)
    );

    const isDirectNavigation =
        req.get("Sec-Fetch-Dest") === "document";

    if (isFrontendAsset && isDirectNavigation) {
        return res.status(404).send("Not Found");
    }

    next();
});



// =====================================================
// BASIC CONFIG
// =====================================================

if (!process.env.SESSION_SECRET) {

    console.error(
        "SESSION_SECRET is missing from .env"
    );

    process.exit(1);
}

if (isProduction) {

    app.set(
        "trust proxy",
        1
    );
}


// =====================================================
// DATABASE INITIALIZATION
// =====================================================
//
// Current Google-only userModel opens the existing
// ZFileo database itself.
//
// We keep databaseReady so the existing auth and
// health-check flow remains unchanged.
// =====================================================

const databaseReady =
    Promise.resolve();


// =====================================================
// SECURITY HEADERS
// =====================================================

app.use(
    helmet({
        contentSecurityPolicy: false
    })
);


// =====================================================
// BODY PARSING
// =====================================================

app.use(
    express.json({
        limit: "2mb"
    })
);

app.use(
    express.urlencoded({
        extended: true,
        limit: "2mb"
    })
);


// =====================================================
// SESSION
// =====================================================

const sessionStore =
    new SQLiteStore({

        db: "sessions.sqlite",

        dir: path.join(
            __dirname,
            "data"
        ),

        concurrentDB: true
    });


app.use(
    session({

        name: "ZFileo.sid",

        store: sessionStore,

        secret:
            process.env.SESSION_SECRET,

        resave: false,

        saveUninitialized: false,

        rolling: true,

        cookie: {

            httpOnly: true,

            secure: isProduction,

            sameSite: "lax",

            path: "/",

            maxAge:
                1000 *
                60 *
                60 *
                24 *
                30
        }
    })
);

const toolPages = {

    "/Image-Resizer": "imageResizer.html",
    "/Image-Converter": "imageConverter.html",
    "/Image-to-PDF": "ImageToPdf.html",
    "/DOCX-to-PDF": "wordToPdf.html",
    "/Video-Converter": "videoConverter.html",
    "/PDF-to-Word": "pdfToWord.html",
    "/PDF-to-PPT": "pdfToPpt.html",
    "/Merge-PDF": "merge.html",
    "/Split-PDF": "pdfToImages.html",
    "/Compress-Files": "compress.html",
    "/PPTX-to-PDF": "pptToPdf.html",
    "/Audio-Converter": "audioConverter.html",
    "/QR-Code-Generator": "QR.html",
    "/Video-to-Audio": "videoToAudio.html",
    "/File-Converter": "index.html",
    "/Terms-Conditions-ZFileo": "term.html",
    "/Security-ZFileo": "security.html",
    "/QR-View-ZFileo": "qr-view.html",
    "/Privacy-Policy-ZFileo": "privacy.html",
    "/About-ZFileo": "about.html",
    "/account/Dashboard-ZFileo": "account/dashboard.html",
    "/account/Login-ZFileo": "account/login.html",
    "/account/Signup-ZFileo": "account/signup.html",
    "/Video-Audio-Downloader": "linkDownloader.html"

};

// =====================================================
// LEGACY HTML URL REDIRECT
// =====================================================

const legacyToolUrls = Object.fromEntries(
    Object.entries(toolPages).map(([cleanUrl, fileName]) => [
        `/${fileName.toLowerCase()}`,
        cleanUrl
    ])
);

app.use((req, res, next) => {

    const cleanUrl = legacyToolUrls[req.path.toLowerCase()];

    if (!cleanUrl) {
        return next();
    }

    const queryString = req.url.slice(req.path.length);

    return res.redirect(
        isProduction ? 301 : 302,
        cleanUrl + queryString
    );

});


// =====================================================
// STATIC FRONTEND
// =====================================================

app.use(
    express.static(
        __dirname
    )
);


// =====================================================
// AUTH RATE LIMIT
// =====================================================

const authLimiter =
    rateLimit({

        windowMs:
            15 * 60 * 1000,

        limit: 100,

        standardHeaders: "draft-8",

        legacyHeaders: false,

        message: {

            success: false,

            message:
                "Too many authentication requests. Please try again later."
        }
    });


// =====================================================
// PREVIEW
// =====================================================

app.get(
    "/preview/:folderName/:fileName",
    (req, res) => {

        try {

            const {
                folderName,
                fileName
            } = req.params;


            const {
                filePath
            } = getFilePath(
                folderName,
                fileName
            );


            res.sendFile(
                filePath,
                {
                    headers: {
                        "Content-Disposition":
                            "inline"
                    }
                },
                (error) => {

                    if (
                        error &&
                        !res.headersSent
                    ) {

                        return res.status(
                            404
                        ).json({

                            success: false,

                            message:
                                "Preview file not found."
                        });
                    }
                }
            );


        } catch (error) {

            console.error(
                "PREVIEW ERROR:",
                error
            );

            if (
                !res.headersSent
            ) {

                return res.status(
                    500
                ).json({

                    success: false,

                    message:
                        "Unable to preview file."
                });
            }
        }
    }
);


// =====================================================
// DOWNLOAD
// =====================================================

app.get(
    "/download/:folderName/:fileName",
    (req, res) => {

        try {

            const {
                folderName,
                fileName
            } = req.params;


            const {
                filePath
            } = getFilePath(
                folderName,
                fileName
            );


            res.download(
                filePath,
                fileName,
                (error) => {

                    if (
                        error &&
                        !res.headersSent
                    ) {

                        return res.status(
                            404
                        ).json({

                            success: false,

                            message:
                                "File not found."
                        });
                    }

                    if (!error) {
                        markDownloaded(folderName);
                    }
                    
                }
            );


        } catch (error) {

            console.error(
                "DOWNLOAD ERROR:",
                error
            );

            if (
                !res.headersSent
            ) {

                return res.status(
                    500
                ).json({

                    success: false,

                    message:
                        "Unable to download file."
                });
            }
        }
    }
);


// =====================================================
// CONVERTER ROUTES
// =====================================================

app.use(
    "/api",
    converterRoutes
);


// =====================================================
// GOOGLE DRIVE ROUTES
// =====================================================

app.use(
    "/api/google-drive",
    googleDriveRoutes
);


// =====================================================
// DROPBOX ROUTES
// =====================================================

app.use(
    "/api/dropbox",
    dropboxRoutes
);


// =====================================================
// AUTH ROUTES
// =====================================================
//
// Database readiness is awaited before auth requests.
// =====================================================

app.use(
    "/api/auth",

    authLimiter,

    async (
        req,
        res,
        next
    ) => {

        try {

            await databaseReady;

            next();

        } catch (error) {

            console.error(
                "DATABASE ERROR:",
                error
            );

            return res.status(
                500
            ).json({

                success: false,

                message:
                    "Authentication service is temporarily unavailable."
            });
        }
    },

    authRoutes
);


// =====================================================
// DASHBOARD ROUTES
// =====================================================

app.use(
    "/api/dashboard",
    dashboardRoutes
);

// =====================================================
// DATABASE SYNC ROUTES
// =====================================================

app.use(
    "/api/sync",
    syncRoutes
);

// =====================================================
// HEALTH CHECK
// =====================================================

app.get(
    "/health",
    async (req, res) => {

        try {

            await databaseReady;

            return res.json({

                success: true,

                database: "connected",

                message:
                    "ZFileo server is running."
            });

        } catch (error) {

            console.error(
                "HEALTH CHECK DATABASE ERROR:",
                error
            );

            return res.status(
                503
            ).json({

                success: false,

                database: "unavailable",

                message:
                    "ZFileo database is unavailable."
            });
        }
    }
);


// =====================================================
// HOME
// =====================================================

app.get(
    "/",
    (req, res) => {

        res.sendFile(
            path.join(
                __dirname,
                "index.html"
            )
        );
    }
);

app.get(
    Object.keys(toolPages),
    (req, res) => {

        const requestedPage = toolPages[req.path];

        if (!requestedPage) {
            return res.status(404).send("Not Found");
        }

        res.sendFile(
            path.join(__dirname, requestedPage),
            (error) => {

                if (error && !res.headersSent) {
                    return res.status(404).send("Page Not Found");
                }

            }
        );

    }
);


// =====================================================
// QR VIEW
// =====================================================

app.get(
    "/qr/view/:id",
    (req, res) => {

        res.sendFile(
            path.join(
                __dirname,
                "qr-view.html"
            )
        );
    }
);


// =====================================================
// 404 API HANDLER
// =====================================================

app.use(
    "/api",
    (req, res) => {

        if (
            !res.headersSent
        ) {

            return res.status(
                404
            ).json({

                success: false,

                message:
                    "API endpoint not found."
            });
        }
    }
);


// =====================================================
// GLOBAL ERROR HANDLER
// =====================================================

app.use(
    (
        err,
        req,
        res,
        next
    ) => {

        console.error(
            "SERVER ERROR:",
            err
        );

        if (
            res.headersSent
        ) {

            return next(err);
        }

        return res.status(
            err.status || 500
        ).json({

            success: false,

            message:
                "Internal server error."
        });
    }
);


// =====================================================
// START SERVER
// =====================================================

async function startServer() {

    try {

        // ---------------------------------------------
        // DATABASE
        // ---------------------------------------------

        await databaseReady;

        console.log(
            "DATABASE READY."
        );

        startCleanupScheduler();


        // ---------------------------------------------
        // START HTTP SERVER
        // ---------------------------------------------

        const server =
            app.listen(
                PORT,
                "0.0.0.0",
                () => {

                    console.log(
                        `ZFileo server running on port ${PORT}`
                    );
                }
            );


        // ---------------------------------------------
        // SERVER ERROR
        // ---------------------------------------------

        server.on(
            "error",
            (error) => {

                if (
                    error.code ===
                    "EADDRINUSE"
                ) {

                    console.error(
                        `PORT ${PORT} is already in use.`
                    );

                } else {

                    console.error(
                        "SERVER ERROR:",
                        error
                    );
                }
            }
        );


        // ---------------------------------------------
        // GRACEFUL SHUTDOWN
        // ---------------------------------------------

        const shutdown =
            (signal) => {

                console.log(
                    `${signal} received. Shutting down ZFileo...`
                );


                server.close(
                    () => {

                        console.log(
                            "ZFileo server stopped."
                        );

                        process.exit(0);
                    }
                );
            };


        process.once(
            "SIGINT",
            () => shutdown("SIGINT")
        );

        process.once(
            "SIGTERM",
            () => shutdown("SIGTERM")
        );


    } catch (error) {

        console.error(
            "SERVER STARTUP FAILED:",
            error
        );

        process.exit(1);
    }
}


// =====================================================
// START
// =====================================================

startServer();
