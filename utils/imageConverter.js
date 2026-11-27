// =====================================================
// ZFileo - IMAGE CONVERTER
// Sharp Utility
// =====================================================

const fs = require("fs");
const path = require("path");
const sharp = require("sharp");


// =====================================================
// SUPPORTED IMAGE FORMATS
// =====================================================

const SUPPORTED_FORMATS = [

    "jpg",
    "jpeg",
    "png",
    "webp",
    "gif",
    "tiff",
    "avif",
    "bmp",
    "heif",
    "jp2",
    "jxl"

];


// =====================================================
// FORMAT ALIASES
// =====================================================

const FORMAT_ALIASES = {

    jpg: "jpeg",

    jpeg: "jpeg",

    png: "png",

    webp: "webp",

    gif: "gif",

    tiff: "tiff",

    tif: "tiff",

    avif: "avif",

    bmp: "bmp",

    heif: "heif",

    jp2: "jp2",

    j2k: "jp2",

    j2c: "jp2",

    jxl: "jxl"

};


// =====================================================
// CHECK INPUT FILE
// =====================================================

function checkInputFile(inputPath) {

    if (!inputPath) {

        throw new Error(
            "Input image path is required."
        );

    }


    if (!fs.existsSync(inputPath)) {

        throw new Error(
            "Input image file does not exist."
        );

    }


    const stats =
        fs.statSync(inputPath);


    if (!stats.isFile()) {

        throw new Error(
            "Input path is not a valid image file."
        );

    }

}


// =====================================================
// NORMALIZE FORMAT
// =====================================================

function normalizeFormat(format) {

    if (!format) {

        throw new Error(
            "Output image format is required."
        );

    }


    const cleanFormat =
        String(format)
            .toLowerCase()
            .trim()
            .replace(/^\./, "");


    const normalized =
        FORMAT_ALIASES[cleanFormat];


    if (!normalized) {

        throw new Error(
            `Unsupported output image format: ${cleanFormat}`
        );

    }


    return normalized;

}


// =====================================================
// CONVERT IMAGE
// =====================================================

async function convertImage(
    inputPath,
    outputPath,
    format
) {

    // =================================================
    // INPUT CHECK
    // =================================================

    checkInputFile(inputPath);


    // =================================================
    // FORMAT CHECK
    // =================================================

    const normalizedFormat =
        normalizeFormat(format);


    // =================================================
    // OUTPUT CHECK
    // =================================================

    if (!outputPath) {

        throw new Error(
            "Output image path is required."
        );

    }


    // =================================================
    // OUTPUT DIRECTORY
    // =================================================

    const outputDirectory =
        path.dirname(
            path.resolve(outputPath)
        );


    if (!fs.existsSync(outputDirectory)) {

        fs.mkdirSync(
            outputDirectory,
            {
                recursive: true
            }
        );

    }


    // =================================================
    // LOG
    // =================================================

    console.log(
        "========================================"
    );

    console.log(
        "ZFileo Image Conversion"
    );

    console.log(
        "Input:",
        inputPath
    );

    console.log(
        "Output:",
        outputPath
    );

    console.log(
        "Format:",
        normalizedFormat
    );

    console.log(
        "========================================"
    );


    // =================================================
    // SHARP PIPELINE
    // =================================================

    let image =
        sharp(inputPath);


    // =================================================
    // FORMAT CONVERSION
    // =================================================

    switch (normalizedFormat) {

        // ---------------------------------------------
        // JPEG
        // ---------------------------------------------

        case "jpeg":

            image =
                image.jpeg({
                    quality: 90,
                    mozjpeg: true
                });

            break;


        // ---------------------------------------------
        // PNG
        // ---------------------------------------------

        case "png":

            image =
                image.png({
                    compressionLevel: 6
                });

            break;


        // ---------------------------------------------
        // WEBP
        // ---------------------------------------------

        case "webp":

            image =
                image.webp({
                    quality: 90
                });

            break;


        // ---------------------------------------------
        // GIF
        // ---------------------------------------------

        case "gif":

            image =
                image.gif();

            break;


        // ---------------------------------------------
        // TIFF
        // ---------------------------------------------

        case "tiff":

            image =
                image.tiff({
                    quality: 90
                });

            break;


        // ---------------------------------------------
        // BMP
        // ---------------------------------------------

        case "bmp":

            image =
                image.bmp();

            break;


        // ---------------------------------------------
        // AVIF
        // ---------------------------------------------

        case "avif":

            image =
                image.avif({
                    quality: 80
                });

            break;


        // ---------------------------------------------
        // HEIF
        // ---------------------------------------------

        case "heif":

            image =
                image.heif({
                    quality: 90
                });

            break;


        // ---------------------------------------------
        // JPEG 2000
        // ---------------------------------------------

        case "jp2":

            image =
                image.jp2();

            break;


        // ---------------------------------------------
        // JPEG XL
        // ---------------------------------------------

        case "jxl":

            image =
                image.jxl({
                    distance: 1
                });

            break;


        // ---------------------------------------------
        // DEFAULT
        // ---------------------------------------------

        default:

            throw new Error(
                `Unsupported output format: ${normalizedFormat}`
            );

    }


    // =================================================
    // SAVE OUTPUT
    // =================================================

    await image.toFile(
        path.resolve(outputPath)
    );


    // =================================================
    // OUTPUT FILE CHECK
    // =================================================

    if (!fs.existsSync(outputPath)) {

        throw new Error(
            "Image conversion completed but output file was not created."
        );

    }


    // =================================================
    // SUCCESS
    // =================================================

    console.log(
        "Image conversion completed successfully!"
    );


    return {

        success: true,

        outputPath: outputPath,

        format: normalizedFormat

    };

}


// =====================================================
// GET SUPPORTED FORMATS
// =====================================================

function getSupportedFormats() {

    return [
        ...SUPPORTED_FORMATS
    ];

}


// =====================================================
// GET FORMAT ALIAS
// =====================================================

function getNormalizedFormat(format) {

    return normalizeFormat(format);

}


// =====================================================
// EXPORT
// =====================================================

module.exports = {

    convertImage,

    getSupportedFormats,

    getNormalizedFormat,

    SUPPORTED_FORMATS

};
