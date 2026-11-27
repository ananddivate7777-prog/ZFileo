console.log("converterRoutes loaded");

const express = require("express");
const multer = require("multer");

const {
    convertFiles,
    pdfToJpg,
    pdfToPng,
    pdfToPpt,
    pdfToWord,
    pptToPdf,
    convertWordToPdf,
    convertVideoController,
    convertAudioController,
    convertImageController,
    resizeImageController,
    videoToAudio,
    downloadFromLink,
    getQRText
} = require("../controllers/converterController");

const {
    mergePdfFiles
} = require("../controllers/pdfController");

const {
    compressFile
} = require("../controllers/compressController");

const {
    generateQR
} = require("../controllers/converterController");


console.log("convertFiles type:", typeof convertFiles);
console.log("pdfToJpg type:", typeof pdfToJpg);
console.log("pdfToPng type:", typeof pdfToPng);
console.log("pdfToPpt type:", typeof pdfToPpt);
console.log("pdfToWord type:", typeof pdfToWord);
console.log("pptToPdf type:", typeof pptToPdf);
console.log("convertWordToPdf type:", typeof convertWordToPdf);
console.log("convertVideoController type:", typeof convertVideoController);
console.log("convertAudioController type:", typeof convertAudioController);
console.log("convertImageController type:", typeof convertImageController);
console.log("generateQR type:", typeof generateQR);
console.log("getQRText type:", typeof getQRText);
console.log("downloadFromLink type:", typeof downloadFromLink);
console.log("mergePdfFiles type:", typeof mergePdfFiles);
console.log("compressFile type:", typeof compressFile);

// =====================================================
// ROUTER
// =====================================================

const router = express.Router();


// =====================================================
// MULTER CONFIGURATION
// =====================================================

const upload = multer({

    dest: "uploads/",

    limits: {

        fileSize:
            500 * 1024 * 1024

    }

});

// =====================================================
// IMAGE → PDF
// =====================================================

router.post(

    "/upload",

    upload.array("files", 50),

    (req, res, next) => {

        console.log("UPLOAD ROUTE HIT");

        console.log(
            "Files:",
            req.files
                ? req.files.length
                : 0
        );

        next();

    },

    convertFiles

);

router.post(
    "/image-convert-test",
    (req, res) => {

        console.log("IMAGE TEST ROUTE HIT");

        return res.status(200).json({
            success: true,
            message: "Image route is working."
        });

    }
);

// =====================================================
// IMAGE CONVERTER
// =====================================================

router.post(
    "/image-convert",

    upload.single("file"),

    (req, res, next) => {

        console.log("=================================");
        console.log("IMAGE CONVERT ROUTE HIT");

        console.log(
            "File:",
            req.file
                ? req.file.originalname
                : "NO FILE"
        );

        console.log(
            "Input Format:",
            req.body.inputFormat
        );

        console.log(
            "Output Format:",
            req.body.outputFormat
        );

        console.log(
            "BODY:",
            req.body
        );

        console.log("=================================");

        next();

    },

    convertImageController
);

// =====================================================
// IMAGE RESIZER
// =====================================================

router.post(
    "/image-resize",

    upload.single("file"),

    (req, res, next) => {

        console.log("=================================");
        console.log("IMAGE RESIZE ROUTE HIT");

        console.log(
            "File:",
            req.file
                ? req.file.originalname
                : "NO FILE"
        );

        console.log(
            "Mode:",
            req.body.mode
        );

        console.log(
            "Width:",
            req.body.width
        );

        console.log(
            "Height:",
            req.body.height
        );

        console.log(
            "Percentage:",
            req.body.percentage
        );

        console.log(
            "Preset Width:",
            req.body.presetWidth
        );

        console.log(
            "Preset Height:",
            req.body.presetHeight
        );

        console.log(
            "Maintain Aspect Ratio:",
            req.body.maintainAspect
        );

        console.log(
            "BODY:",
            req.body
        );

        console.log("=================================");

        next();

    },

    resizeImageController
);

// =====================================================
// PDF → JPG
// =====================================================

router.post(

    "/pdf-to-jpg",

    upload.single("file"),

    (req, res, next) => {

        console.log("PDF TO JPG ROUTE HIT");

        console.log(
            "File:",
            req.file
                ? req.file.originalname
                : "NO FILE"
        );

        next();

    },

    pdfToJpg

);


// =====================================================
// PDF → PNG
// =====================================================

router.post(

    "/pdf-to-png",

    upload.single("file"),

    (req, res, next) => {

        console.log("PDF TO PNG ROUTE HIT");

        console.log(
            "File:",
            req.file
                ? req.file.originalname
                : "NO FILE"
        );

        next();

    },

    pdfToPng

);


// =====================================================
// PDF → PPT
// =====================================================

router.post(

    "/pdf-to-ppt",

    upload.single("file"),

    (req, res, next) => {

        console.log("PDF TO PPT ROUTE HIT");

        console.log(
            "File:",
            req.file
                ? req.file.originalname
                : "NO FILE"
        );

        next();

    },

    pdfToPpt

);


// =====================================================
// MERGE PDF
// =====================================================

router.post(

    "/merge-pdf",

    upload.array("files", 50),

    (req, res, next) => {

        console.log("MERGE PDF ROUTE HIT");

        console.log(
            "Files:",
            req.files
                ? req.files.length
                : 0
        );

        next();

    },

    mergePdfFiles

);


// =====================================================
// COMPRESS FILE
// =====================================================

router.post(

    "/compress-file",

    upload.single("file"),

    (req, res, next) => {

        console.log("COMPRESS FILE ROUTE HIT");

        console.log(
            "File:",
            req.file
                ? req.file.originalname
                : "NO FILE"
        );

        next();

    },

    compressFile

);


// =====================================================
// PDF TO WORD
// =====================================================

router.post(

    "/pdf-to-word",

    upload.single("file"),

    (req, res, next) => {

        console.log("=================================");
        console.log("PDF TO WORD ROUTE HIT");

        console.log(
            "File:",
            req.file
                ? req.file.originalname
                : "NO FILE"
        );

        console.log("=================================");

        next();

    },

    pdfToWord

);


// =====================================================
// WORD TO PDF
// =====================================================

router.post(

    "/word-to-pdf",

    upload.single("file"),

    convertWordToPdf

);


// =====================================================
// PPT TO PDF
// =====================================================

router.post(

    "/ppt-to-pdf",

    upload.single("file"),

    (req, res, next) => {

        console.log("=================================");
        console.log("PPT TO PDF ROUTE HIT");

        console.log(
            "File:",
            req.file
                ? req.file.originalname
                : "NO FILE"
        );

        console.log("=================================");

        next();

    },

    pptToPdf

);


// =====================================================
// VIDEO CONVERTER
// =====================================================

router.post(
    "/video-convert",

    upload.single("file"),

    (req, res, next) => {

        console.log("=================================");
        console.log("VIDEO CONVERT ROUTE HIT");

        console.log(
            "File:",
            req.file
                ? req.file.originalname
                : "NO FILE"
        );

        console.log(
            "Input Format:",
            req.body.inputFormat
        );

        console.log(
            "Output Format:",
            req.body.outputFormat
        );

        console.log(
            "BODY:",
            req.body
        );

        console.log("=================================");

        next();

    },

    convertVideoController
);

// =====================================================
// AUDIO CONVERTER
// =====================================================

// =====================================================
// AUDIO CONVERTER
// =====================================================

router.post(
    "/audio-convert",

    upload.array("files", 50),

    (req, res, next) => {

        console.log("=================================");
        console.log("AUDIO CONVERT ROUTE HIT");

        console.log(
            "Files:",
            req.files
                ? req.files.length
                : 0
        );

        console.log(
            "File Names:",
            req.files
                ? req.files.map(file => file.originalname)
                : []
        );

        console.log(
            "Input Format:",
            req.body.inputFormat
        );

        console.log(
            "Output Format:",
            req.body.outputFormat
        );

        console.log(
            "BODY:",
            req.body
        );

        console.log("=================================");

        next();

    },

    convertAudioController
);

router.post(
    "/qr",
    generateQR
);

const path = require("path");

router.get(
    "/qr/view-data/:id",
    getQRText
);

// =====================================================
// VIDEO TO AUDIO
// =====================================================

router.post(
    "/video-to-audio",
    upload.single("file"),
    videoToAudio
);

// =====================================================
// LINK DOWNLOADER
// =====================================================

const ENABLE_LINK_DOWNLOADER = false; // false = Disable, true = Enable

if (ENABLE_LINK_DOWNLOADER) {
    router.post(
        "/link-downloader",
        downloadFromLink
    );
}

console.log(
    "LINK DOWNLOADER ROUTE:",
    router.stack.some(
        layer =>
            layer.route &&
            layer.route.path === "/link-downloader" &&
            layer.route.methods.post
    )
);

// =====================================================
// EXPORT
// =====================================================

module.exports = router;

