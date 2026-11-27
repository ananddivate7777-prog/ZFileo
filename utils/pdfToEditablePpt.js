const path = require("path");
const { spawn } = require("child_process");

function pdfToEditablePpt(inputPdf, outputPpt) {

    return new Promise((resolve, reject) => {

        // Python executable
        const pythonCommand = "python";

        // Python script
        const scriptPath = path.join(
            __dirname,
            "..",
            "pdfToEditablePpt.py"
        );

        console.log("=================================");
        console.log("PDF → EDITABLE PPT");
        console.log("=================================");

        console.log("Python Script:", scriptPath);
        console.log("Input PDF:", inputPdf);
        console.log("Output PPT:", outputPpt);


        // =============================================
        // START PYTHON
        // =============================================

        const pythonProcess = spawn(
            pythonCommand,
            [
                scriptPath,
                inputPdf,
                outputPpt
            ],
            {
                windowsHide: true
            }
        );


        let stdout = "";
        let stderr = "";


        // =============================================
        // PYTHON OUTPUT
        // =============================================

        pythonProcess.stdout.on(
            "data",
            (data) => {

                const text =
                    data.toString();

                stdout += text;

                console.log(
                    "[Python]",
                    text.trim()
                );

            }
        );


        // =============================================
        // PYTHON ERROR OUTPUT
        // =============================================

        pythonProcess.stderr.on(
            "data",
            (data) => {

                const text =
                    data.toString();

                stderr += text;

                console.error(
                    "[Python Error]",
                    text.trim()
                );

            }
        );


        // =============================================
        // PROCESS ERROR
        // =============================================

        pythonProcess.on(
            "error",
            (error) => {

                reject(
                    new Error(
                        `Failed to start Python: ${error.message}`
                    )
                );

            }
        );


        // =============================================
        // PROCESS COMPLETE
        // =============================================

        pythonProcess.on(
            "close",
            (code) => {

                console.log(
                    "Python process exited with code:",
                    code
                );


                if (code !== 0) {

                    return reject(
                        new Error(
                            stderr ||
                            stdout ||
                            `Python conversion failed with code ${code}`
                        )
                    );

                }


                // =====================================
                // CHECK OUTPUT
                // =====================================

                const fs =
                    require("fs");


                if (!fs.existsSync(outputPpt)) {

                    return reject(
                        new Error(
                            "Python completed but output PPT was not created."
                        )
                    );

                }


                console.log(
                    "Editable PPT created successfully!"
                );


                resolve(outputPpt);

            }
        );

    });

}


module.exports =
    pdfToEditablePpt;