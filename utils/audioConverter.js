// =====================================================
// ZFileo - AUDIO CONVERTER UTILITY
// utils/audioConverter.js
// =====================================================

const { spawn } = require("child_process");
const path = require("path");


// =====================================================
// FFMPEG PATH
// =====================================================

// Agar FFmpeg PATH environment variable mein hai
// to sirf "ffmpeg" kaafi hai.
//
// Agar custom FFmpeg path use kar raha hai,
// to yahan full path de sakta hai.

const FFMPEG_COMMAND = String.raw`C:\Users\Anand Divate\Documents\Converter\ffmpeg-9.0.1-essentials_build\ffmpeg-9.0.1-essentials_build\bin\ffmpeg.exe`;


// =====================================================
// SUPPORTED OUTPUT FORMATS
// =====================================================

const supportedFormats = [

    "mp3",
    "mpeg",
    "mpg",
    "wav",
    "aac",
    "flac",
    "ogg",
    "m4a",
    "wma",
    "opus",
    "aiff"

];


// =====================================================
// CONVERT AUDIO
// =====================================================

function convertAudio(
    inputPath,
    outputPath,
    outputFormat
) {

    return new Promise(
        (resolve, reject) => {

            // -----------------------------------------
            // INPUT CHECK
            // -----------------------------------------

            if (!inputPath) {

                return reject(
                    new Error(
                        "Audio input file is required."
                    )
                );

            }


            // -----------------------------------------
            // OUTPUT CHECK
            // -----------------------------------------

            if (!outputPath) {

                return reject(
                    new Error(
                        "Audio output path is required."
                    )
                );

            }


            // -----------------------------------------
            // FORMAT CHECK
            // -----------------------------------------

            const format =
                String(
                    outputFormat || ""
                )
                    .trim()
                    .toLowerCase()
                    .replace(
                        ".",
                        ""
                    );


            if (
                !supportedFormats.includes(
                    format
                )
            ) {

                return reject(
                    new Error(
                        `Unsupported audio output format: ${format}`
                    )
                );

            }


            // -----------------------------------------
            // OUTPUT DIRECTORY
            // -----------------------------------------

            const outputDirectory =
                path.dirname(
                    outputPath
                );


            console.log(
                "Audio conversion started:"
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


            // -----------------------------------------
            // FFMPEG ARGUMENTS
            // -----------------------------------------

            const args = [

                "-y",

                "-i",
                inputPath,

                "-vn",

                outputPath

            ];


            // -----------------------------------------
            // SPECIAL FORMAT HANDLING
            // -----------------------------------------

            if (format === "mp3") {

                args.splice(
                    args.length - 1,
                    0,
                    "-codec:a",
                    "libmp3lame",
                    "-q:a",
                    "2"
                );

            }


            else if (format === "aac") {

                args.splice(
                    args.length - 1,
                    0,
                    "-codec:a",
                    "aac",
                    "-b:a",
                    "192k"
                );

            }


            else if (format === "ogg") {

                args.splice(
                    args.length - 1,
                    0,
                    "-codec:a",
                    "libvorbis",
                    "-q:a",
                    "5"
                );

            }


            else if (format === "opus") {

                args.splice(
                    args.length - 1,
                    0,
                    "-codec:a",
                    "libopus",
                    "-b:a",
                    "128k"
                );

            }


            else if (format === "flac") {

                args.splice(
                    args.length - 1,
                    0,
                    "-codec:a",
                    "flac"
                );

            }


            else if (
                format === "wav"
            ) {

                args.splice(
                    args.length - 1,
                    0,
                    "-codec:a",
                    "pcm_s16le"
                );

            }


            else if (
                format === "aiff"
            ) {

                args.splice(
                    args.length - 1,
                    0,
                    "-codec:a",
                    "pcm_s16be"
                );

            }


            else if (
                format === "m4a"
            ) {

                args.splice(
                    args.length - 1,
                    0,
                    "-codec:a",
                    "aac",
                    "-b:a",
                    "192k"
                );

            }


            else if (
                format === "wma"
            ) {

                args.splice(
                    args.length - 1,
                    0,
                    "-codec:a",
                    "wmav2",
                    "-b:a",
                    "192k"
                );

            }


            console.log(
                "FFmpeg command:",
                FFMPEG_COMMAND,
                args.join(" ")
            );


            // -----------------------------------------
            // START FFMPEG
            // -----------------------------------------

            const ffmpeg =
                spawn(
                    FFMPEG_COMMAND,
                    args
                );


            let stderr = "";


            // -----------------------------------------
            // STDERR
            // -----------------------------------------

            ffmpeg.stderr.on(
                "data",
                (data) => {

                    stderr +=
                        data.toString();

                }
            );


            // -----------------------------------------
            // ERROR
            // -----------------------------------------

            ffmpeg.on(
                "error",
                (error) => {

                    console.error(
                        "FFmpeg process error:",
                        error
                    );


                    reject(
                        new Error(
                            "FFmpeg could not be started. Make sure FFmpeg is installed and available in PATH."
                        )
                    );

                }
            );


            // -----------------------------------------
            // CLOSE
            // -----------------------------------------

            ffmpeg.on(
                "close",
                (code) => {

                    if (code === 0) {

                        console.log(
                            "Audio conversion completed successfully!"
                        );


                        resolve({
                            success: true,
                            outputPath: outputPath,
                            format: format
                        });


                        return;

                    }


                    console.error(
                        "FFmpeg conversion failed."
                    );


                    console.error(
                        stderr
                    );


                    reject(
                        new Error(
                            `Audio conversion failed: ${stderr || `FFmpeg exited with code ${code}`}`
                        )
                    );

                }
            );

        }
    );

}


// =====================================================
// EXPORT
// =====================================================

module.exports = {
    convertAudio,
    supportedFormats
};