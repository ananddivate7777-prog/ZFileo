const session = require("express-session");
const { run, get } = require("./database");

class TursoSessionStore extends session.Store {
    get(sid, callback) {
        get(
            "SELECT sess, expires FROM sessions WHERE sid = ?",
            [sid]
        ).then(async row => {
            if (!row) return callback(null, null);

            if (Number(row.expires) <= Date.now()) {
                await this.destroy(sid, error => {
                    if (error) console.error("Expired session cleanup:", error);
                });
                return callback(null, null);
            }

            callback(null, JSON.parse(row.sess));
        }).catch(callback);
    }

    set(sid, sess, callback = () => {}) {
        const cookie = sess.cookie || {};
        const expires = cookie.expires
            ? new Date(cookie.expires).getTime()
            : Date.now() + (Number(cookie.originalMaxAge) || 86400000);

        run(`
            INSERT INTO sessions (sid, sess, expires)
            VALUES (?, ?, ?)
            ON CONFLICT(sid) DO UPDATE SET
                sess = excluded.sess,
                expires = excluded.expires
        `, [sid, JSON.stringify(sess), expires])
            .then(() => callback())
            .catch(callback);
    }

    touch(sid, sess, callback = () => {}) {
        const cookie = sess.cookie || {};
        const expires = cookie.expires
            ? new Date(cookie.expires).getTime()
            : Date.now() + (Number(cookie.originalMaxAge) || 86400000);

        run(
            "UPDATE sessions SET expires = ? WHERE sid = ?",
            [expires, sid]
        ).then(() => callback()).catch(callback);
    }

    destroy(sid, callback = () => {}) {
        run("DELETE FROM sessions WHERE sid = ?", [sid])
            .then(() => callback())
            .catch(callback);
    }
}

module.exports = TursoSessionStore;
