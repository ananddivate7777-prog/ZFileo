const path = require("path");

const compressFileUtil = require("../utils/compressFile");
const { createOutputFolder } = require("../utils/fileManager");

const {
    logConversionSuccess,
    logConversionFailure
} = require("../utils/conversionLogger");


exports.compressFile = async (req, res) => {

    const startTime = Date.now();

    try {

        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "No file uploaded!"
            });
        }

        const { outputDir, folderName } = createOutputFolder();

        const outputFile = path.join(
            outputDir,
            "compressed" + path.extname(req.file.originalname)
        );

        await compressFileUtil(
            req.file.path,
            req.file.originalname,
            outputFile
        );

        // Save successful conversion history
        await logConversionSuccess({
            req,
            originalFilename: req.file.originalname,
            sourceFormat:
                path.extname(req.file.originalname)
                    .replace(".", "")
                    .toLowerCase() || null,
            targetFormat:
                path.extname(req.file.originalname)
                    .replace(".", "")
                    .toLowerCase() || null,
            toolName: "Compress File",
            fileSize: req.file.size || null,
            processingTimeMs: Date.now() - startTime
        });

        res.json({
            success: true,
            message: "File compressed successfully!",
            downloadUrl: `/download/${folderName}/${path.basename(outputFile)}`
        });

    } catch (err) {

        console.error(err);

        // Save failed conversion history
        if (req.file) {
            await logConversionFailure({
                req,
                originalFilename: req.file.originalname,
                sourceFormat:
                    path.extname(req.file.originalname)
                        .replace(".", "")
                        .toLowerCase() || null,
                targetFormat:
                    path.extname(req.file.originalname)
                        .replace(".", "")
                        .toLowerCase() || null,
                toolName: "Compress File",
                fileSize: req.file.size || null,
                processingTimeMs: Date.now() - startTime,
                errorMessage: err.message
            });
        }

        res.status(500).json({
            success: false,
            message: err.message
        });

    }
};