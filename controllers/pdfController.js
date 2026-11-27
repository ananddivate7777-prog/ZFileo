const path = require("path");

const mergePdf = require("../utils/mergePdf");

const {
    createOutputFolder,
    cleanupFolder,
    deleteFile
} = require("../utils/fileManager");

const {
    logConversionSuccess,
    logConversionFailure
} = require("../utils/conversionLogger");


exports.mergePdfFiles = async (req, res) => {

    let outputDir = null;
    const startTime = Date.now();

    try {

        // ==========================================
        // CHECK FILES
        // ==========================================

        if (!req.files || req.files.length < 2) {

            return res.status(400).json({
                success: false,
                message: "Please upload at least 2 PDF files."
            });

        }


        // ==========================================
        // CHECK PDF FILES
        // ==========================================

        const invalidFile = req.files.find(
            file => file.mimetype !== "application/pdf"
        );

        if (invalidFile) {

            return res.status(400).json({
                success: false,
                message: "Only PDF files are allowed."
            });

        }


        // ==========================================
        // CREATE OUTPUT FOLDER
        // ==========================================

        const result = createOutputFolder();

        outputDir = result.outputDir;

        const folderName = result.folderName;


        // ==========================================
        // OUTPUT FILE
        // ==========================================

        const outputFile = path.join(
            outputDir,
            "merged.pdf"
        );


        // ==========================================
        // GET INPUT PDF PATHS
        // ==========================================

        const pdfFiles = req.files.map(
            file => file.path
        );


        console.log("=================================");
        console.log("MERGE PDF");
        console.log("Files:", pdfFiles);
        console.log("Output:", outputFile);
        console.log("=================================");


        // ==========================================
        // MERGE
        // ==========================================

        await mergePdf(
            pdfFiles,
            outputFile
        );


        // ==========================================
        // CLEAN UP UPLOADED FILES
        // ==========================================

        for (const file of req.files) {

            deleteFile(file.path);

        }


        // ==========================================
        // SAVE SUCCESS HISTORY
        // ==========================================

        const totalFileSize = req.files.reduce(
            (total, file) => total + (file.size || 0),
            0
        );

        await logConversionSuccess({

            req,

            originalFilename:
                req.files.length === 1
                    ? req.files[0].originalname
                    : `${req.files.length} PDF files`,

            sourceFormat: "pdf",

            targetFormat: "pdf",

            toolName: "Merge PDF",

            fileSize: totalFileSize,

            processingTimeMs:
                Date.now() - startTime

        });


        // ==========================================
        // RESPONSE
        // ==========================================

        return res.status(200).json({

            success: true,

            message: "PDF merged successfully!",

            folderName: folderName,

            fileName: "merged.pdf",

            downloadUrl:
                `/download/${folderName}/merged.pdf`

        });


    } catch (err) {

        console.error(
            "MERGE PDF ERROR:",
            err
        );


        // ==========================================
        // SAVE FAILURE HISTORY
        // ==========================================

        if (req.files && req.files.length > 0) {

            const totalFileSize = req.files.reduce(
                (total, file) => total + (file.size || 0),
                0
            );

            await logConversionFailure({

                req,

                originalFilename:
                    req.files.length === 1
                        ? req.files[0].originalname
                        : `${req.files.length} PDF files`,

                sourceFormat: "pdf",

                targetFormat: "pdf",

                toolName: "Merge PDF",

                fileSize: totalFileSize,

                processingTimeMs:
                    Date.now() - startTime,

                errorMessage: err.message

            });

        }


        // ==========================================
        // CLEAN OUTPUT FOLDER
        // ==========================================

        if (outputDir) {

            cleanupFolder(outputDir);

        }


        // ==========================================
        // CLEAN UP UPLOADED FILES
        // ==========================================

        if (req.files) {

            for (const file of req.files) {

                try {

                    deleteFile(file.path);

                } catch (cleanupError) {

                    console.error(
                        "Upload cleanup error:",
                        cleanupError
                    );

                }

            }

        }


        // ==========================================
        // ERROR RESPONSE
        // ==========================================

        return res.status(500).json({

            success: false,

            message:
                err.message ||
                "PDF merge failed."

        });

    }

};