
const path = require("path");
const fs = require("fs");
const { execFile } = require("child_process");
const { promisify } = require("util");

const execFileAsync = promisify(execFile);


// =====================================================
// PDF → IMAGE
// =====================================================

async function pdfToImage(
    inputPath,
    outputDir,
    format = "jpg"
) {

    // =================================================
    // CHECK INPUT
    // =================================================

    if (!inputPath) {
        throw new Error("PDF input path is required.");
    }

    if (!fs.existsSync(inputPath)) {
        throw new Error("PDF file not found.");
    }

    // =================================================
    // CHECK OUTPUT DIRECTORY
    // =================================================

    if (!outputDir) {
        throw new Error("Output directory is required.");
    }

    if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, {
            recursive: true
        });
    }

    // =================================================
    // FORMAT
    // =================================================

    format = String(format).toLowerCase();

    if (
        format !== "jpg" &&
        format !== "jpeg" &&
        format !== "png"
    ) {
        throw new Error(
            "Unsupported image format. Use JPG or PNG."
        );
    }

    // =================================================
    // OUTPUT PREFIX
    // =================================================

    const outputPrefix = "ZFileo_Page";

    // =================================================
    // LOGS
    // =================================================

    console.log("=================================");
    console.log("PDF TO IMAGE");
    console.log("Platform:", process.platform);
    console.log("Input:", inputPath);
    console.log("Output:", outputDir);
    console.log("Format:", format);
    console.log("=================================");

    // =================================================
    // CONVERSION
    // =================================================

    if (process.platform === "win32") {

        // Windows: Existing pdf-poppler implementation
        const pdf = require("pdf-poppler");

        const popplerFormat =
            format === "jpg" ? "jpeg" : format;

        const options = {
            format: popplerFormat,
            out_dir: outputDir,
            out_prefix: outputPrefix,
            page: null,
            scale: 1500
        };

        await pdf.convert(inputPath, options);

    } else {

        // Linux / macOS: System Poppler CLI
        const args = [
            format === "png" ? "-png" : "-jpeg",
            "-scale-to",
            "1500",
            inputPath,
            path.join(outputDir, outputPrefix)
        ];

        await execFileAsync("pdftoppm", args);

    }

    // =================================================
    // FIND GENERATED IMAGES
    // =================================================

    const files = fs.readdirSync(outputDir);

    const imageFiles = files
        .filter(file => {

            const lower = file.toLowerCase();

            if (format === "jpg" || format === "jpeg") {
                return (
                    lower.endsWith(".jpg") ||
                    lower.endsWith(".jpeg")
                );
            }

            return lower.endsWith(".png");

        })
        .sort((a, b) => {

            return a.localeCompare(
                b,
                undefined,
                {
                    numeric: true
                }
            );

        });

    // =================================================
    // CHECK RESULT
    // =================================================

    if (imageFiles.length === 0) {
        throw new Error(
            "PDF conversion completed but no images were generated."
        );
    }

    // =================================================
    // CREATE RESULT
    // =================================================

    const result = imageFiles.map(
        (file, index) => {

            return {
                fileName: file,

                filePath: path.join(
                    outputDir,
                    file
                ),

                page: index + 1,

                format: format
            };

        }
    );

    console.log(
        `Generated ${result.length} image(s).`
    );

    return result;

}


// =====================================================
// EXPORT
// =====================================================

module.exports = pdfToImage;
