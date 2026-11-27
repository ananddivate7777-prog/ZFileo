// =====================================================
// ZFileo - AUTH MIDDLEWARE
// =====================================================

const {
    getSessionUser
} = require("./sessionService");


// =====================================================
// REQUIRE LOGIN
// =====================================================

async function requireAuth(
    req,
    res,
    next
) {

    try {

        const user =
            await getSessionUser(req);


        if (!user) {

            return res.status(401).json({

                success: false,

                message:
                    "Authentication required."
            });
        }


        req.user =
            user;


        next();


    } catch (error) {

        console.error(
            "AUTH MIDDLEWARE ERROR:",
            error
        );


        return res.status(500).json({

            success: false,

            message:
                "Unable to verify authentication."
        });
    }
}


// =====================================================
// OPTIONAL AUTH
// =====================================================

async function optionalAuth(
    req,
    res,
    next
) {

    try {

        req.user =
            await getSessionUser(req);

    } catch (error) {

        req.user =
            null;
    }


    next();
}


module.exports = {

    requireAuth,

    optionalAuth
};