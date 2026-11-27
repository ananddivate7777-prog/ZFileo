const fs = require("fs");
const path = require("path");
const { execFile } = require("child_process");
const { promisify } = require("util");

const execFileAsync = promisify(execFile);


// =====================================================
// PYTHON COMMAND
// =====================================================

const PYTHON_COMMAND =
    process.platform === "win32"
        ? "python"
        : "python3";


// =====================================================
// PYTHON SCRIPT
// =====================================================

const PYTHON_SCRIPT =
    path.join(
        __dirname,
        "..",
        "pdfToWord.py"
    );


// =====================================================
// PDF TO WORD
// =====================================================

async function pdfToWord(
    inputFile,
    outputFile
) {

    // =================================================
    // CHECK INPUT
    // =================================================

    if (!fs.existsSync(inputFile)) {

        throw new Error(
            "Input PDF file not found."
        );

    }


    // =================================================
    // OUTPUT DIRECTORY
    // =================================================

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
    console.log("PDF TO WORD CONVERSION");
    console.log("Input:", inputFile);
    console.log("Output:", outputFile);
    console.log("Python:", PYTHON_COMMAND);
    console.log("Script:", PYTHON_SCRIPT);
    console.log("=================================");


    // =================================================
    // CHECK PYTHON SCRIPT
    // =================================================

    if (!fs.existsSync(PYTHON_SCRIPT)) {

        throw new Error(
            "pdfToWord.py file not found."
        );

    }


    // =================================================
    // CONVERT PDF → DOCX
    // =================================================

    try {

        const result =
            await execFileAsync(

                PYTHON_COMMAND,

                [

                    PYTHON_SCRIPT,

                    inputFile,

                    outputFile

                ],

                {

                    windowsHide: true,

                    maxBuffer:
                        1024 * 1024 * 20

                }

            );


        console.log(
            "Python stdout:",
            result.stdout
        );


        console.log(
            "Python stderr:",
            result.stderr
        );

    }

    catch (error) {

        console.error(
            "PDF to Word Python Error:",
            error
        );


        throw new Error(
            error.stderr ||
            error.message ||
            "PDF to Word conversion failed."
        );

    }


    // =================================================
    // CHECK OUTPUT
    // =================================================

    if (!fs.existsSync(outputFile)) {

        throw new Error(
            "Word document was not generated."
        );

    }


    // =================================================
    // CHECK FILE SIZE
    // =================================================

    const outputSize =
        fs.statSync(
            outputFile
        ).size;


    if (outputSize === 0) {

        throw new Error(
            "Generated Word document is empty."
        );

    }


    console.log(
        "Word File Size:",
        outputSize,
        "bytes"
    );


    console.log(
        "PDF to Word conversion completed successfully!"
    );

}


// =====================================================
// EXPORT
// =====================================================

module.exports = pdfToWord;