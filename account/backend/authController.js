// =====================================================
// ZFileo - AUTH CONTROLLER
// GOOGLE AUTHENTICATION ONLY
// =====================================================

const crypto = require("crypto");

const {
    OAuth2Client
} = require("google-auth-library");


const {
    createUser,
    getUserById,
    getUserByEmail,
    getUserByGoogleSub,
    attachGoogleAccount,
    updateLastLogin,
    sanitizeUser
} = require("./userModel");


const {
    createUserSession,
    getSessionUser,
    destroyUserSession
} = require("./sessionService");


// =====================================================
// GOOGLE CONFIG
// =====================================================

const GOOGLE_CLIENT_ID =
    process.env.GOOGLE_CLIENT_ID || "";

const GOOGLE_CLIENT_SECRET =
    process.env.GOOGLE_CLIENT_SECRET || "";

const GOOGLE_REDIRECT_URI =
    process.env.GOOGLE_REDIRECT_URI ||
    "http://localhost:3000/api/auth/google/callback";

const FRONTEND_URL = "https://zfileo.com";

const {
    sendWelcomeEmail
} = require("./emailService");


// =====================================================
// HELPERS
// =====================================================

function cleanString(value) {

    if (
        typeof value !==
        "string"
    ) {

        return "";
    }


    return value.trim();
}


function normalizeEmail(email) {

    return cleanString(
        email
    ).toLowerCase();
}


// =====================================================
// GOOGLE LOGIN START
// =====================================================

async function googleLoginStart(
    req,
    res
) {

    try {

        if (
            !GOOGLE_CLIENT_ID ||
            !GOOGLE_CLIENT_SECRET
        ) {

            console.error(
                "Google OAuth credentials are missing."
            );


            return res.redirect(
                `${FRONTEND_URL}/account/login.html?google=failed`
            );
        }


        // -------------------------------------------------
        // Remember which page started Google authentication
        // -------------------------------------------------

        const source =
            cleanString(
                req.query.source
            );


        req.session.googleOAuthSource =
            source === "signup"
                ? "signup"
                : "login";


        // -------------------------------------------------
        // Generate secure OAuth state
        // -------------------------------------------------

        const state =
            crypto.randomBytes(
                32
            ).toString("hex");


        req.session.googleOAuthState =
            state;


        // Make sure session is saved before redirecting
        await new Promise(
            (resolve, reject) => {

                req.session.save(
                    (error) => {

                        if (error) {
                            reject(error);
                            return;
                        }

                        resolve();
                    }
                );
            }
        );


        // -------------------------------------------------
        // Google OAuth client
        // -------------------------------------------------

        const client =
            new OAuth2Client(
                GOOGLE_CLIENT_ID,
                GOOGLE_CLIENT_SECRET,
                GOOGLE_REDIRECT_URI
            );


        // -------------------------------------------------
        // Google authorization URL
        // -------------------------------------------------

        const authorizationUrl =
            client.generateAuthUrl({

                access_type:
                    "online",

                scope: [
                    "openid",
                    "email",
                    "profile"
                ],

                state,

                prompt:
                    "select_account"
            });


        return res.redirect(
            authorizationUrl
        );


    } catch (error) {

        console.error(
            "GOOGLE LOGIN START ERROR:",
            error
        );


        return res.redirect(
            `${FRONTEND_URL}/account/login.html?google=failed`
        );
    }
}


// =====================================================
// GOOGLE LOGIN
// =====================================================

async function googleLogin(
    req,
    res
) {

    return googleLoginStart(
        req,
        res
    );
}


// =====================================================
// GOOGLE CALLBACK
// =====================================================

async function googleLoginCallback(
    req,
    res
) {

    try {

        const {
            code,
            state,
            error
        } = req.query;


        // -------------------------------------------------
        // User cancelled Google login
        // -------------------------------------------------

        if (error) {

            delete req.session.googleOAuthState;
            delete req.session.googleOAuthSource;


            return res.redirect(
                "/account/login.html?google=cancelled"
            );
        }


        // -------------------------------------------------
        // Check OAuth state
        // -------------------------------------------------

        const savedState =
            req.session.googleOAuthState;


        const source =
            req.session.googleOAuthSource ||
            "login";


        delete req.session.googleOAuthState;
        delete req.session.googleOAuthSource;


        if (
            !code ||
            !state ||
            !savedState ||
            state !== savedState
        ) {

            console.error(
                "GOOGLE CALLBACK STATE MISMATCH"
            );


            return res.redirect(
                source === "signup"
                    ? "/account/signup.html?google=failed"
                    : `${FRONTEND_URL}/account/login.html?google=failed`
            );
        }


        // -------------------------------------------------
        // Check Google configuration
        // -------------------------------------------------

        if (
            !GOOGLE_CLIENT_ID ||
            !GOOGLE_CLIENT_SECRET
        ) {

            throw new Error(
                "Google OAuth credentials are missing."
            );
        }


        // -------------------------------------------------
        // Create OAuth client
        // -------------------------------------------------

        const client =
            new OAuth2Client(
                GOOGLE_CLIENT_ID,
                GOOGLE_CLIENT_SECRET,
                GOOGLE_REDIRECT_URI
            );


        // -------------------------------------------------
        // Exchange authorization code
        // -------------------------------------------------

        const tokenResponse =
            await client.getToken({

                code,

                redirect_uri:
                    GOOGLE_REDIRECT_URI
            });


        const tokens =
            tokenResponse.tokens;


        if (
            !tokens ||
            !tokens.id_token
        ) {

            throw new Error(
                "Google ID token was not received."
            );
        }


        // -------------------------------------------------
        // Verify Google ID token
        // -------------------------------------------------

        const ticket =
            await client.verifyIdToken({

                idToken:
                    tokens.id_token,

                audience:
                    GOOGLE_CLIENT_ID
            });


        const payload =
            ticket.getPayload();


        if (!payload) {

            throw new Error(
                "Google token payload is missing."
            );
        }


        // -------------------------------------------------
        // Extract verified Google information
        // -------------------------------------------------

        const googleSub =
            cleanString(
                payload.sub
            );


        const email =
            normalizeEmail(
                payload.email
            );


        const emailVerified =
            payload.email_verified ===
            true;


        const fullName =
            cleanString(
                payload.name
            ) ||
            email.split("@")[0];


        if (
            !googleSub ||
            !email ||
            !emailVerified
        ) {

            throw new Error(
                "Google account does not contain a verified email."
            );
        }


        // =================================================
        // 1. FIND BY GOOGLE ID
        // =================================================

        let user =
            await getUserByGoogleSub(
                googleSub
            );


        let accountCreated =
            false;


        if (user) {

            // ------------------------------------------------
            // Existing Google account
            // ------------------------------------------------

            if (
                user.status !==
                "active"
            ) {

                return res.redirect(
                    "/account/login.html?google=disabled"
                );
            }
        }


        // =================================================
        // 2. GOOGLE ID NOT FOUND
        // =================================================

        else {

            // ------------------------------------------------
            // Find account by verified Google email
            // ------------------------------------------------

            const existingUser =
                await getUserByEmail(
                    email
                );


            if (existingUser) {

                // --------------------------------------------
                // Existing ZFileo account
                // Link Google account automatically.
                // --------------------------------------------

                if (
                    existingUser.status !==
                    "active"
                ) {

                    return res.redirect(
                        "/account/login.html?google=disabled"
                    );
                }


                user =
                    await attachGoogleAccount(
                        existingUser.id,
                        googleSub
                    );


                if (!user) {

                    throw new Error(
                        "Unable to link Google account."
                    );
                }

            }

            else {

                // --------------------------------------------
                // Brand new account
                // --------------------------------------------

                user =
                    await createUser({

                        fullName,

                        email,

                        googleSub,

                        authProvider:
                            "google",

                        emailVerifiedAt:
                            new Date().toISOString()
                    });


                if (!user) {

                    throw new Error(
                        "Unable to create Google account."
                    );
                }


                accountCreated =
                    true;
            }
        }


        // =================================================
        // 3. UPDATE LAST LOGIN
        // =================================================

        await updateLastLogin(
            user.id
        );


        // =================================================
        // 4. LOAD UPDATED USER
        // =================================================

        user =
            await getUserById(
                user.id
            );


        if (!user) {

            throw new Error(
                "Unable to load authenticated user."
            );
        }


        // =================================================
        // 5. CREATE LOGIN SESSION
        // =================================================

        await createUserSession(
            req,
            user
        );

        // =================================================
// SEND WELCOME EMAIL TO NEW DATABASE USERS ONLY
// =================================================

if (accountCreated) {

    try {

        await sendWelcomeEmail({

            fullName:
                user.full_name || fullName,

            email:
                user.email || email

        });

        console.log(
            "WELCOME EMAIL SENT:",
            user.email
        );

    } catch (emailError) {

        console.error(
            "WELCOME EMAIL FAILED:",
            emailError
        );

        // Email failure must not affect authentication.
    }
}


        // =================================================
        // 6. REDIRECT DIRECTLY TO DASHBOARD
        // =================================================

        if (accountCreated) {

            return res.redirect(
                `${FRONTEND_URL}/account/dashboard.html?google=created`
            );
        }


        return res.redirect(
            `${FRONTEND_URL}/account/dashboard.html?google=welcome`
        );


    } catch (error) {

        console.error(
            "GOOGLE CALLBACK ERROR:",
            error
        );


        return res.redirect(
            `${FRONTEND_URL}/account/login.html?google=failed`
        );
    }
}


// =====================================================
// CURRENT USER
// =====================================================

async function getCurrentUser(
    req,
    res
) {

    try {

        const user =
            await getSessionUser(
                req
            );


        if (!user) {

            return res.status(401).json({

                success: false,

                authenticated:
                    false,

                message:
                    "Please log in to continue."
            });
        }


        return res.status(200).json({

            success: true,

            authenticated:
                true,

            user:
                sanitizeUser(
                    user
                )
        });


    } catch (error) {

        console.error(
            "GET CURRENT USER ERROR:",
            error
        );


        return res.status(500).json({

            success: false,

            authenticated:
                false,

            message:
                "Unable to load account information."
        });
    }
}


// =====================================================
// LOGOUT
// =====================================================

async function logout(
    req,
    res
) {

    try {

        await destroyUserSession(
            req
        );


        return res.status(200).json({

            success: true,

            message:
                "Logged out successfully."
        });


    } catch (error) {

        console.error(
            "LOGOUT ERROR:",
            error
        );


        return res.status(500).json({

            success: false,

            message:
                "Unable to log out."
        });
    }
}


// =====================================================
// EXPORTS
// =====================================================

module.exports = {

    googleLogin,

    googleLoginStart,

    googleLoginCallback,

    getCurrentUser,

    logout

};
