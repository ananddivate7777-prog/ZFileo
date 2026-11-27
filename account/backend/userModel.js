// =====================================================
// ZFileo - USER MODEL
// GOOGLE AUTH ONLY
// =====================================================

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
                "USER MODEL DATABASE ERROR:",
                error
            );

        } else {

            console.log(
                "UserModel connected to ZFileo.db"
            );
        }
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

                    resolve(row || null);
                }
            );
        }
    );
}


// =====================================================
// CREATE USER
// =====================================================

async function createUser({
    fullName,
    email,
    googleSub = null,
    authProvider = "google",
    emailVerifiedAt = null
}) {

    const result = await run(
        `
        INSERT INTO users
        (
            full_name,
            email,
            password_hash,
            google_sub,
            auth_provider,
            email_verified_at,
            role,
            status,
            session_version,
            created_at
        )
        VALUES
        (
            ?,
            ?,
            NULL,
            ?,
            ?,
            ?,
            'user',
            'active',
            1,
            CURRENT_TIMESTAMP
        )
        `,
        [
            fullName,
            email,
            googleSub,
            authProvider,
            emailVerifiedAt
        ]
    );


    return getUserById(
        result.lastID
    );
}


// =====================================================
// GET USER BY ID
// =====================================================

async function getUserById(id) {

    return get(
        `
        SELECT *
        FROM users
        WHERE id = ?
        LIMIT 1
        `,
        [id]
    );
}


// =====================================================
// GET USER BY EMAIL
// =====================================================

async function getUserByEmail(email) {

    return get(
        `
        SELECT *
        FROM users
        WHERE LOWER(email) = LOWER(?)
        LIMIT 1
        `,
        [email]
    );
}


// =====================================================
// GET USER BY GOOGLE SUB
// =====================================================

async function getUserByGoogleSub(
    googleSub
) {

    if (!googleSub) {
        return null;
    }


    return get(
        `
        SELECT *
        FROM users
        WHERE google_sub = ?
        LIMIT 1
        `,
        [googleSub]
    );
}


// =====================================================
// LINK GOOGLE ACCOUNT
// =====================================================

async function attachGoogleAccount(
    userId,
    googleSub
) {

    if (
        !userId ||
        !googleSub
    ) {

        throw new Error(
            "User ID and Google ID are required."
        );
    }


    await run(
        `
        UPDATE users
        SET
            google_sub = ?,
            auth_provider = 'google',
            email_verified_at =
                COALESCE(
                    email_verified_at,
                    CURRENT_TIMESTAMP
                )
        WHERE id = ?
        `,
        [
            googleSub,
            userId
        ]
    );


    return getUserById(
        userId
    );
}


// =====================================================
// LINK GOOGLE ACCOUNT ALIAS
// =====================================================

async function linkGoogleAccount(
    userId,
    googleSub
) {

    return attachGoogleAccount(
        userId,
        googleSub
    );
}


// =====================================================
// UPDATE LAST LOGIN
// =====================================================

async function updateLastLogin(
    userId
) {

    await run(
        `
        UPDATE users
        SET last_login_at = CURRENT_TIMESTAMP
        WHERE id = ?
        `,
        [userId]
    );


    return getUserById(
        userId
    );
}


// =====================================================
// INCREMENT SESSION VERSION
// =====================================================

async function incrementSessionVersion(
    userId
) {

    await run(
        `
        UPDATE users
        SET
            session_version =
                COALESCE(session_version, 0) + 1
        WHERE id = ?
        `,
        [userId]
    );


    return getUserById(
        userId
    );
}


// =====================================================
// SANITIZE USER
// =====================================================

function sanitizeUser(user) {

    if (!user) {
        return null;
    }


    return {

        id:
            user.id,

        full_name:
            user.full_name,

        email:
            user.email,

        auth_provider:
            user.auth_provider,

        status:
            user.status,

        role:
            user.role,

        created_at:
            user.created_at,

        last_login_at:
            user.last_login_at,

        email_verified_at:
            user.email_verified_at

    };
}


// =====================================================
// EXPORTS
// =====================================================

module.exports = {

    createUser,

    getUserById,

    getUserByEmail,

    getUserByGoogleSub,

    attachGoogleAccount,

    linkGoogleAccount,

    updateLastLogin,

    incrementSessionVersion,

    sanitizeUser

};