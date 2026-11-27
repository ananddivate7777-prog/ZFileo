
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");

module.exports = function initializeSecurity(app) {

    // ==========================================
    // 1. Hide Express Technology Information
    // ==========================================

    app.disable("x-powered-by");


    // ==========================================
    // 2. HTTP Security Headers
    // ==========================================

    app.use(
        helmet({
            contentSecurityPolicy: false,
            crossOriginResourcePolicy: false
        })
    );


    // ==========================================
    // 3. General API Rate Limiting
    // ==========================================

    const apiLimiter = rateLimit({
        windowMs: 15 * 60 * 1000,

        limit: 200,

        standardHeaders: true,
        legacyHeaders: false,

        message: {
            success: false,
            message: "Too many requests. Please try again later."
        },

        handler: (req, res) => {
            res.status(429).json({
                success: false,
                message: "Too many requests. Please try again later."
            });
        }
    });


    // ==========================================
    // 4. Apply Rate Limiting to API
    // ==========================================

    app.use("/api/", apiLimiter);


    // ==========================================
    // 5. Security Initialization
    // ==========================================

    if (process.env.NODE_ENV !== "production") {
        console.log("[Security] Security middleware initialized.");
    }

};
