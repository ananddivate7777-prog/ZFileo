
require("dotenv").config();

const express = require("express");
const session = require("express-session");
const TursoSessionStore = require("./account/backend/tursoSessionStore");
const helmet = require("helmet");
const rateLimitPackage = require("express-rate-limit");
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

const {
    startCleanupScheduler,
    markDownloaded
} = require("./utils/tempCleanup");


console.log("CHECK 11: security module");

const initializeSecurity =
    require("./security/security");


console.log("CHECK 12: initializeSecurity");

initializeSecurity(app);

console.log("CHECK 13: SECURITY INITIALIZED");


// =====================================================
// BLOCK FILE SOURCE TEST
// =====================================================

app.use((req, res, next) => {

    let requestPath =
        req.originalUrl.split("?")[0];

    try {

        for (let i = 0; i < 5; i++) {

            const decoded =
                decodeURIComponent(requestPath);

            if (decoded === requestPath) {
                break;
            }

            requestPath = decoded;
        }

    } catch (error) {

        return res.status(404).send(
            "404 - Page Not Found"
        );
    }

    requestPath = requestPath
        .replace(/\\/g, "/")
        .replace(/\/+/g, "/")
        .toLowerCase();

    if (
        /(?:^|\/)filesourcetest\/file-source\.html(?:\/|$)/i.test(requestPath)
    ) {

        return res.status(404).send(
            "404 - Page Not Found"
        );
    }

    next();

});


// =====================================================
// API-ONLY FILE ACCESS RESTRICTIONS
// =====================================================

app.use((req, res, next) => {

    const filePath =
        req.path.toLowerCase();

    // Private source files and frontend assets
    // must never be served by the API server.

    const blockedExtensions = [
        ".html",
        ".htm",
        ".js",
        ".css",
        ".py",
        ".env",
        ".map"
    ];

    const isBlockedFile =
        blockedExtensions.some(ext =>
            filePath.endsWith(ext)
        );

    if (isBlockedFile) {

        return res.status(404).send(
            "404 - Page Not Found"
        );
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

const {
    initializeDatabase
} = require("./account/backend/database");

const databaseReady =
    initializeDatabase();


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
    new TursoSessionStore();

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

            res.removeHeader("X-Frame-Options");

res.setHeader(
    "Cross-Origin-Resource-Policy",
    "cross-origin"
);

res.setHeader(
    "Content-Security-Policy",
    "frame-ancestors https://zfileo.com"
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

            if (!res.headersSent) {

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

            if (!res.headersSent) {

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
// 404 API HANDLER
// =====================================================

app.use(
    "/api",
    (req, res) => {

        return res.status(
            404
        ).json({

            success: false,

            message:
                "API endpoint not found."
        });
    }
);


// =====================================================
// GLOBAL 404 HANDLER
// API SERVER DOES NOT SERVE FRONTEND PAGES
// =====================================================

app.use(
    (req, res) => {

        return res.status(
            404
        ).send(
            "404 - Page Not Found"
        );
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

        if (res.headersSent) {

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
                        `ZFileo API server running on port ${PORT}`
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
