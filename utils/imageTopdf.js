
const PDFDocument = require("pdfkit");
const sharp = require("sharp");
const fs = require("fs");
const path = require("path");

async function imageToPdf(files, outputPath) {

    // ==========================================
    // CHECK FILES
    // ==========================================

    if (!files || files.length === 0) {
        throw new Error("No image files provided.");
    }

    if (!outputPath) {
        throw new Error("Output path is required.");
    }

    // ==========================================
    // READ AND PREPARE ALL IMAGES
    // ==========================================

    const images = [];

    for (const file of files) {

        if (!file || !file.path) {
            throw new Error("Invalid image file path.");
        }

        const inputPath = path.resolve(file.path);

        if (!fs.existsSync(inputPath)) {
            throw new Error(
                `Image file not found: ${inputPath}`
            );
        }

        // --------------------------------------
        // DETECT IMAGE FORMAT
        // --------------------------------------

        const metadata = await sharp(inputPath).metadata();

        let imageSource = inputPath;

        // --------------------------------------
        // CONVERT WEBP TO PNG BUFFER
        // --------------------------------------

        if (metadata.format === "webp") {

            console.log(
                "Converting WEBP image to PNG buffer:",
                inputPath
            );

            imageSource = await sharp(inputPath)
                .png()
                .toBuffer();
        }

        // --------------------------------------
        // GET IMAGE DIMENSIONS USING PDFKIT
        // --------------------------------------

        const tempDoc = new PDFDocument({
            autoFirstPage: false
        });

        let image;

        try {
            image = tempDoc.openImage(imageSource);
        } finally {
            tempDoc.end();
        }

        const width = Number(image.width);
        const height = Number(image.height);

        if (
            !Number.isFinite(width) ||
            !Number.isFinite(height) ||
            width <= 0 ||
            height <= 0
        ) {
            throw new Error(
                `Invalid image dimensions: ${inputPath}`
            );
        }

        images.push({
            path: inputPath,
            source: imageSource,
            width,
            height,
            orientation:
                width >= height
                    ? "landscape"
                    : "portrait"
        });
    }

    // ==========================================
    // DETERMINE MAJORITY ORIENTATION
    // ==========================================

    let landscapeCount = 0;
    let portraitCount = 0;

    for (const item of images) {

        if (item.orientation === "landscape") {
            landscapeCount++;
        } else {
            portraitCount++;
        }
    }

    let finalOrientation;

    if (landscapeCount > portraitCount) {
        finalOrientation = "landscape";

    } else if (portraitCount > landscapeCount) {
        finalOrientation = "portrait";

    } else {
        finalOrientation = images[0].orientation;
    }

    console.log(
        "Image orientation analysis:",
        {
            landscape: landscapeCount,
            portrait: portraitCount,
            selected: finalOrientation
        }
    );

    // ==========================================
    // PDF PAGE SIZE
    // ==========================================

    const A4_PORTRAIT_WIDTH = 595.28;
    const A4_PORTRAIT_HEIGHT = 841.89;

    let pageWidth;
    let pageHeight;

    if (finalOrientation === "landscape") {

        pageWidth = A4_PORTRAIT_HEIGHT;
        pageHeight = A4_PORTRAIT_WIDTH;

    } else {

        pageWidth = A4_PORTRAIT_WIDTH;
        pageHeight = A4_PORTRAIT_HEIGHT;
    }

    // ==========================================
    // CREATE PDF
    // ==========================================

    return new Promise((resolve, reject) => {

        let doc = null;
        let settled = false;

        const fail = (error) => {

            if (settled) return;

            settled = true;
            reject(error);
        };

        try {

            doc = new PDFDocument({
                autoFirstPage: false,
                margin: 0,
                compress: true
            });

            const stream = fs.createWriteStream(
                path.resolve(outputPath)
            );

            stream.on("finish", () => {

                if (settled) return;

                settled = true;
                resolve(outputPath);
            });

            stream.on("error", fail);

            doc.on("error", fail);

            doc.pipe(stream);

            // ==================================
            // ADD EACH IMAGE
            // ==================================

            for (const item of images) {

                // ----------------------------------
                // NEW SAME-SIZE PAGE
                // ----------------------------------

                doc.addPage({
                    size: [
                        pageWidth,
                        pageHeight
                    ],
                    margin: 0
                });

                // ----------------------------------
                // CALCULATE IMAGE SCALE
                // ----------------------------------

                const imageRatio =
                    item.width / item.height;

                const pageRatio =
                    pageWidth / pageHeight;

                let drawWidth;
                let drawHeight;

                if (imageRatio > pageRatio) {

                    drawWidth = pageWidth;
                    drawHeight = pageWidth / imageRatio;

                } else {

                    drawHeight = pageHeight;
                    drawWidth = pageHeight * imageRatio;
                }

                // ----------------------------------
                // CENTER IMAGE
                // ----------------------------------

                const x =
                    (pageWidth - drawWidth) / 2;

                const y =
                    (pageHeight - drawHeight) / 2;

                // ----------------------------------
                // DRAW IMAGE
                // ----------------------------------

                doc.image(
                    item.source,
                    x,
                    y,
                    {
                        width: drawWidth,
                        height: drawHeight
                    }
                );
            }

            // ==================================
            // FINISH PDF
            // ==================================

            doc.end();

        } catch (error) {

            fail(error);
        }
    });
}

module.exports = imageToPdf;
