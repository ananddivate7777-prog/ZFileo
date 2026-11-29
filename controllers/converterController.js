const { spawn } = require("child_process");
const path = require("path");
const fs = require("fs");

const imageToPdf = require("../utils/imageTopdf");
const pdfToImage = require("../utils/pdfToImage");
const pdfToEditablePpt = require("../utils/pdfToEditablePpt");
const { wordToPdf } = require("../utils/wordToPdf");
const { convertPptToPdf } = require("../utils/pptToPdf");

const {
    logConversionSuccess,
    logConversionFailure
} = require("../utils/conversionLogger");

const qrPythonPath = path.join(
    __dirname,
    "..",
    "qr.py"
);

// =====================================================
// VIDEO CONVERTER UTILITY
// =====================================================

const {
    createOutputFolder,
    cleanupFolder
} = require("../utils/fileManager");

// =====================================================
// UNIVERSAL CONVERTER
// =====================================================

exports.convertFiles = async (req, res) => {

    let outputDir = null;
    const startTime = Date.now();

    try {

        if (!req.files || req.files.length === 0) {

            return res.status(400).json({
                success: false,
                message: "Please upload files."
            });

        }

        const outputFormat = req.body.outputFormat;

        if (!outputFormat) {

            return res.status(400).json({
                success: false,
                message: "Output format is required."
            });

        }

        // =================================================
        // IMAGE → PDF
        // =================================================

        if (
            outputFormat.toLowerCase() === "pdf"
        ) {

            const result =
                createOutputFolder();

            outputDir =
                result.outputDir;

            const outputFileName =
                "ZFileo.pdf";

            const outputPath =
                path.join(
                    outputDir,
                    outputFileName
                );

            await imageToPdf(
                req.files,
                outputPath
            );

            // =================================================
            // LOG SUCCESS
            // =================================================

            await logConversionSuccess({
                req,
                originalFilename:
                    req.files.length === 1
                        ? req.files[0].originalname
                        : `${req.files.length} image files`,
                sourceFormat:
                    "image",
                targetFormat:
                    "pdf",
                toolName:
                    "Image to PDF",
                fileSize:
                    req.files.reduce(
                        (total, file) =>
                            total + (file.size || 0),
                        0
                    ),
                processingTimeMs:
                    Date.now() - startTime
            });

            return res.status(200).json({

                success: true,

                message:
                    "Images converted to PDF successfully!",

                folderName:
                    result.folderName,

                fileName:
                    outputFileName,

                downloadUrl:
                    `/download/${result.folderName}/${outputFileName}`

            });

        }

        // =================================================
        // PDF → JPG
        // =================================================

        if (
            outputFormat.toLowerCase() === "jpg" ||
            outputFormat.toLowerCase() === "jpeg"
        ) {

            return convertPdfToImage(
                req,
                res,
                "jpg"
            );

        }

        // =================================================
        // PDF → PNG
        // =================================================

        if (
            outputFormat.toLowerCase() === "png"
        ) {

            return convertPdfToImage(
                req,
                res,
                "png"
            );

        }

        // =================================================
        // PDF → PPT
        // =================================================

        if (
            outputFormat.toLowerCase() === "ppt" ||
            outputFormat.toLowerCase() === "pptx"
        ) {

            return convertPdfToPpt(
                req,
                res
            );

        }

        // =================================================
        // UNSUPPORTED FORMAT
        // =================================================

        return res.status(400).json({

            success: false,

            message:
                `Unsupported output format: ${outputFormat}`

        });

    }

    catch (error) {

        console.error(
            "Universal Converter Error:",
            error
        );

        if (outputDir) {
            cleanupFolder(outputDir);
        }

        await logConversionFailure({
            req,
            originalFilename:
                req.files && req.files.length
                    ? (
                        req.files.length === 1
                            ? req.files[0].originalname
                            : `${req.files.length} image files`
                    )
                    : null,
            sourceFormat:
                "image",
            targetFormat:
                req.body?.outputFormat || null,
            toolName:
                "Image to PDF",
            fileSize:
                req.files
                    ? req.files.reduce(
                        (total, file) =>
                            total + (file.size || 0),
                        0
                    )
                    : 0,
            processingTimeMs:
                Date.now() - startTime,
            errorMessage:
                error.message
        });

        return res.status(500).json({

            success: false,

            message:
                "Conversion failed.",

            error:
                error.message

        });

    }

};

// =====================================================
// ZFileo - IMAGE CONVERTER CONTROLLER
// =====================================================

const {
    convertImage,
    SUPPORTED_IMAGE_FORMATS
} = require("../utils/imageConverter");

// =====================================================
// CONVERT IMAGE CONTROLLER
// =====================================================

exports.convertImageController = async (req, res) => {

    let outputDir = null;
    const startTime = Date.now();

    let outputFormat = null;

    try {

        console.log("=================================");
        console.log("IMAGE CONVERTER REQUEST");

        console.log(
            "IMAGE BODY:",
            req.body
        );

        console.log(
            "IMAGE FILE:",
            req.file
        );

        console.log("=================================");

        // =================================================
        // CHECK FILE
        // =================================================

        if (!req.file) {

            return res.status(400).json({

                success: false,

                message:
                    "Please upload an image file."

            });

        }

        // =================================================
        // GET OUTPUT FORMAT
        // =================================================

        outputFormat =
            req.body.outputFormat;

        // =================================================
        // NORMALIZE FORMAT
        // =================================================

        if (typeof outputFormat === "string") {

            outputFormat =
                outputFormat
                    .trim()
                    .toLowerCase()
                    .replace(".", "");

        }

        console.log(
            "IMAGE OUTPUT FORMAT RECEIVED:",
            outputFormat
        );

        // =================================================
        // CHECK OUTPUT FORMAT
        // =================================================

        if (!outputFormat) {

            return res.status(400).json({

                success: false,

                message:
                    "Output image format is required."

            });

        }

        // =================================================
        // CHECK SUPPORTED FORMAT
        // =================================================

        if (
            Array.isArray(SUPPORTED_IMAGE_FORMATS) &&
            !SUPPORTED_IMAGE_FORMATS.includes(
                outputFormat
            )
        ) {

            return res.status(400).json({

                success: false,

                message:
                    `Unsupported image format: ${outputFormat}`,

                supportedFormats:
                    SUPPORTED_IMAGE_FORMATS

            });

        }

        // =================================================
        // CREATE OUTPUT FOLDER
        // =================================================

        const result =
            createOutputFolder();

        outputDir =
            result.outputDir;

        console.log(
            "IMAGE OUTPUT FOLDER:",
            outputDir
        );

        // =================================================
        // ORIGINAL FILE NAME
        // =================================================

        const originalBaseName =
            path.basename(
                req.file.originalname,
                path.extname(
                    req.file.originalname
                )
            );

        // =================================================
        // OUTPUT EXTENSION
        // =================================================

        let outputExtension =
            outputFormat;

        // JPG / JPEG
        if (
            outputFormat === "jpeg"
        ) {

            outputExtension =
                "jpg";

        }

        // =================================================
        // OUTPUT FILE NAME
        // =================================================

        const outputFileName =
            `ZFileo_${originalBaseName}.${outputExtension}`;

        // =================================================
        // OUTPUT PATH
        // =================================================

        const outputPath =
            path.join(
                outputDir,
                outputFileName
            );

        // =================================================
        // DEBUG
        // =================================================

        console.log("=================================");
        console.log("IMAGE CONVERSION");

        console.log(
            "Input:",
            req.file.path
        );

        console.log(
            "Original Name:",
            req.file.originalname
        );

        console.log(
            "Output Format:",
            outputFormat
        );

        console.log(
            "Output File:",
            outputFileName
        );

        console.log(
            "Output Path:",
            outputPath
        );

        console.log("=================================");

        // =================================================
        // CONVERT IMAGE
        // =================================================

        const conversionResult =
            await convertImage(
                req.file.path,
                outputPath,
                outputFormat
            );

        console.log(
            "IMAGE CONVERSION RESULT:",
            conversionResult
        );

        // =================================================
        // CHECK OUTPUT
        // =================================================

        if (
            !fs.existsSync(
                outputPath
            )
        ) {

            throw new Error(
                "Conversion completed but output image was not created."
            );

        }

        // =================================================
        // PREVIEW URL
        // =================================================

        const previewUrl =
            `/preview/${result.folderName}/${outputFileName}`;

        // =================================================
        // DOWNLOAD URL
        // =================================================

        const downloadUrl =
            `/download/${result.folderName}/${outputFileName}`;

        // =================================================
        // LOG SUCCESS
        // =================================================

        await logConversionSuccess({

            req,

            originalFilename:
                req.file.originalname,

            sourceFormat:
                path.extname(
                    req.file.originalname
                )
                    .replace(".", "")
                    .toLowerCase(),

            targetFormat:
                outputFormat,

            toolName:
                "Image Converter",

            fileSize:
                req.file.size || 0,

            processingTimeMs:
                Date.now() - startTime

        });

        // =================================================
        // SUCCESS RESPONSE
        // =================================================

        const responseData = {

            success: true,

            message:
                "Image converted successfully!",

            folderName:
                result.folderName,

            fileName:
                outputFileName,

            previewUrl:
                previewUrl,

            downloadUrl:
                downloadUrl

        };

        console.log(
            "IMAGE SUCCESS RESPONSE:",
            responseData
        );

        return res.status(200).json(
            responseData
        );

    }

    catch (error) {

        console.error(
            "================================="
        );

        console.error(
            "IMAGE CONVERTER ERROR:"
        );

        console.error(
            error
        );

        console.error(
            "================================="
        );

        // =================================================
        // LOG FAILURE
        // =================================================

        await logConversionFailure({

            req,

            originalFilename:
                req.file?.originalname || null,

            sourceFormat:
                req.file
                    ? path.extname(
                        req.file.originalname
                    )
                        .replace(".", "")
                        .toLowerCase()
                    : null,

            targetFormat:
                outputFormat,

            toolName:
                "Image Converter",

            fileSize:
                req.file?.size || 0,

            processingTimeMs:
                Date.now() - startTime,

            errorMessage:
                error.message

        });

        // =================================================
        // CLEANUP
        // =================================================

        if (outputDir) {

            try {

                cleanupFolder(
                    outputDir
                );

            }

            catch (cleanupError) {

                console.error(
                    "Image cleanup error:",
                    cleanupError
                );

            }

        }

        // =================================================
        // ERROR RESPONSE
        // =================================================

        return res.status(500).json({

            success: false,

            message:
                "Image conversion failed.",

            error:
                error.message

        });

    }

};

// =====================================================
// ZFileo - IMAGE RESIZER CONTROLLER
// =====================================================

const {
    resizeImage,
    resizeImageByPercentage,
    resizeImageToPreset
} = require("../utils/imageResizer");

// =====================================================
// RESIZE IMAGE CONTROLLER
// =====================================================

exports.resizeImageController = async (req, res) => {

    let outputDir = null;
    const startTime = Date.now();

    let mode = null;

    try {

        console.log("=================================");
        console.log("IMAGE RESIZER REQUEST");

        console.log(
            "IMAGE BODY:",
            req.body
        );

        console.log(
            "IMAGE FILE:",
            req.file
        );

        console.log("=================================");

        // =================================================
        // CHECK FILE
        // =================================================

        if (!req.file) {

            return res.status(400).json({

                success: false,

                message:
                    "Please upload an image file."

            });

        }

        // =================================================
        // GET RESIZE MODE
        // =================================================

        mode =
            req.body.mode;

        if (typeof mode === "string") {

            mode =
                mode
                    .trim()
                    .toLowerCase();

        }

        console.log(
            "IMAGE RESIZE MODE:",
            mode
        );

        // =================================================
        // CHECK MODE
        // =================================================

        const supportedModes = [

            "pixels",
            "percentage",
            "preset"

        ];

        if (
            !supportedModes.includes(mode)
        ) {

            return res.status(400).json({

                success: false,

                message:
                    "Invalid resize mode."

            });

        }

        // =================================================
        // GET MAINTAIN ASPECT RATIO
        // =================================================

        const maintainAspect =
            String(
                req.body.maintainAspect
            ).toLowerCase() === "true";

        // =================================================
        // CREATE OUTPUT FOLDER
        // =================================================

        const result =
            createOutputFolder();

        outputDir =
            result.outputDir;

        console.log(
            "IMAGE OUTPUT FOLDER:",
            outputDir
        );

        // =================================================
        // ORIGINAL FILE NAME
        // =================================================

        const originalBaseName =
            path.basename(
                req.file.originalname,
                path.extname(
                    req.file.originalname
                )
            );

        // =================================================
        // OUTPUT FILE NAME
        // =================================================

        const outputFileName =
            `ZFileo_${originalBaseName}.jpg`;

        // =================================================
        // OUTPUT PATH
        // =================================================

        const outputPath =
            path.join(
                outputDir,
                outputFileName
            );

        // =================================================
        // RESIZE RESULT
        // =================================================

        let resizeResult;

        // =================================================
        // PIXELS MODE
        // =================================================

        if (mode === "pixels") {

            const width =
                Number(
                    req.body.width
                );

            const height =
                Number(
                    req.body.height
                );

            console.log(
                "Resize Width:",
                width
            );

            console.log(
                "Resize Height:",
                height
            );

            if (
                !Number.isFinite(width) ||
                !Number.isFinite(height) ||
                width <= 0 ||
                height <= 0
            ) {

                return res.status(400).json({

                    success: false,

                    message:
                        "Please enter valid width and height."

                });

            }

            resizeResult =
                await resizeImage(
                    req.file.path,
                    outputPath,
                    Math.round(width),
                    Math.round(height),
                    maintainAspect
                );

        }

        // =================================================
        // PERCENTAGE MODE
        // =================================================

        else if (mode === "percentage") {

            const percentage =
                Number(
                    req.body.percentage
                );

            console.log(
                "Resize Percentage:",
                percentage
            );

            if (
                !Number.isFinite(percentage) ||
                percentage <= 0 ||
                percentage > 100
            ) {

                return res.status(400).json({

                    success: false,

                    message:
                        "Please select a valid resize percentage."

                });

            }

            resizeResult =
                await resizeImageByPercentage(
                    req.file.path,
                    outputPath,
                    percentage
                );

        }

        // =================================================
        // PRESET MODE
        // =================================================

        else if (mode === "preset") {

            const presetWidth =
                Number(
                    req.body.presetWidth
                );

            const presetHeight =
                Number(
                    req.body.presetHeight
                );

            console.log(
                "Preset Width:",
                presetWidth
            );

            console.log(
                "Preset Height:",
                presetHeight
            );

            if (
                !Number.isFinite(presetWidth) ||
                !Number.isFinite(presetHeight) ||
                presetWidth <= 0 ||
                presetHeight <= 0
            ) {

                return res.status(400).json({

                    success: false,

                    message:
                        "Invalid preset dimensions."

                });

            }

            resizeResult =
                await resizeImageToPreset(
                    req.file.path,
                    outputPath,
                    Math.round(presetWidth),
                    Math.round(presetHeight),
                    maintainAspect
                );

        }

        // =================================================
        // DEBUG
        // =================================================

        console.log("=================================");
        console.log("IMAGE RESIZING");

        console.log(
            "Input:",
            req.file.path
        );

        console.log(
            "Original Name:",
            req.file.originalname
        );

        console.log(
            "Mode:",
            mode
        );

        console.log(
            "Maintain Aspect:",
            maintainAspect
        );

        console.log(
            "Output File:",
            outputFileName
        );

        console.log(
            "Output Path:",
            outputPath
        );

        console.log(
            "Resize Result:",
            resizeResult
        );

        console.log("=================================");

        // =================================================
        // CHECK OUTPUT
        // =================================================

        if (
            !fs.existsSync(
                outputPath
            )
        ) {

            throw new Error(
                "Resizing completed but output image was not created."
            );

        }

        // =================================================
        // PREVIEW URL
        // =================================================

        const previewUrl =
            `/preview/${result.folderName}/${outputFileName}`;

        // =================================================
        // DOWNLOAD URL
        // =================================================

        const downloadUrl =
            `/download/${result.folderName}/${outputFileName}`;

        // =================================================
        // LOG SUCCESS
        // =================================================

        await logConversionSuccess({

            req,

            originalFilename:
                req.file.originalname,

            sourceFormat:
                path.extname(
                    req.file.originalname
                )
                    .replace(".", "")
                    .toLowerCase(),

            targetFormat:
                "jpg",

            toolName:
                "Image Resizer",

            fileSize:
                req.file.size || 0,

            processingTimeMs:
                Date.now() - startTime

        });

        // =================================================
        // SUCCESS RESPONSE
        // =================================================

        const responseData = {

            success: true,

            message:
                "Image resized successfully!",

            folderName:
                result.folderName,

            fileName:
                outputFileName,

            previewUrl:
                previewUrl,

            downloadUrl:
                downloadUrl,

            width:
                resizeResult.width,

            height:
                resizeResult.height

        };

        console.log(
            "IMAGE RESIZER SUCCESS RESPONSE:",
            responseData
        );

        return res.status(200).json(
            responseData
        );

    }

    catch (error) {

        console.error(
            "================================="
        );

        console.error(
            "IMAGE RESIZER ERROR:"
        );

        console.error(
            error
        );

        console.error(
            "================================="
        );

        // =================================================
        // LOG FAILURE
        // =================================================

        await logConversionFailure({

            req,

            originalFilename:
                req.file?.originalname || null,

            sourceFormat:
                req.file
                    ? path.extname(
                        req.file.originalname
                    )
                        .replace(".", "")
                        .toLowerCase()
                    : null,

            targetFormat:
                "jpg",

            toolName:
                "Image Resizer",

            fileSize:
                req.file?.size || 0,

            processingTimeMs:
                Date.now() - startTime,

            errorMessage:
                error.message

        });

        // =================================================
        // CLEANUP
        // =================================================

        if (outputDir) {

            try {

                cleanupFolder(
                    outputDir
                );

            }

            catch (cleanupError) {

                console.error(
                    "Image resize cleanup error:",
                    cleanupError
                );

            }

        }

        // =================================================
        // ERROR RESPONSE
        // =================================================

        return res.status(500).json({

            success: false,

            message:
                "Image resizing failed.",

            error:
                error.message

        });

    }

};

// =====================================================
// PDF → JPG
// =====================================================

exports.pdfToJpg = async (req, res) => {

    return convertPdfToImage(
        req,
        res,
        "jpg"
    );

};

// =====================================================
// PDF → PNG
// =====================================================

exports.pdfToPng = async (req, res) => {

    return convertPdfToImage(
        req,
        res,
        "png"
    );

};

// =====================================================
// PDF → PPT
// =====================================================

exports.pdfToPpt = async (req, res) => {

    return convertPdfToPpt(
        req,
        res
    );

};

// =====================================================
// COMMON PDF → PPT FUNCTION
// =====================================================

async function convertPdfToPpt(
    req,
    res
) {

    let outputDir = null;
    const startTime = Date.now();

    try {

        if (!req.file) {

            return res.status(400).json({

                success: false,

                message:
                    "Please upload a PDF file."

            });

        }

        const isPDF =
            req.file.mimetype === "application/pdf" ||
            req.file.originalname
                .toLowerCase()
                .endsWith(".pdf");

        if (!isPDF) {

            return res.status(400).json({

                success: false,

                message:
                    "Please upload a PDF file."

            });

        }

        const result =
            createOutputFolder();

        outputDir =
            result.outputDir;

        const originalBaseName =
            path.basename(
                req.file.originalname,
                path.extname(req.file.originalname)
            );

        const outputFileName =
            `ZFileo_${originalBaseName}.pptx`;

        const outputPath =
            path.join(
                outputDir,
                outputFileName
            );

        await pdfToEditablePpt(
            req.file.path,
            outputPath
        );

        if (!fs.existsSync(outputPath)) {

            throw new Error(
                "PowerPoint file was not generated."
            );

        }

        const previewUrl =
            `/preview/${result.folderName}/${outputFileName}`;

        const downloadUrl =
            `/download/${result.folderName}/${outputFileName}`;

        // =================================================
        // LOG SUCCESS
        // =================================================

        await logConversionSuccess({

            req,

            originalFilename:
                req.file.originalname,

            sourceFormat:
                "pdf",

            targetFormat:
                "pptx",

            toolName:
                "PDF to PowerPoint",

            fileSize:
                req.file.size || 0,

            processingTimeMs:
                Date.now() - startTime

        });

        return res.status(200).json({

            success: true,

            message:
                "PDF converted to PowerPoint successfully!",

            folderName:
                result.folderName,

            fileName:
                outputFileName,

            previewUrl:
                previewUrl,

            downloadUrl:
                downloadUrl

        });

    }

    catch (error) {

        console.error(
            "PDF to PPT Error:",
            error
        );

        // =================================================
        // LOG FAILURE
        // =================================================

        await logConversionFailure({

            req,

            originalFilename:
                req.file?.originalname || null,

            sourceFormat:
                "pdf",

            targetFormat:
                "pptx",

            toolName:
                "PDF to PowerPoint",

            fileSize:
                req.file?.size || 0,

            processingTimeMs:
                Date.now() - startTime,

            errorMessage:
                error.message

        });

        if (outputDir) {

            cleanupFolder(
                outputDir
            );

        }

        return res.status(500).json({

            success: false,

            message:
                "PDF to PPT conversion failed.",

            error:
                error.message

        });

    }

};

// =====================================================
// PPT → PDF
// =====================================================

exports.pptToPdf = async (req, res) => {

    let outputDir = null;
    const startTime = Date.now();

    try {

        if (!req.file) {

            return res.status(400).json({

                success: false,

                message:
                    "Please upload a PowerPoint file."

            });

        }

        const fileName =
            req.file.originalname.toLowerCase();

        const isPPT =
            req.file.mimetype ===
                "application/vnd.ms-powerpoint" ||

            req.file.mimetype ===
                "application/vnd.openxmlformats-officedocument.presentationml.presentation" ||

            fileName.endsWith(".ppt") ||

            fileName.endsWith(".pptx");

        if (!isPPT) {

            return res.status(400).json({

                success: false,

                message:
                    "Please upload a PPT or PPTX file."

            });

        }

        const result =
            createOutputFolder();

        outputDir =
            result.outputDir;

        const outputPath =
    await convertPptToPdf(
        req.file.path,
        outputDir,
        req.file.originalname
    );

        if (!fs.existsSync(outputPath)) {

            throw new Error(
                "PDF file was not generated."
            );

        }

        const outputFileName =
            path.basename(
                outputPath
            );

        const previewUrl =
            `/preview/${result.folderName}/${outputFileName}`;

        const downloadUrl =
            `/download/${result.folderName}/${outputFileName}`;

        // =================================================
        // LOG SUCCESS
        // =================================================

        await logConversionSuccess({

            req,

            originalFilename:
                req.file.originalname,

            sourceFormat:
                path.extname(
                    req.file.originalname
                )
                    .replace(".", "")
                    .toLowerCase(),

            targetFormat:
                "pdf",

            toolName:
                "PowerPoint to PDF",

            fileSize:
                req.file.size || 0,

            processingTimeMs:
                Date.now() - startTime

        });

        return res.status(200).json({

            success: true,

            message:
                "PowerPoint converted to PDF successfully!",

            folderName:
                result.folderName,

            fileName:
                outputFileName,

            previewUrl:
                previewUrl,

            downloadUrl:
                downloadUrl

        });

    }

    catch (error) {

        console.error(
            "PPT to PDF Error:",
            error
        );

        // =================================================
        // LOG FAILURE
        // =================================================

        await logConversionFailure({

            req,

            originalFilename:
                req.file?.originalname || null,

            sourceFormat:
                req.file
                    ? path.extname(
                        req.file.originalname
                    )
                        .replace(".", "")
                        .toLowerCase()
                    : null,

            targetFormat:
                "pdf",

            toolName:
                "PowerPoint to PDF",

            fileSize:
                req.file?.size || 0,

            processingTimeMs:
                Date.now() - startTime,

            errorMessage:
                error.message

        });

        if (outputDir) {

            cleanupFolder(
                outputDir
            );

        }

        return res.status(500).json({

            success: false,

            message:
                "PPT to PDF conversion failed.",

            error:
                error.message

        });

    }

};

// =====================================================
// COMMON PDF → IMAGE FUNCTION
// =====================================================

async function convertPdfToImage(
    req,
    res,
    format
) {

    let outputDir = null;
    const startTime = Date.now();

    try {

        if (!req.file) {

            return res.status(400).json({

                success: false,

                message:
                    "Please upload a PDF file."

            });

        }

        const isPDF =
            req.file.mimetype === "application/pdf" ||
            req.file.originalname
                .toLowerCase()
                .endsWith(".pdf");

        if (!isPDF) {

            return res.status(400).json({

                success: false,

                message:
                    "Please upload a PDF file."

            });

        }

        const result =
            createOutputFolder();

        outputDir =
            result.outputDir;

        const outputFiles =
            await pdfToImage(
                req.file.path,
                outputDir,
                format
            );

        if (
            !outputFiles ||
            !Array.isArray(outputFiles) ||
            outputFiles.length === 0
        ) {

            throw new Error(
                "No converted images were generated."
            );

        }

        const files =
            outputFiles.map(
                (file, index) => {

                    const fileName =
                        file.fileName;

                    const downloadUrl =
                        `/download/${result.folderName}/${fileName}`;

                    const previewUrl =
                        `/preview/${result.folderName}/${fileName}`;

                    return {

                        fileName:
                            fileName,

                        page:
                            file.page ||
                            index + 1,

                        format:
                            format,

                        previewUrl:
                            previewUrl,

                        downloadUrl:
                            downloadUrl

                    };

                }
            );

        const downloadUrls =
            files.map(
                file => {

                    return file.downloadUrl;

                }
            );

        const mainFileName =
            `ZFileo.${format}`;

        // =================================================
        // LOG SUCCESS
        // =================================================

        await logConversionSuccess({

            req,

            originalFilename:
                req.file.originalname,

            sourceFormat:
                "pdf",

            targetFormat:
                format,

            toolName:
                `PDF to ${format.toUpperCase()}`,

            fileSize:
                req.file.size || 0,

            processingTimeMs:
                Date.now() - startTime

        });

        return res.status(200).json({

            success: true,

            message:
                `PDF converted to ${format.toUpperCase()} successfully!`,

            folderName:
                result.folderName,

            fileName:
                mainFileName,

            downloadUrls:
                downloadUrls,

            files:
                files

        });

    }

    catch (error) {

        console.error(
            `PDF to ${format.toUpperCase()} Error:`,
            error
        );

        // =================================================
        // LOG FAILURE
        // =================================================

        await logConversionFailure({

            req,

            originalFilename:
                req.file?.originalname || null,

            sourceFormat:
                "pdf",

            targetFormat:
                format,

            toolName:
                `PDF to ${format.toUpperCase()}`,

            fileSize:
                req.file?.size || 0,

            processingTimeMs:
                Date.now() - startTime,

            errorMessage:
                error.message

        });

        if (outputDir) {

            cleanupFolder(
                outputDir
            );

        }

        return res.status(500).json({

            success: false,

            message:
                `PDF to ${format.toUpperCase()} conversion failed.`,

            error:
                error.message

        });

    }

};

// =====================================================
// PDF TO WORD
// =====================================================

const pdfToWord =
    require("../utils/pdfToWord");

exports.pdfToWord = async (req, res) => {

    let outputDir = null;
    const startTime = Date.now();

    try {

        if (!req.file) {

            return res.status(400).json({

                success: false,

                message:
                    "Please upload a PDF file."

            });

        }

        const isPDF =
            req.file.mimetype === "application/pdf" ||
            req.file.originalname
                .toLowerCase()
                .endsWith(".pdf");

        if (!isPDF) {

            return res.status(400).json({

                success: false,

                message:
                    "Please upload a PDF file."

            });

        }

        const result =
            createOutputFolder();

        outputDir =
            result.outputDir;

        const originalBaseName =
            path.basename(
                req.file.originalname,
                path.extname(
                    req.file.originalname
                )
            );

        const outputFileName =
            `ZFileo_${originalBaseName}.docx`;

        const outputPath =
            path.join(
                outputDir,
                outputFileName
            );

        await pdfToWord(
            req.file.path,
            outputPath
        );

        if (!fs.existsSync(outputPath)) {

            throw new Error(
                "Word document was not generated."
            );

        }

        const previewUrl =
            `/preview/${result.folderName}/${outputFileName}`;

        const downloadUrl =
            `/download/${result.folderName}/${outputFileName}`;

        // =================================================
        // LOG SUCCESS
        // =================================================

        await logConversionSuccess({

            req,

            originalFilename:
                req.file.originalname,

            sourceFormat:
                "pdf",

            targetFormat:
                "docx",

            toolName:
                "PDF to Word",

            fileSize:
                req.file.size || 0,

            processingTimeMs:
                Date.now() - startTime

        });

        return res.status(200).json({

            success: true,

            message:
                "PDF converted to Word successfully!",

            folderName:
                result.folderName,

            fileName:
                outputFileName,

            previewUrl:
                previewUrl,

            downloadUrl:
                downloadUrl

        });

    }

    catch (error) {

        console.error(
            "PDF to Word Error:",
            error
        );

        // =================================================
        // LOG FAILURE
        // =================================================

        await logConversionFailure({

            req,

            originalFilename:
                req.file?.originalname || null,

            sourceFormat:
                "pdf",

            targetFormat:
                "docx",

            toolName:
                "PDF to Word",

            fileSize:
                req.file?.size || 0,

            processingTimeMs:
                Date.now() - startTime,

            errorMessage:
                error.message

        });

        if (outputDir) {

            cleanupFolder(
                outputDir
            );

        }

        return res.status(500).json({

            success: false,

            message:
                "PDF to Word conversion failed.",

            error:
                error.message

        });

    }

};

// =====================================================
// WORD TO PDF
// =====================================================

exports.convertWordToPdf = async (req, res) => {

    let outputDir = null;
    const startTime = Date.now();

    try {

        if (!req.file) {

            return res.status(400).json({

                success: false,

                message:
                    "Please upload a Word file."

            });

        }

        const originalFileName =
            req.file.originalname;

        const extension =
            path.extname(
                originalFileName
            ).toLowerCase();

        if (
            extension !== ".doc" &&
            extension !== ".docx"
        ) {

            return res.status(400).json({

                success: false,

                message:
                    "Please upload a Word file (.doc or .docx)."

            });

        }

        const result =
            createOutputFolder();

        outputDir =
            result.outputDir;

        const outputPath =
            await wordToPdf(
                req.file.path,
                outputDir
            );

        if (
            !fs.existsSync(
                outputPath
            )
        ) {

            throw new Error(
                "PDF file was not generated."
            );

        }

        const fileName =
            path.basename(
                outputPath
            );

        const previewUrl =
            `/preview/${result.folderName}/${fileName}`;

        const downloadUrl =
            `/download/${result.folderName}/${fileName}`;

        // =================================================
        // LOG SUCCESS
        // =================================================

        await logConversionSuccess({

            req,

            originalFilename:
                req.file.originalname,

            sourceFormat:
                extension.replace(".", ""),

            targetFormat:
                "pdf",

            toolName:
                "Word to PDF",

            fileSize:
                req.file.size || 0,

            processingTimeMs:
                Date.now() - startTime

        });

        return res.status(200).json({

            success: true,

            message:
                "Word converted to PDF successfully!",

            folderName:
                result.folderName,

            fileName:
                fileName,

            previewUrl:
                previewUrl,

            downloadUrl:
                downloadUrl

        });

    }

    catch (error) {

        console.error(
            "Word to PDF Error:",
            error
        );

        // =================================================
        // LOG FAILURE
        // =================================================

        await logConversionFailure({

            req,

            originalFilename:
                req.file?.originalname || null,

            sourceFormat:
                req.file
                    ? path.extname(
                        req.file.originalname
                    )
                        .replace(".", "")
                        .toLowerCase()
                    : null,

            targetFormat:
                "pdf",

            toolName:
                "Word to PDF",

            fileSize:
                req.file?.size || 0,

            processingTimeMs:
                Date.now() - startTime,

            errorMessage:
                error.message

        });

        if (outputDir) {

            cleanupFolder(
                outputDir
            );

        }

        return res.status(500).json({

            success: false,

            message:
                "Word to PDF conversion failed.",

            error:
                error.message

        });

    }

};

// =====================================================
// VIDEO CONVERTER
// =====================================================

const {
    convertVideo,
    SUPPORTED_FORMATS
} = require("../utils/videoConverter");

exports.convertVideoController = async (req, res) => {

    let outputDir = null;
    const startTime = Date.now();

    let outputFormat = null;

    try {

        console.log("=================================");
        console.log("VIDEO CONVERTER REQUEST");

        console.log(
            "VIDEO BODY:",
            req.body
        );

        console.log(
            "VIDEO FILE:",
            req.file
        );

        console.log("=================================");

        // =================================================
        // CHECK FILE
        // =================================================

        if (!req.file) {

            return res.status(400).json({

                success: false,

                message:
                    "Please upload a video file."

            });

        }

        // =================================================
        // GET OUTPUT FORMAT
        // =================================================

        outputFormat =
            req.body.outputFormat;

        // =================================================
        // NORMALIZE FORMAT
        // =================================================

        if (typeof outputFormat === "string") {

            outputFormat =
                outputFormat
                    .trim()
                    .toLowerCase()
                    .replace(".", "");

        }

        console.log(
            "VIDEO OUTPUT FORMAT RECEIVED:",
            outputFormat
        );

        // =================================================
        // CHECK OUTPUT FORMAT
        // =================================================

        if (!outputFormat) {

            return res.status(400).json({

                success: false,

                message:
                    "Output video format is required."

            });

        }

        // =================================================
        // CHECK SUPPORTED FORMAT
        // =================================================

        if (
            Array.isArray(SUPPORTED_FORMATS) &&
            !SUPPORTED_FORMATS.includes(
                outputFormat
            )
        ) {

            return res.status(400).json({

                success: false,

                message:
                    `Unsupported video format: ${outputFormat}`,

                supportedFormats:
                    SUPPORTED_FORMATS

            });

        }

        // =================================================
        // CREATE OUTPUT FOLDER
        // =================================================

        const result =
            createOutputFolder();

        outputDir =
            result.outputDir;

        // =================================================
        // ORIGINAL FILE NAME
        // =================================================

        const originalBaseName =
            path.basename(
                req.file.originalname,
                path.extname(
                    req.file.originalname
                )
            );

        // =================================================
        // OUTPUT FILE NAME
        // =================================================

        const outputFileName =
            `ZFileo_${originalBaseName}.${outputFormat}`;

        // =================================================
        // OUTPUT PATH
        // =================================================

        const outputPath =
            path.join(
                outputDir,
                outputFileName
            );

        // =================================================
        // DEBUG
        // =================================================

        console.log("=================================");
        console.log("VIDEO CONVERSION");

        console.log(
            "Input:",
            req.file.path
        );

        console.log(
            "Original Name:",
            req.file.originalname
        );

        console.log(
            "Output Format:",
            outputFormat
        );

        console.log(
            "Output:",
            outputPath
        );

        console.log("=================================");

        // =================================================
        // CONVERT VIDEO
        // =================================================

        await convertVideo(
            req.file.path,
            outputPath,
            outputFormat
        );

        // =================================================
        // CHECK OUTPUT
        // =================================================

        if (
            !fs.existsSync(
                outputPath
            )
        ) {

            throw new Error(
                "Converted video was not generated."
            );

        }

        // =================================================
        // PREVIEW URL
        // =================================================

        const previewUrl =
            `/preview/${result.folderName}/${outputFileName}`;

        // =================================================
        // DOWNLOAD URL
        // =================================================

        const downloadUrl =
            `/download/${result.folderName}/${outputFileName}`;

        // =================================================
        // LOG SUCCESS
        // =================================================

        await logConversionSuccess({

            req,

            originalFilename:
                req.file.originalname,

            sourceFormat:
                path.extname(
                    req.file.originalname
                )
                    .replace(".", "")
                    .toLowerCase(),

            targetFormat:
                outputFormat,

            toolName:
                "Video Converter",

            fileSize:
                req.file.size || 0,

            processingTimeMs:
                Date.now() - startTime

        });

        // =================================================
        // SUCCESS RESPONSE
        // =================================================

        return res.status(200).json({

            success: true,

            message:
                "Video converted successfully!",

            folderName:
                result.folderName,

            fileName:
                outputFileName,

            previewUrl:
                previewUrl,

            downloadUrl:
                downloadUrl

        });

    }

    catch (error) {

        console.error(
            "================================="
        );

        console.error(
            "VIDEO CONVERTER ERROR:",
            error
        );

        console.error(
            "================================="
        );

        // =================================================
        // LOG FAILURE
        // =================================================

        await logConversionFailure({

            req,

            originalFilename:
                req.file?.originalname || null,

            sourceFormat:
                req.file
                    ? path.extname(
                        req.file.originalname
                    )
                        .replace(".", "")
                        .toLowerCase()
                    : null,

            targetFormat:
                outputFormat,

            toolName:
                "Video Converter",

            fileSize:
                req.file?.size || 0,

            processingTimeMs:
                Date.now() - startTime,

            errorMessage:
                error.message

        });

        // =================================================
        // CLEANUP
        // =================================================

        if (outputDir) {

            cleanupFolder(
                outputDir
            );

        }

        // =================================================
        // ERROR RESPONSE
        // =================================================

        return res.status(500).json({

            success: false,

            message:
                "Video conversion failed.",

            error:
                error.message

        });

    }

};

// =====================================================
// AUDIO CONVERTER
// =====================================================

const {
    convertAudio,
    SUPPORTED_AUDIO_FORMATS
} = require("../utils/audioConverter");

// =====================================================
// AUDIO CONVERTER CONTROLLER
// =====================================================

exports.convertAudioController = async (req, res) => {

    let outputFolders = [];
    const startTime = Date.now();

    let outputFormat = null;
    let currentFile = null;

    try {

        // =================================================
        // DEBUG
        // =================================================

        console.log("=================================");
        console.log("AUDIO CONVERTER REQUEST");
        console.log("AUDIO BODY:", req.body);
        console.log("AUDIO FILES:", req.files);
        console.log(
            "AUDIO FILE COUNT:",
            req.files ? req.files.length : 0
        );
        console.log("=================================");

        // =================================================
        // CHECK FILES
        // =================================================

        if (
            !req.files ||
            !Array.isArray(req.files) ||
            req.files.length === 0
        ) {

            return res.status(400).json({

                success: false,

                message:
                    "Please upload at least one audio file."

            });

        }

        // =================================================
        // GET OUTPUT FORMAT
        // =================================================

        outputFormat =
            req.body.outputFormat;

        // =================================================
        // NORMALIZE FORMAT
        // =================================================

        if (typeof outputFormat === "string") {

            outputFormat =
                outputFormat
                    .trim()
                    .toLowerCase()
                    .replace(".", "");

        }

        console.log(
            "AUDIO OUTPUT FORMAT RECEIVED:",
            outputFormat
        );

        // =================================================
        // CHECK OUTPUT FORMAT
        // =================================================

        if (!outputFormat) {

            return res.status(400).json({

                success: false,

                message:
                    "Output audio format is required."

            });

        }

        // =================================================
        // CHECK SUPPORTED FORMAT
        // =================================================

        if (
            Array.isArray(SUPPORTED_AUDIO_FORMATS) &&
            !SUPPORTED_AUDIO_FORMATS.includes(
                outputFormat
            )
        ) {

            return res.status(400).json({

                success: false,

                message:
                    `Unsupported audio format: ${outputFormat}`,

                supportedFormats:
                    SUPPORTED_AUDIO_FORMATS

            });

        }

        // =================================================
        // CONVERT ALL AUDIO FILES
        // =================================================

        const convertedFiles = [];

        for (
            let i = 0;
            i < req.files.length;
            i++
        ) {

            const file =
                req.files[i];

            currentFile =
                file;

            console.log("=================================");
            console.log(
                `AUDIO FILE ${i + 1}/${req.files.length}`
            );
            console.log(
                "Original Name:",
                file.originalname
            );
            console.log(
                "Input Path:",
                file.path
            );
            console.log(
                "Output Format:",
                outputFormat
            );
            console.log("=================================");

            // =================================================
            // CREATE OUTPUT FOLDER
            // =================================================

            const result =
                createOutputFolder();

            outputFolders.push(
                result.outputDir
            );

            // =================================================
            // ORIGINAL FILE NAME
            // =================================================

            const originalBaseName =
                path.basename(
                    file.originalname,
                    path.extname(
                        file.originalname
                    )
                );

            // =================================================
            // OUTPUT FILE NAME
            // =================================================

            const outputFileName =
                `ZFileo_${originalBaseName}.${outputFormat}`;

            // =================================================
            // OUTPUT PATH
            // =================================================

            const outputPath =
                path.join(
                    result.outputDir,
                    outputFileName
                );

            // =================================================
            // CONVERT AUDIO
            // =================================================

            await convertAudio(
                file.path,
                outputPath,
                outputFormat
            );

            // =================================================
            // CHECK OUTPUT
            // =================================================

            if (
                !fs.existsSync(
                    outputPath
                )
            ) {

                throw new Error(
                    `Converted audio was not generated for ${file.originalname}.`
                );

            }

            // =================================================
            // LOG SUCCESS FOR THIS FILE
            // =================================================

            await logConversionSuccess({

                req,

                originalFilename:
                    file.originalname,

                sourceFormat:
                    path.extname(
                        file.originalname
                    )
                        .replace(".", "")
                        .toLowerCase(),

                targetFormat:
                    outputFormat,

                toolName:
                    "Audio Converter",

                fileSize:
                    file.size || 0,

                processingTimeMs:
                    Date.now() - startTime

            });

            // =================================================
            // PREVIEW URL
            // =================================================

            const previewUrl =
                `/preview/${result.folderName}/${outputFileName}`;

            // =================================================
            // DOWNLOAD URL
            // =================================================

            const downloadUrl =
                `/download/${result.folderName}/${outputFileName}`;

            // =================================================
            // SAVE RESULT
            // =================================================

            convertedFiles.push({

                folderName:
                    result.folderName,

                fileName:
                    outputFileName,

                previewUrl:
                    previewUrl,

                downloadUrl:
                    downloadUrl

            });

            console.log(
                "Audio conversion completed:",
                outputFileName
            );

        }

        // =================================================
        // SUCCESS RESPONSE
        // =================================================

        console.log("=================================");
        console.log(
            "ALL AUDIO FILES CONVERTED SUCCESSFULLY!"
        );
        console.log(
            "TOTAL FILES:",
            convertedFiles.length
        );
        console.log("=================================");

        return res.status(200).json({

            success: true,

            message:
                `${convertedFiles.length} audio file${convertedFiles.length > 1 ? "s" : ""} converted successfully!`,

            outputFormat:
                outputFormat,

            files:
                convertedFiles

        });

    }

    catch (error) {

        console.error(
            "================================="
        );

        console.error(
            "AUDIO CONVERTER ERROR:",
            error
        );

        console.error(
            "================================="
        );

        // =================================================
        // LOG FAILURE FOR CURRENT FILE
        // =================================================

        await logConversionFailure({

            req,

            originalFilename:
                currentFile?.originalname || null,

            sourceFormat:
                currentFile
                    ? path.extname(
                        currentFile.originalname
                    )
                        .replace(".", "")
                        .toLowerCase()
                    : null,

            targetFormat:
                outputFormat,

            toolName:
                "Audio Converter",

            fileSize:
                currentFile?.size || 0,

            processingTimeMs:
                Date.now() - startTime,

            errorMessage:
                error.message

        });

        // =================================================
        // CLEANUP OUTPUT FOLDERS
        // =================================================

        if (
            Array.isArray(outputFolders)
        ) {

            for (
                const folder of outputFolders
            ) {

                try {

                    cleanupFolder(
                        folder
                    );

                }

                catch (cleanupError) {

                    console.error(
                        "Audio output cleanup error:",
                        cleanupError
                    );

                }

            }

        }

        // =================================================
        // ERROR RESPONSE
        // =================================================

        return res.status(500).json({

            success: false,

            message:
                "Audio conversion failed.",

            error:
                error.message

        });

    }

};

// =====================================================
// QR CODE GENERATOR
// =====================================================

exports.generateQR = async (req, res) => {

    const startTime = Date.now();

    try {

        const { text } = req.body;

        // ---------------------------------------------
        // VALIDATE TEXT
        // ---------------------------------------------

        if (!text || !text.trim()) {

            return res.status(400).json({
                success: false,
                message: "QR text is required"
            });

        }

        // ---------------------------------------------
        // CREATE UNIQUE ID
        // ---------------------------------------------

        const qrId =
            `qr_${Date.now()}_${Math.random()
                .toString(36)
                .substring(2, 8)}`;

        // ---------------------------------------------
        // QR DATA FOLDER
        // ---------------------------------------------

        const qrDataFolder =
            path.join(
                __dirname,
                "..",
                "temp",
                "qr-data"
            );

        fs.mkdirSync(
            qrDataFolder,
            {
                recursive: true
            }
        );

        // ---------------------------------------------
        // SAVE ORIGINAL TEXT
        // ---------------------------------------------

        const textFile =
            path.join(
                qrDataFolder,
                `${qrId}.json`
            );

        fs.writeFileSync(
    textFile,
    JSON.stringify({
        text: text,
        createdAt: Date.now()
    }),
    "utf8"
);

        // ---------------------------------------------
        // QR OUTPUT FOLDER
        // ---------------------------------------------

        const folderName =
            `qr_${Date.now()}`;

        const outputFolder =
            path.join(
                __dirname,
                "..",
                "temp",
                folderName
            );

        fs.mkdirSync(
            outputFolder,
            {
                recursive: true
            }
        );

        // ---------------------------------------------
        // OUTPUT FILE
        // ---------------------------------------------

        const outputFile =
            path.join(
                outputFolder,
                "ZFileo-QR.png"
            );

        // ---------------------------------------------
        // QR.PY PATH
        // ---------------------------------------------

        const qrPythonPath =
            path.join(
                __dirname,
                "..",
                "qr.py"
            );

        // =================================================
        // CHECK INPUT TYPE
        // =================================================

        const isOnlyUrl =
            /^https?:\/\/[^\s]+$/i.test(
                text.trim()
            );

        // ---------------------------------------------
        // QR DATA
        // ---------------------------------------------

        let qrData;

        if (isOnlyUrl) {

            qrData =
                text.trim();

        } else {

            qrData =
                `${req.protocol}://${req.get("host")}/qr/view/${qrId}`;

        }

        console.log(
            "QR DATA:",
            qrData
        );

        // ---------------------------------------------
        // START PYTHON
        // ---------------------------------------------
const pythonCommand =
    process.platform === "win32"
        ? "py"
        : "python3";

const qrProcess =
    spawn(
        pythonCommand,
        [
            qrPythonPath,
            outputFile
        ]
    );

        let pythonOutput = "";
        let pythonError = "";

        // ---------------------------------------------
        // SEND QR DATA TO PYTHON
        // ---------------------------------------------

        qrProcess.stdin.write(
            qrData
        );

        qrProcess.stdin.end();

        // ---------------------------------------------
        // PYTHON OUTPUT
        // ---------------------------------------------

        qrProcess.stdout.on(
            "data",
            (data) => {

                pythonOutput +=
                    data.toString();

            }
        );

        // ---------------------------------------------
        // PYTHON ERROR
        // ---------------------------------------------

        qrProcess.stderr.on(
            "data",
            (data) => {

                pythonError +=
                    data.toString();

            }
        );

        // ---------------------------------------------
        // PYTHON PROCESS ERROR
        // ---------------------------------------------

        qrProcess.on(
            "error",
            async (error) => {

                console.error(
                    "QR PYTHON PROCESS ERROR:",
                    error
                );

                await logConversionFailure({

                    req,

                    originalFilename:
                        "QR Code",

                    sourceFormat:
                        "text",

                    targetFormat:
                        "png",

                    toolName:
                        "QR Code Generator",

                    fileSize:
                        0,

                    processingTimeMs:
                        Date.now() - startTime,

                    errorMessage:
                        error.message ||
                        "Unable to start QR generator."

                });

                return res.status(500).json({
                    success: false,
                    message:
                        error.message ||
                        "Unable to start QR generator."
                });

            }
        );

        // ---------------------------------------------
        // PYTHON FINISHED
        // ---------------------------------------------

        qrProcess.on(
            "close",
            async (code) => {

                console.log(
                    "QR Python Output:",
                    pythonOutput
                );

                // -------------------------------------
                // PYTHON ERROR
                // -------------------------------------

                if (code !== 0) {

                    console.error(
                        "QR Python Error:",
                        pythonError
                    );

                    await logConversionFailure({

                        req,

                        originalFilename:
                            "QR Code",

                        sourceFormat:
                            "text",

                        targetFormat:
                            "png",

                        toolName:
                            "QR Code Generator",

                        fileSize:
                            0,

                        processingTimeMs:
                            Date.now() - startTime,

                        errorMessage:
                            pythonError ||
                            "QR generation failed."

                    });

                    return res.status(500).json({
                        success: false,
                        message:
                            pythonError ||
                            "QR generation failed."
                    });

                }

                // -------------------------------------
                // CHECK QR FILE
                // -------------------------------------

                if (
                    !fs.existsSync(
                        outputFile
                    )
                ) {

                    await logConversionFailure({

                        req,

                        originalFilename:
                            "QR Code",

                        sourceFormat:
                            "text",

                        targetFormat:
                            "png",

                        toolName:
                            "QR Code Generator",

                        fileSize:
                            0,

                        processingTimeMs:
                            Date.now() - startTime,

                        errorMessage:
                            "QR file was not created."

                    });

                    return res.status(500).json({
                        success: false,
                        message:
                            "QR file was not created."
                    });

                }

                // -------------------------------------
                // PREVIEW URL
                // -------------------------------------

                const previewUrl =
                    `/preview/${folderName}/ZFileo-QR.png`;

                // -------------------------------------
                // DOWNLOAD URL
                // -------------------------------------

                const downloadUrl =
                    `/download/${folderName}/ZFileo-QR.png`;

                // -------------------------------------
                // LOG SUCCESS
                // -------------------------------------

                let qrFileSize = 0;

                try {

                    qrFileSize =
                        fs.statSync(
                            outputFile
                        ).size;

                }

                catch {

                    qrFileSize = 0;

                }

                await logConversionSuccess({

                    req,

                    originalFilename:
                        "QR Code",

                    sourceFormat:
                        "text",

                    targetFormat:
                        "png",

                    toolName:
                        "QR Code Generator",

                    fileSize:
                        qrFileSize,

                    processingTimeMs:
                        Date.now() - startTime

                });

                // -------------------------------------
                // SUCCESS RESPONSE
                // -------------------------------------

                return res.json({

                    success: true,

                    fileName:
                        "ZFileo-QR.png",

                    folderName:
                        folderName,

                    previewUrl:
                        previewUrl,

                    downloadUrl:
                        downloadUrl,

                    qr:
                        previewUrl,

                    viewerUrl:
                        isOnlyUrl
                            ? null
                            : qrData

                });

            }
        );

    }

    catch (error) {

        console.error(
            "QR Controller Error:",
            error
        );

        await logConversionFailure({

            req,

            originalFilename:
                "QR Code",

            sourceFormat:
                "text",

            targetFormat:
                "png",

            toolName:
                "QR Code Generator",

            fileSize:
                0,

            processingTimeMs:
                Date.now() - startTime,

            errorMessage:
                error.message ||
                "QR generation failed."

        });

        return res.status(500).json({
            success: false,
            message:
                error.message ||
                "QR generation failed."
        });

    }

};

// =====================================================
// QR TEXT VIEWER API
// =====================================================

exports.getQRText = async (req, res) => {

    try {

        const { id } =
            req.params;

        // ---------------------------------------------
        // VALIDATE ID
        // ---------------------------------------------

        if (!id) {

            return res.status(400).json({
                success: false,
                message:
                    "QR ID is required"
            });

        }

        // ---------------------------------------------
        // TEXT FILE PATH
        // ---------------------------------------------

        const textFile =
            path.join(
                __dirname,
                "..",
                "temp",
                "qr-data",
                `${id}.json`
            );

        // ---------------------------------------------
        // CHECK FILE
        // ---------------------------------------------

        if (!fs.existsSync(textFile)) {

            return res.status(404).json({
                success: false,
                message:
                    "QR text not found or expired."
            });

        }

        // ---------------------------------------------
        // READ TEXT
        // ---------------------------------------------

        const data =
            JSON.parse(
                fs.readFileSync(
                    textFile,
                    "utf8"
                )
            );

        // ---------------------------------------------
        // RESPONSE
        // ---------------------------------------------

        return res.json({

            success: true,

            text:
                data.text

        });

    }

    catch (error) {

        console.error(
            "QR VIEWER ERROR:",
            error
        );

        return res.status(500).json({
            success: false,
            message:
                "Unable to load QR text."
        });

    }

};

// =====================================================
// VIDEO TO AUDIO
// =====================================================

const {
    createJobFolder
} = require("../utils/fileManager");

const {
    convertVideoToAudio
} = require("../utils/videoToAudio");

// =====================================================
// VIDEO TO AUDIO
// =====================================================

exports.videoToAudio = async (req, res) => {

    let outputPath = null;
    let folderName = null;
    const startTime = Date.now();

    try {

        console.log("=================================");
        console.log("VIDEO TO AUDIO REQUEST");
        console.log("=================================");

        // =================================================
        // INPUT FILE
        // =================================================

        const uploadedFile = req.file;

        // =================================================
        // VALIDATE FILE
        // =================================================

        if (!uploadedFile) {

            return res.status(400).json({

                success: false,

                message:
                    "Please upload a video file first."

            });

        }

        console.log(
            "Input Type: FILE"
        );

        console.log(
            "Input File:",
            uploadedFile.originalname
        );

        // =================================================
        // CREATE JOB FOLDER
        // =================================================

        const job =
            createJobFolder();

        const outputDir =
            job.outputDir;

        folderName =
            job.folderName;

        console.log(
            "Job Folder:",
            folderName
        );

        console.log(
            "Output Directory:",
            outputDir
        );

        // =================================================
        // ORIGINAL FILE NAME
        // =================================================

        const originalName =
            path.basename(
                uploadedFile.originalname,
                path.extname(
                    uploadedFile.originalname
                )
            );

        // =================================================
        // SAFE FILE NAME
        // =================================================

        const safeName =
            originalName
                .replace(
                    /[^a-zA-Z0-9_-]/g,
                    "_"
                )
                .replace(
                    /^_+|_+$/g,
                    ""
                );

        const finalBaseName =
            safeName || "video";

        // =================================================
        // OUTPUT FILE
        // =================================================

        const outputFileName =
            `${finalBaseName}.mp3`;

        outputPath =
            path.join(
                outputDir,
                outputFileName
            );

        console.log(
            "Input Path:",
            uploadedFile.path
        );

        console.log(
            "Output Path:",
            outputPath
        );

        // =================================================
        // VIDEO → MP3
        // =================================================

        await convertVideoToAudio(
            uploadedFile.path,
            outputPath
        );

        // =================================================
        // VERIFY OUTPUT
        // =================================================

        if (
            !fs.existsSync(
                outputPath
            )
        ) {

            throw new Error(
                "Audio file was not created."
            );

        }

        const stats =
            fs.statSync(
                outputPath
            );

        if (
            !stats.isFile() ||
            stats.size <= 0
        ) {

            throw new Error(
                "Generated audio file is empty."
            );

        }

        // =================================================
        // DOWNLOAD URL
        // =================================================

        const downloadUrl =
            `/download/${folderName}/${encodeURIComponent(outputFileName)}`;

        // =================================================
        // PREVIEW URL
        // =================================================

        const previewUrl =
            `/preview/${folderName}/${encodeURIComponent(outputFileName)}`;

        // =================================================
        // LOG SUCCESS
        // =================================================

        await logConversionSuccess({

            req,

            originalFilename:
                uploadedFile.originalname,

            sourceFormat:
                path.extname(
                    uploadedFile.originalname
                )
                    .replace(".", "")
                    .toLowerCase(),

            targetFormat:
                "mp3",

            toolName:
                "Video to Audio",

            fileSize:
                uploadedFile.size || 0,

            processingTimeMs:
                Date.now() - startTime

        });

        // =================================================
        // SUCCESS LOG
        // =================================================

        console.log("=================================");
        console.log("VIDEO TO AUDIO SUCCESS");
        console.log("=================================");

        console.log(
            "Folder:",
            folderName
        );

        console.log(
            "Output File:",
            outputFileName
        );

        console.log(
            "Output Exists:",
            true
        );

        console.log(
            "Output Size:",
            stats.size
        );

        console.log(
            "Download URL:",
            downloadUrl
        );

        console.log(
            "Preview URL:",
            previewUrl
        );

        console.log("=================================");

        // =================================================
        // SUCCESS RESPONSE
        // =================================================

        return res.status(200).json({

            success: true,

            message:
                "Video converted to audio successfully!",

            fileName:
                outputFileName,

            downloadUrl:
                downloadUrl,

            previewUrl:
                previewUrl

        });

    }

    // =====================================================
    // ERROR
    // =====================================================

    catch (error) {

        console.error(
            "================================="
        );

        console.error(
            "VIDEO TO AUDIO ERROR"
        );

        console.error(
            error
        );

        console.error(
            "================================="
        );

        await logConversionFailure({

            req,

            originalFilename:
                req.file?.originalname || null,

            sourceFormat:
                req.file
                    ? path.extname(
                        req.file.originalname
                    )
                        .replace(".", "")
                        .toLowerCase()
                    : null,

            targetFormat:
                "mp3",

            toolName:
                "Video to Audio",

            fileSize:
                req.file?.size || 0,

            processingTimeMs:
                Date.now() - startTime,

            errorMessage:
                error.message

        });

        return res.status(500).json({

            success: false,

            message:
                error.message ||
                "Video to audio conversion failed."

        });

    }

};

// =====================================================
// LINK DOWNLOADER UTILITY
// =====================================================

const {
    downloadVideoFromLink,
    downloadAudioFromLink
} = require("../utils/linkDownloader");

// =====================================================
// LINK DOWNLOADER
// =====================================================

exports.downloadFromLink = async (req, res) => {

    let outputPath = null;
    let folderName = null;
    const startTime = Date.now();

    let type = "video";

    try {

        console.log("=================================");
        console.log("LINK DOWNLOADER REQUEST");
        console.log("=================================");

        // =================================================
        // INPUT
        // =================================================

        const videoUrl =
            typeof req.body.videoUrl === "string"
                ? req.body.videoUrl.trim()
                : "";

        type =
            typeof req.body.type === "string"
                ? req.body.type.trim().toLowerCase()
                : "video";

        // =================================================
        // VALIDATE URL
        // =================================================

        if (!videoUrl) {

            return res.status(400).json({

                success: false,

                message:
                    "Please enter a video URL."

            });

        }

        // =================================================
        // VALIDATE URL FORMAT
        // =================================================

        try {

            const parsedUrl =
                new URL(videoUrl);

            if (
                parsedUrl.protocol !== "http:" &&
                parsedUrl.protocol !== "https:"
            ) {

                throw new Error(
                    "Invalid protocol"
                );

            }

        }

        catch {

            return res.status(400).json({

                success: false,

                message:
                    "Please enter a valid video URL."

            });

        }

        // =================================================
        // VALIDATE TYPE
        // =================================================

        if (
            type !== "video" &&
            type !== "audio"
        ) {

            return res.status(400).json({

                success: false,

                message:
                    "Invalid download type. Use video or audio."

            });

        }

        // =================================================
        // CREATE JOB FOLDER
        // =================================================

        const job =
            createJobFolder();

        const outputDir =
            job.outputDir;

        folderName =
            job.folderName;

        console.log(
            "Job Folder:",
            folderName
        );

        console.log(
            "Output Directory:",
            outputDir
        );

        console.log(
            "Download Type:",
            type
        );

        console.log(
            "URL:",
            videoUrl
        );

        // =================================================
        // DOWNLOAD VIDEO
        // =================================================

        if (
            type === "video"
        ) {

            console.log(
                "Starting VIDEO download..."
            );

            outputPath =
                await downloadVideoFromLink(
                    videoUrl,
                    outputDir
                );

        }

        // =================================================
        // DOWNLOAD AUDIO
        // =================================================

        else {

            console.log(
                "Starting AUDIO download..."
            );

            outputPath =
                await downloadAudioFromLink(
                    videoUrl,
                    outputDir
                );

        }

        // =================================================
        // VERIFY OUTPUT PATH
        // =================================================

        if (!outputPath) {

            throw new Error(
                "Download completed but output path was not returned."
            );

        }

        // =================================================
        // VERIFY FILE
        // =================================================

        if (
            !fs.existsSync(
                outputPath
            )
        ) {

            throw new Error(
                "Downloaded file was not created."
            );

        }

        // =================================================
        // FILE STATS
        // =================================================

        const stats =
            fs.statSync(
                outputPath
            );

        if (
            !stats.isFile() ||
            stats.size <= 0
        ) {

            throw new Error(
                "Downloaded file is empty."
            );

        }

        // =================================================
        // OUTPUT FILE NAME
        // =================================================

        const outputFileName =
            path.basename(
                outputPath
            );

        // =================================================
        // DOWNLOAD URL
        // =================================================

        const downloadUrl =
            `/download/${folderName}/${encodeURIComponent(
                outputFileName
            )}`;

        // =================================================
        // PREVIEW URL
        // =================================================

        const previewUrl =
            `/preview/${folderName}/${encodeURIComponent(
                outputFileName
            )}`;

        // =================================================
        // DISPLAY FILE NAME
        // =================================================

        const extension =
            path.extname(
                outputFileName
            );

        const baseName =
            path.basename(
                outputFileName,
                extension
            );

        const displayFileName =
            `ZFileo_${baseName}${extension}`;

        // =================================================
        // LOG SUCCESS
        // =================================================

        await logConversionSuccess({

            req,

            originalFilename:
                outputFileName,

            sourceFormat:
                "link",

            targetFormat:
                extension
                    .replace(".", "")
                    .toLowerCase(),

            toolName:
                type === "audio"
                    ? "Audio Link Downloader"
                    : "Video Link Downloader",

            fileSize:
                stats.size,

            processingTimeMs:
                Date.now() - startTime

        });

        // =================================================
        // SUCCESS LOG
        // =================================================

        console.log("=================================");
        console.log("LINK DOWNLOADER SUCCESS");
        console.log("=================================");

        console.log(
            "Type:",
            type
        );

        console.log(
            "Folder:",
            folderName
        );

        console.log(
            "Output File:",
            outputFileName
        );

        console.log(
            "Output Size:",
            stats.size
        );

        console.log(
            "Download URL:",
            downloadUrl
        );

        console.log(
            "Preview URL:",
            previewUrl
        );

        console.log("=================================");

        // =================================================
        // SUCCESS RESPONSE
        // =================================================

        return res.status(200).json({

            success: true,

            message:
                type === "audio"
                    ? "Audio downloaded successfully!"
                    : "Video downloaded successfully!",

            type:
                type,

            fileName:
                outputFileName,

            displayFileName:
                displayFileName,

            downloadUrl:
                downloadUrl,

            previewUrl:
                previewUrl

        });

    }

    // =====================================================
    // ERROR
    // =====================================================

    catch (error) {

        console.error(
            "================================="
        );

        console.error(
            "LINK DOWNLOADER ERROR"
        );

        console.error(
            error
        );

        console.error(
            "================================="
        );

        await logConversionFailure({

            req,

            originalFilename:
                outputPath
                    ? path.basename(outputPath)
                    : "Link Download",

            sourceFormat:
                "link",

            targetFormat:
                type,

            toolName:
                type === "audio"
                    ? "Audio Link Downloader"
                    : "Video Link Downloader",

            fileSize:
                0,

            processingTimeMs:
                Date.now() - startTime,

            errorMessage:
                error.message

        });

        return res.status(500).json({

            success: false,

            message:
                error.message ||
                "Unable to download the file."

        });

    }

};