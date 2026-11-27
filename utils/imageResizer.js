// =====================================================
// ZFileo - IMAGE RESIZER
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
    "heic",
    "heif",
    "jp2",
    "jxl"
];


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
// CHECK DIMENSIONS
// =====================================================

function checkDimensions(width, height) {

    width =
        Number(width);

    height =
        Number(height);


    if (
        !Number.isFinite(width) ||
        !Number.isFinite(height)
    ) {

        throw new Error(
            "Width and height must be valid numbers."
        );

    }


    if (
        width <= 0 ||
        height <= 0
    ) {

        throw new Error(
            "Width and height must be greater than zero."
        );

    }


    if (
        !Number.isInteger(width) ||
        !Number.isInteger(height)
    ) {

        throw new Error(
            "Width and height must be whole numbers."
        );

    }


    return {

        width,
        height

    };

}


// =====================================================
// CHECK PERCENTAGE
// =====================================================

function checkPercentage(percentage) {

    percentage =
        Number(percentage);


    if (
        !Number.isFinite(percentage)
    ) {

        throw new Error(
            "Percentage must be a valid number."
        );

    }


    if (
        percentage <= 0 ||
        percentage > 100
    ) {

        throw new Error(
            "Percentage must be between 1 and 100."
        );

    }


    return percentage;

}


// =====================================================
// GET ORIGINAL IMAGE DIMENSIONS
// =====================================================

async function getImageDimensions(inputPath) {

    // =================================================
    // INPUT CHECK
    // =================================================

    checkInputFile(inputPath);


    // =================================================
    // READ IMAGE METADATA
    // =================================================

    const metadata =
        await sharp(inputPath)
            .metadata();


    if (
        !metadata.width ||
        !metadata.height
    ) {

        throw new Error(
            "Unable to determine image dimensions."
        );

    }


    return {

        width: metadata.width,

        height: metadata.height

    };

}


// =====================================================
// RESIZE IMAGE
// =====================================================

async function resizeImage(
    inputPath,
    outputPath,
    width,
    height,
    maintainAspect = true
) {

    // =================================================
    // INPUT CHECK
    // =================================================

    checkInputFile(inputPath);


    // =================================================
    // DIMENSION CHECK
    // =================================================

    const dimensions =
        checkDimensions(
            width,
            height
        );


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
        path.dirname(outputPath);


    if (
        !fs.existsSync(
            outputDirectory
        )
    ) {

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
        "ZFileo Image Resizer"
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
        "Width:",
        dimensions.width
    );

    console.log(
        "Height:",
        dimensions.height
    );

    console.log(
        "Maintain Aspect Ratio:",
        maintainAspect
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
    // RESIZE
    // =================================================

    if (maintainAspect) {

        // ---------------------------------------------
        // FIT INSIDE THE GIVEN DIMENSIONS
        // ---------------------------------------------

        image =
            image.resize({

                width:
                    dimensions.width,

                height:
                    dimensions.height,

                fit: "inside",

                withoutEnlargement: false

            });

    } else {

        // ---------------------------------------------
        // EXACT WIDTH × HEIGHT
        // ---------------------------------------------

        image =
            image.resize({

                width:
                    dimensions.width,

                height:
                    dimensions.height,

                fit: "fill",

                withoutEnlargement: false

            });

    }


    // =================================================
    // SAVE OUTPUT
    // =================================================

    await image.toFile(
        outputPath
    );


    // =================================================
    // OUTPUT FILE CHECK
    // =================================================

    if (
        !fs.existsSync(
            outputPath
        )
    ) {

        throw new Error(
            "Image resizing completed but output file was not created."
        );

    }


    // =================================================
    // GET FINAL DIMENSIONS
    // =================================================

    const outputMetadata =
        await sharp(outputPath)
            .metadata();


    // =================================================
    // SUCCESS
    // =================================================

    console.log(
        "Image resizing completed successfully!"
    );


    return {

        success: true,

        outputPath: outputPath,

        width:
            outputMetadata.width,

        height:
            outputMetadata.height

    };

}


// =====================================================
// RESIZE IMAGE BY PERCENTAGE
// =====================================================

async function resizeImageByPercentage(
    inputPath,
    outputPath,
    percentage
) {

    // =================================================
    // INPUT CHECK
    // =================================================

    checkInputFile(inputPath);


    // =================================================
    // PERCENTAGE CHECK
    // =================================================

    const validPercentage =
        checkPercentage(
            percentage
        );


    // =================================================
    // ORIGINAL DIMENSIONS
    // =================================================

    const original =
        await getImageDimensions(
            inputPath
        );


    // =================================================
    // CALCULATE NEW DIMENSIONS
    // =================================================

    const width =
        Math.max(
            1,
            Math.round(
                original.width *
                validPercentage /
                100
            )
        );


    const height =
        Math.max(
            1,
            Math.round(
                original.height *
                validPercentage /
                100
            )
        );


    // =================================================
    // RESIZE
    // =================================================

    return await resizeImage(
        inputPath,
        outputPath,
        width,
        height,
        false
    );

}


// =====================================================
// RESIZE IMAGE TO PRESET
// =====================================================

async function resizeImageToPreset(
    inputPath,
    outputPath,
    presetWidth,
    presetHeight,
    maintainAspect = true
) {

    // =================================================
    // DIMENSION CHECK
    // =================================================

    const preset =
        checkDimensions(
            presetWidth,
            presetHeight
        );


    // =================================================
    // RESIZE
    // =================================================

    return await resizeImage(
        inputPath,
        outputPath,
        preset.width,
        preset.height,
        maintainAspect
    );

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
// EXPORT
// =====================================================

module.exports = {

    resizeImage,

    resizeImageByPercentage,

    resizeImageToPreset,

    getImageDimensions,

    getSupportedFormats,

    SUPPORTED_FORMATS

};