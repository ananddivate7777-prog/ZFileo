const { PDFDocument } = require("pdf-lib");
const fs = require("fs");
const path = require("path");

async function mergePdf(pdfFiles, outputPath) {

    if (!Array.isArray(pdfFiles) || pdfFiles.length < 2) {
        throw new Error("At least 2 PDF files are required.");
    }

    if (!outputPath) {
        throw new Error("Output path is missing.");
    }

    const mergedPdf = await PDFDocument.create();

    console.log("=================================");
    console.log("STARTING PDF MERGE");
    console.log("Files:", pdfFiles.length);
    console.log("Output:", outputPath);
    console.log("=================================");

    for (let i = 0; i < pdfFiles.length; i++) {

        const file = pdfFiles[i];

        console.log(`\nProcessing ${i + 1}/${pdfFiles.length}`);
        console.log("File:", file);

        if (!file) {
            throw new Error(`Invalid file path at index ${i}.`);
        }

        if (!fs.existsSync(file)) {
            throw new Error(`PDF file not found: ${file}`);
        }

        try {

            // ==========================================
            // READ PDF
            // ==========================================

            const pdfBytes = fs.readFileSync(file);

            console.log(
                "Loaded bytes:",
                pdfBytes.length
            );

            if (!pdfBytes || pdfBytes.length === 0) {
                throw new Error("PDF file is empty.");
            }


            // ==========================================
            // LOAD PDF
            // ==========================================

            const pdf = await PDFDocument.load(
                pdfBytes,
                {
                    ignoreEncryption: true
                }
            );

            console.log("PDF opened successfully!");


            // ==========================================
            // GET PAGES
            // ==========================================

            const pageIndices =
                pdf.getPageIndices();

            console.log(
                "Pages:",
                pageIndices.length
            );

            if (pageIndices.length === 0) {
                throw new Error(
                    "PDF contains no pages."
                );
            }


            // ==========================================
            // COPY PAGES
            // ==========================================

            const pages =
                await mergedPdf.copyPages(
                    pdf,
                    pageIndices
                );

            pages.forEach(page => {
                mergedPdf.addPage(page);
            });

            console.log(
                "Pages copied:",
                pages.length
            );

        } catch (error) {

            console.error(
                "PDF processing failed:",
                file
            );

            console.error(
                error
            );

            throw new Error(
                `Unable to merge PDF file. ${error.message}`
            );
        }
    }


    // ==========================================
    // CHECK OUTPUT DIRECTORY
    // ==========================================

    const outputDir =
        path.dirname(outputPath);

    if (!fs.existsSync(outputDir)) {

        fs.mkdirSync(
            outputDir,
            {
                recursive: true
            }
        );
    }


    // ==========================================
    // SAVE MERGED PDF
    // ==========================================

    console.log("\nSaving merged PDF...");

    const mergedBytes =
        await mergedPdf.save();

    fs.writeFileSync(
        outputPath,
        mergedBytes
    );

    console.log(
        "Merged PDF saved:",
        outputPath
    );

    console.log("=================================");
    console.log("PDF MERGE SUCCESS");
    console.log("=================================");

    return outputPath;
}

module.exports = mergePdf;