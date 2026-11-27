const fs = require("fs");
const path = require("path");


// =====================================================
// TEMP DIRECTORY
// =====================================================

const TEMP_DIR = path.join(
    __dirname,
    "..",
    "temp"
);


// =====================================================
// ENSURE TEMP DIRECTORY
// =====================================================

function ensureTempDir() {

    if (!fs.existsSync(TEMP_DIR)) {

        fs.mkdirSync(TEMP_DIR, {
            recursive: true
        });

    }

}


// =====================================================
// CREATE OUTPUT FOLDER
// =====================================================

function createOutputFolder() {

    ensureTempDir();

    const folderName =
        Date.now().toString() +
        "-" +
        Math.random()
            .toString(36)
            .substring(2, 10);

    const outputDir =
        path.join(
            TEMP_DIR,
            folderName
        );

    fs.mkdirSync(outputDir, {
        recursive: true
    });

    return {
        outputDir,
        folderName
    };

}


// =====================================================
// CREATE JOB FOLDER
// =====================================================

function createJobFolder() {

    return createOutputFolder();

}


// =====================================================
// GET FILE PATH
// =====================================================

function getFilePath(
    folderName,
    fileName
) {

    if (!folderName) {

        throw new Error(
            "Folder name is required"
        );

    }

    if (!fileName) {

        throw new Error(
            "File name is required"
        );

    }

    const folderPath =
        path.join(
            TEMP_DIR,
            folderName
        );

    const filePath =
        path.join(
            folderPath,
            fileName
        );

    return {
        folderPath,
        filePath
    };

}


// =====================================================
// DELETE FOLDER
// =====================================================

function deleteFolder(folderName) {

    if (!folderName) {
        return;
    }

    const folderPath =
        path.join(
            TEMP_DIR,
            folderName
        );

    if (fs.existsSync(folderPath)) {

        fs.rmSync(
            folderPath,
            {
                recursive: true,
                force: true
            }
        );

    }

}


// =====================================================
// DELETE FILE
// =====================================================

function deleteFile(filePath) {

    if (!filePath) {
        return;
    }

    if (fs.existsSync(filePath)) {

        fs.unlinkSync(filePath);

    }

}


// =====================================================
// CLEANUP FOLDER
// =====================================================

function cleanupFolder(folderPath) {

    if (!folderPath) {
        return;
    }

    if (fs.existsSync(folderPath)) {

        fs.rmSync(
            folderPath,
            {
                recursive: true,
                force: true
            }
        );

    }

}


// =====================================================
// EXPORTS
// =====================================================

module.exports = {

    TEMP_DIR,

    ensureTempDir,

    createOutputFolder,

    createJobFolder,

    getFilePath,

    deleteFolder,

    deleteFile,

    cleanupFolder

};