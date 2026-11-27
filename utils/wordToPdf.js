const fs = require("fs");
const path = require("path");
const { execFile } = require("child_process");


// =====================================================
// ZFileo - WORD TO PDF
// Uses LibreOffice for DOC / DOCX → PDF conversion
// =====================================================

const LIBREOFFICE_COMMAND =
    process.platform === "win32"
        ? "C:\\Program Files\\LibreOffice\\program\\soffice.exe"
        : "soffice";


// =====================================================
// CONVERT WORD TO PDF
// =====================================================

function wordToPdf(inputPath, outputDir) {

    return new Promise((resolve, reject) => {

        // Make sure output directory exists
        if (!fs.existsSync(outputDir)) {

            fs.mkdirSync(outputDir, {
                recursive: true
            });

        }


        // LibreOffice command arguments
        const args = [

            "--headless",

            "--convert-to",
            "pdf",

            "--outdir",
            outputDir,

            inputPath

        ];


        execFile(
            LIBREOFFICE_COMMAND,
            args,
            {
                windowsHide: true
            },
            (error, stdout, stderr) => {


                // LibreOffice execution error
                if (error) {

                    console.error(
                        "LibreOffice Error:",
                        error
                    );

                    console.error(
                        "stderr:",
                        stderr
                    );

                    return reject(error);

                }


                console.log(
                    "LibreOffice:",
                    stdout
                );


                // Original Word filename
                const originalName =
                    path.basename(
                        inputPath,
                        path.extname(inputPath)
                    );


                // LibreOffice normally creates:
                // originalName.pdf

                const generatedPdf =
                    path.join(
                        outputDir,
                        `${originalName}.pdf`
                    );


                // Check whether PDF was created
                if (!fs.existsSync(generatedPdf)) {

                    return reject(
                        new Error(
                            "PDF conversion failed. LibreOffice did not create the output file."
                        )
                    );

                }


                // ZFileo standard filename
                const finalPdf =
                    path.join(
                        outputDir,
                        "ZFileo.pdf"
                    );


                // Rename generated PDF
                fs.renameSync(
                    generatedPdf,
                    finalPdf
                );


                console.log(
                    "Word to PDF conversion successful:",
                    finalPdf
                );


                resolve(finalPdf);

            }
        );

    });

}


module.exports = {
    wordToPdf
};