// =====================================================
// ZFILEO - VIDEO CONVERTER
// FFmpeg Utility
// =====================================================

const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");


// =====================================================
// FFMPEG PATH
// =====================================================

// ZFileo project ke andar:
// ffmpeg-9.0.1-essentials-build
//     └── bin
//         └── ffmpeg.exe

const FFMPEG_COMMAND =
    process.platform === "win32"
        ? path.join(
            __dirname,
            "..",
            "ffmpeg-9.0.1-essentials_build",
            "ffmpeg-9.0.1-essentials_build",
            "bin",
            "ffmpeg.exe"
        )
        : "ffmpeg";


// =====================================================
// SUPPORTED OUTPUT FORMATS
// =====================================================

const SUPPORTED_FORMATS = [

    "mp4",
    "mkv",
    "avi",
    "mov",
    "wmv",
    "flv",
    "webm",
    "mpeg",
    "mpg",
    "m4v",
    "ts",
    "m2ts",
    "mts",
    "vob",
    "ogv",
    "f4v",
    "asf",
    "m2v",
    "ogm",
    "gif",
    "ivf",
    "y4m",
    "nut"

];


// =====================================================
// CHECK FFMPEG
// =====================================================

function checkFFmpeg() {

    if (process.platform !== "win32") {
        return true;
    }

    if (!fs.existsSync(FFMPEG_COMMAND)) {

        console.error(
            "FFmpeg not found at:",
            FFMPEG_COMMAND
        );

        return false;
    }

    return true;
}


// =====================================================
// CONVERT VIDEO
// =====================================================

function convertVideo(
    inputPath,
    outputPath,
    format
) {

    return new Promise((resolve, reject) => {

        // =================================================
        // INPUT CHECK
        // =================================================

        if (!inputPath) {

            return reject(
                new Error(
                    "Input video path is required."
                )
            );

        }


        // =================================================
        // OUTPUT CHECK
        // =================================================

        if (!outputPath) {

            return reject(
                new Error(
                    "Output video path is required."
                )
            );

        }


        // =================================================
        // FORMAT CHECK
        // =================================================

        if (!format) {

            return reject(
                new Error(
                    "Output format is required."
                )
            );

        }


        format =
            String(format)
                .toLowerCase()
                .replace(".", "");


        if (
            !SUPPORTED_FORMATS.includes(
                format
            )
        ) {

            return reject(
                new Error(
                    `Unsupported output format: ${format}`
                )
            );

        }


        // =================================================
        // CHECK INPUT FILE
        // =================================================

        if (!fs.existsSync(inputPath)) {

            return reject(
                new Error(
                    "Input video file does not exist."
                )
            );

        }


        // =================================================
        // CHECK FFMPEG
        // =================================================

        if (!checkFFmpeg()) {

            return reject(
                new Error(
                    "FFmpeg executable was not found."
                )
            );

        }


        // =================================================
        // OUTPUT DIRECTORY
        // =================================================

        const outputDirectory =
            path.dirname(outputPath);


        if (!fs.existsSync(outputDirectory)) {

            fs.mkdirSync(
                outputDirectory,
                {
                    recursive: true
                }
            );

        }


        // =================================================
        // FFMPEG ARGUMENTS
        // =================================================

        const args = [

            "-y",

            "-i",
            inputPath,

            "-map_metadata",
            "0",

            outputPath

        ];


        console.log(
            "========================================"
        );

        console.log(
            "ZFileo Video Conversion"
        );

        console.log(
            "FFmpeg:",
            FFMPEG_COMMAND
        );

        console.log(
            "Input:",
            inputPath
        );

        console.log(
            "Output:",
            outputPath
        );

        console.log(
            "Format:",
            format
        );

        console.log(
            "========================================"
        );


        // =================================================
        // START FFMPEG
        // =================================================

        const ffmpeg =
            spawn(
                FFMPEG_COMMAND,
                args
            );


        let stderr = "";


        // =================================================
        // STDERR
        // =================================================

        ffmpeg.stderr.on(
            "data",
            (data) => {

                stderr +=
                    data.toString();

            }
        );


        // =================================================
        // PROCESS ERROR
        // =================================================

        ffmpeg.on(
            "error",
            (error) => {

                console.error(
                    "FFmpeg Process Error:",
                    error
                );


                reject(
                    new Error(
                        "FFmpeg could not be started."
                    )
                );

            }
        );


        // =================================================
        // PROCESS COMPLETE
        // =================================================

        ffmpeg.on(
            "close",
            (code) => {

                if (code !== 0) {

                    console.error(
                        "FFmpeg Conversion Error:"
                    );

                    console.error(
                        stderr
                    );


                    return reject(
                        new Error(
                            "Video conversion failed."
                        )
                    );

                }


                // =================================================
                // OUTPUT FILE CHECK
                // =================================================

                if (
                    !fs.existsSync(
                        outputPath
                    )
                ) {

                    return reject(
                        new Error(
                            "Conversion completed but output file was not created."
                        )
                    );

                }


                console.log(
                    "Video conversion completed successfully!"
                );


                // =================================================
                // SUCCESS
                // =================================================

                resolve({

                    success: true,

                    outputPath: outputPath

                });

            }
        );

    });

}


// =====================================================
// GET SUPPORTED FORMATS
// =====================================================

function getSupportedFormats() {

    return [
        ...SUPPORTED_FORMATS
    ];

}


// =====================================================
// GET FFMPEG PATH
// =====================================================

function getFFmpegPath() {

    return FFMPEG_COMMAND;

}


// =====================================================
// EXPORT
// =====================================================

module.exports = {

    convertVideo,

    getSupportedFormats,

    getFFmpegPath,

    checkFFmpeg,

    SUPPORTED_FORMATS

};