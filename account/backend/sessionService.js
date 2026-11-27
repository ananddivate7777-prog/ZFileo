// =====================================================
// ZFileo - SESSION SERVICE
// =====================================================

const {
    getUserById
} = require("./userModel");


// =====================================================
// CREATE SESSION
// =====================================================

function createUserSession(
    req,
    user
) {

    return new Promise(
        (resolve, reject) => {

            req.session.regenerate(
                (error) => {

                    if (error) {

                        return reject(
                            error
                        );
                    }


                    req.session.userId =
                        user.id;


                    req.session.authenticated =
                        true;


                    req.session.save(
                        (saveError) => {

                            if (saveError) {

                                return reject(
                                    saveError
                                );
                            }


                            resolve();
                        }
                    );
                }
            );
        }
    );
}


// =====================================================
// GET SESSION USER
// =====================================================

async function getSessionUser(
    req
) {

    if (
        !req.session ||
        !req.session.userId
    ) {

        return null;
    }


    const user =
        await getUserById(
            req.session.userId
        );


    if (!user) {

        return null;
    }


    if (
        user.status !== "active"
    ) {

        return null;
    }


    return user;
}


// =====================================================
// DESTROY SESSION
// =====================================================

function destroyUserSession(
    req
) {

    return new Promise(
        (resolve, reject) => {

            if (!req.session) {

                return resolve();
            }


            req.session.destroy(
                (error) => {

                    if (error) {

                        return reject(
                            error
                        );
                    }


                    if (
                        req.res &&
                        typeof req.res.clearCookie ===
                        "function"
                    ) {

                        req.res.clearCookie(
                            "ZFileo.sid"
                        );
                    }


                    resolve();
                }
            );
        }
    );
}


module.exports = {

    createUserSession,

    getSessionUser,

    destroyUserSession
};