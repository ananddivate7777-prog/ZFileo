const sqlite3 = require("sqlite3").verbose();
const path = require("path");

const dbPath = path.join(
    __dirname,
    "data",
    "ZFileo.db"
);

const db = new sqlite3.Database(dbPath, (error) => {
    if (error) {
        console.error(
            "DATABASE CONNECTION ERROR:",
            error
        );
        process.exit(1);
    }

    console.log(
        "Connected to ZFileo database."
    );
});

const createTableSQL = `
CREATE TABLE IF NOT EXISTS conversion_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,

    user_id INTEGER NOT NULL,

    original_filename TEXT NOT NULL,

    source_format TEXT,

    target_format TEXT,

    tool_name TEXT NOT NULL,

    status TEXT NOT NULL
        CHECK (status IN ('success', 'failed')),

    file_size INTEGER,

    processing_time_ms INTEGER,

    error_message TEXT,

    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE
);
`;

db.run(
    createTableSQL,
    (error) => {

        if (error) {

            console.error(
                "CONVERSION HISTORY TABLE ERROR:",
                error
            );

            db.close();
            process.exit(1);
        }

        console.log(
            "conversion_history table is ready."
        );

        db.close(
            (closeError) => {

                if (closeError) {

                    console.error(
                        "DATABASE CLOSE ERROR:",
                        closeError
                    );

                    process.exit(1);
                }

                console.log(
                    "Database setup completed successfully!"
                );
            }
        );
    }
);