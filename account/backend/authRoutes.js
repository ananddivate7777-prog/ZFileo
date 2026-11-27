// =====================================================
// ZFileo - AUTH ROUTES
// GOOGLE AUTHENTICATION ONLY
// =====================================================

const express = require("express");

const router = express.Router();


const {
    googleLoginStart,
    googleLoginCallback,
    getCurrentUser,
    logout
} = require("./authController");


// =====================================================
// CURRENT USER / SESSION
// =====================================================

router.get(
    "/me",
    getCurrentUser
);


// =====================================================
// LOGOUT
// =====================================================

router.post(
    "/logout",
    logout
);


// =====================================================
// GOOGLE LOGIN / SIGNUP
// =====================================================

/*
    Login page:

        /api/auth/google

    Signup page:

        /api/auth/google?source=signup

    Both use the same Google OAuth system.
*/

router.get(
    "/google",
    googleLoginStart
);


// =====================================================
// GOOGLE OAUTH CALLBACK
// =====================================================

/*
    Google redirects here after authentication:

        /api/auth/google/callback
*/

router.get(
    "/google/callback",
    googleLoginCallback
);


// =====================================================
// EXPORT
// =====================================================

module.exports = router;