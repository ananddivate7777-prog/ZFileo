const sharp = require("sharp");
const fs = require("fs");
const path = require("path");
const { execFile } = require("child_process");
const { promisify } = require("util");

const execFileAsync = promisify(execFile);


// =====================================================
// GHOSTSCRIPT PATH
// =====================================================

const GS_COMMAND =
    process.platform === "win32"
        ? "gswin64c"
        : "gs";


// =====================================================
// COMPRESS FILE
// =====================================================

async function compressFile(
    inputFile,
    originalName,
    outputFile
) {

    const ext =
        path.extname(originalName).toLowerCase();


    // =================================================
    // PDF
    // =================================================

    if (ext === ".pdf") {

        await compressPDF(
            inputFile,
            outputFile
        );

        return;
    }


    // =================================================
    // JPG / JPEG
    // =================================================

    if (
        ext === ".jpg" ||
        ext === ".jpeg"
    ) {

        await sharp(inputFile)
            .jpeg({
                quality: 70,
                mozjpeg: true
            })
            .toFile(outputFile);

        return;
    }


    // =================================================
    // PNG
    // =================================================

    if (ext === ".png") {

        await sharp(inputFile)
            .png({
                compressionLevel: 9,
                quality: 70
            })
            .toFile(outputFile);

        return;
    }


    // =================================================
    // WEBP
    // =================================================

    if (ext === ".webp") {

        await sharp(inputFile)
            .webp({
                quality: 70
            })
            .toFile(outputFile);

        return;
    }


    throw new Error(
        "Unsupported file format."
    );

}


// =====================================================
// PDF COMPRESSION
// =====================================================

async function compressPDF(
    inputFile,
    outputFile
) {

    if (!fs.existsSync(inputFile)) {

        throw new Error(
            "Input PDF file not found."
        );

    }


    const outputDir =
        path.dirname(outputFile);


    if (!fs.existsSync(outputDir)) {

        fs.mkdirSync(
            outputDir,
            {
                recursive: true
            }
        );

    }


    console.log("=================================");
    console.log("PDF COMPRESSION");
    console.log("Input:", inputFile);
    console.log("Output:", outputFile);
    console.log("Ghostscript:", GS_COMMAND);
    console.log("=================================");


    try {

        await execFileAsync(
            GS_COMMAND,
            [
                "-sDEVICE=pdfwrite",

                "-dCompatibilityLevel=1.4",

                "-dPDFSETTINGS=/ebook",

                "-dNOPAUSE",

                "-dQUIET",

                "-dBATCH",

                `-sOutputFile=${outputFile}`,

                inputFile
            ],
            {
                windowsHide: true,
                maxBuffer: 1024 * 1024 * 10
            }
        );

    }

    catch (error) {

        console.error(
            "Ghostscript Error:",
            error
        );

        throw new Error(
            "PDF compression failed. Please check Ghostscript installation."
        );

    }


    // =================================================
    // CHECK OUTPUT
    // =================================================

    if (!fs.existsSync(outputFile)) {

        throw new Error(
            "Compressed PDF was not created."
        );

    }


    const inputSize =
        fs.statSync(inputFile).size;


    const outputSize =
        fs.statSync(outputFile).size;


    console.log(
        "Original Size:",
        inputSize,
        "bytes"
    );


    console.log(
        "Compressed Size:",
        outputSize,
        "bytes"
    );


    const reduction =
        (
            (inputSize - outputSize) /
            inputSize
        ) * 100;


    console.log(
        "Size Reduction:",
        reduction.toFixed(2),
        "%"
    );


    console.log(
        "PDF compression completed."
    );

}


module.exports = compressFile;