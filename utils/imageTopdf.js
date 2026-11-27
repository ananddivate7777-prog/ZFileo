const PDFDocument = require("pdfkit");
const fs = require("fs");
const path = require("path");

function imageToPdf(files, outputPath) {
    return new Promise((resolve, reject) => {
        let doc = null;

        try {
            // ==========================================
            // CHECK FILES
            // ==========================================

            if (!files || files.length === 0) {
                return reject(
                    new Error("No image files provided.")
                );
            }

            if (!outputPath) {
                return reject(
                    new Error("Output path is required.")
                );
            }

            // ==========================================
            // READ ALL IMAGES FIRST
            // ==========================================

            const images = [];

            for (const file of files) {
                if (!file || !file.path) {
                    throw new Error(
                        "Invalid image file path."
                    );
                }

                const inputPath = path.resolve(file.path);

                if (!fs.existsSync(inputPath)) {
                    throw new Error(
                        `Image file not found: ${inputPath}`
                    );
                }

                const image = {
                    path: inputPath
                };

                images.push(image);
            }

            // ==========================================
            // GET IMAGE DIMENSIONS
            // ==========================================

            for (const item of images) {
                const tempDoc = new PDFDocument({
                    autoFirstPage: false
                });

                const image =
                    tempDoc.openImage(item.path);

                item.width = Number(image.width);
                item.height = Number(image.height);

                if (
                    !Number.isFinite(item.width) ||
                    !Number.isFinite(item.height) ||
                    item.width <= 0 ||
                    item.height <= 0
                ) {
                    throw new Error(
                        `Invalid image dimensions: ${item.path}`
                    );
                }

                item.orientation =
                    item.width >= item.height
                        ? "landscape"
                        : "portrait";

                // Store the image object so we don't need
                // to open it again later.
                item.image = image;

                tempDoc.end();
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
                // Tie:
                // Use the first image's orientation.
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
            //
            // A4 dimensions in PDF points:
            //
            // Portrait  = 595.28 x 841.89
            // Landscape = 841.89 x 595.28
            //
            // Every page will use exactly the same
            // dimensions.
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

            doc = new PDFDocument({
                autoFirstPage: false,
                margin: 0,
                compress: true
            });

            const stream =
                fs.createWriteStream(
                    path.resolve(outputPath)
                );

            stream.on("finish", () => {
                resolve(outputPath);
            });

            stream.on("error", reject);

            doc.on("error", reject);

            doc.pipe(stream);

            // ==========================================
            // ADD EACH IMAGE
            // ==========================================

            for (const item of images) {
                // --------------------------------------
                // NEW SAME-SIZE PAGE
                // --------------------------------------

                doc.addPage({
                    size: [
                        pageWidth,
                        pageHeight
                    ],
                    margin: 0
                });

                // --------------------------------------
                // CALCULATE IMAGE SCALE
                // --------------------------------------

                const imageRatio =
                    item.width / item.height;

                const pageRatio =
                    pageWidth / pageHeight;

                let drawWidth;
                let drawHeight;

                // Image is wider relative to the page.
                if (imageRatio > pageRatio) {
                    drawWidth = pageWidth;

                    drawHeight =
                        pageWidth / imageRatio;

                } else {
                    drawHeight = pageHeight;

                    drawWidth =
                        pageHeight * imageRatio;
                }

                // --------------------------------------
                // CENTER IMAGE
                // --------------------------------------

                const x =
                    (pageWidth - drawWidth) / 2;

                const y =
                    (pageHeight - drawHeight) / 2;

                // --------------------------------------
                // DRAW IMAGE
                // --------------------------------------
                //
                // Aspect ratio is preserved.
                // No crop.
                // No distortion.
                // No stretching.
                // --------------------------------------

                doc.image(
                    item.path,
                    x,
                    y,
                    {
                        width: drawWidth,
                        height: drawHeight
                    }
                );
            }

            // ==========================================
            // FINISH PDF
            // ==========================================

            doc.end();

        } catch (error) {
            reject(error);
        }
    });
}

module.exports = imageToPdf;