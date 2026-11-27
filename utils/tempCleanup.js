
const fs = require("fs");
const path = require("path");

const TEMP_DIR = path.resolve(__dirname, "../temp");
const UPLOADS_DIR = path.resolve(__dirname, "../uploads");

const ONE_HOUR = 60 * 60 * 1000;
const QR_EXPIRY = 24 * ONE_HOUR;
const CLEANUP_INTERVAL = 5 * 60 * 1000;

// Safely delete a file or folder
function removeSafely(targetPath) {
    try {
        fs.rmSync(targetPath, {
            recursive: true,
            force: true
        });
    } catch (error) {
        console.error(
            "Cleanup failed:",
            targetPath,
            error.message
        );
    }
}

// Delete uploads older than one hour
function cleanupUploads() {
    if (!fs.existsSync(UPLOADS_DIR)) return;

    const now = Date.now();

    for (const name of fs.readdirSync(UPLOADS_DIR)) {
        const targetPath = path.join(UPLOADS_DIR, name);

        try {
            const stat = fs.statSync(targetPath);

            if (now - stat.mtimeMs >= ONE_HOUR) {
                removeSafely(targetPath);
            }
        } catch (error) {
            console.error(
                "Upload cleanup error:",
                error.message
            );
        }
    }
}

// Delete QR data and output after 24 hours.
// Other temporary files/folders remain on the 1-hour cleanup.
function cleanupTemp() {
    if (!fs.existsSync(TEMP_DIR)) return;

    const now = Date.now();

    for (const name of fs.readdirSync(TEMP_DIR)) {
        const targetPath = path.join(TEMP_DIR, name);

        try {
            const stat = fs.statSync(targetPath);

            // QR text data: check each JSON file independently
            if (name === "qr-data" && stat.isDirectory()) {
                for (const file of fs.readdirSync(targetPath)) {
                    const filePath = path.join(targetPath, file);

                    try {
                        const fileStat = fs.statSync(filePath);

                        if (
                            fileStat.isFile() &&
                            file.endsWith(".json")
                        ) {
                            let createdAt = fileStat.birthtimeMs;

                            try {
                                const data = JSON.parse(
                                    fs.readFileSync(filePath, "utf8")
                                );

                                if (
                                    Number.isFinite(data.createdAt) &&
                                    data.createdAt > 0
                                ) {
                                    createdAt = data.createdAt;
                                }
                            } catch (error) {
                                console.error(
                                    "QR metadata read error:",
                                    filePath,
                                    error.message
                                );
                            }

                            if (now - createdAt >= QR_EXPIRY) {
                                removeSafely(filePath);
                            }
                        }
                    } catch (error) {
                        console.error(
                            "QR data cleanup error:",
                            filePath,
                            error.message
                        );
                    }
                }

                continue;
            }

            // QR output folder names contain their creation timestamp
            const match = name.match(/^qr_(\d+)$/);

            if (stat.isDirectory() && match) {
                const createdAt = Number(match[1]);

                if (
                    Number.isFinite(createdAt) &&
                    createdAt > 0 &&
                    now - createdAt >= QR_EXPIRY
                ) {
                    removeSafely(targetPath);
                }

                continue;
            }

            // Other temp files/folders: one hour
            if (now - stat.mtimeMs >= ONE_HOUR) {
                removeSafely(targetPath);
            }
        } catch (error) {
            console.error(
                "Temp cleanup error:",
                targetPath,
                error.message
            );
        }
    }
}

// Run cleanup immediately and every five minutes
function startCleanupScheduler() {
    cleanupUploads();
    cleanupTemp();

    setInterval(() => {
        cleanupUploads();
        cleanupTemp();
    }, CLEANUP_INTERVAL).unref();
}

// Preserve compatibility with existing imports
function markDownloaded(folderName) {
    // No marker required.
}

module.exports = {
    startCleanupScheduler,
    markDownloaded
};
