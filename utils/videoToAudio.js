// =====================================================
// VIDEO TO AUDIO
// =====================================================

const { spawn } = require("child_process");
const path = require("path");
const fs = require("fs");


// =====================================================
// YT-DLP PATH
// =====================================================

const ytDlpPath =
    "C:\\Users\\Anand Divate\\AppData\\Local\\Microsoft\\WinGet\\Packages\\yt-dlp.yt-dlp_Microsoft.Winget.Source_8wekyb3d8bbwe\\yt-dlp.exe";


// =====================================================
// FFMPEG PATH
// =====================================================

const ffmpegPath =
    "C:\\Users\\Anand Divate\\Documents\\Converter\\ffmpeg-9.0.1-essentials_build\\ffmpeg-9.0.1-essentials_build\\bin\\ffmpeg.exe";


// =====================================================
// YT-DLP PLUGIN DIRECTORY
// =====================================================

const ytDlpPluginDir =
    "C:\\Users\\Anand Divate\\AppData\\Roaming\\yt-dlp\\plugins\\bgutil-ytdlp-pot-provider";


// =====================================================
// BGUTIL HTTP SERVER
// =====================================================

const bgutilBaseUrl =
    "http://127.0.0.1:4416";


// =====================================================
// DOWNLOAD VIDEO FROM LINK
// =====================================================

function downloadVideoFromLink(videoUrl, outputPath) {

    return new Promise((resolve, reject) => {

        if (!videoUrl) {

            return reject(
                new Error("Video URL is required.")
            );

        }

        if (!outputPath) {

            return reject(
                new Error("Output path is required.")
            );

        }


        console.log("=================================");
        console.log("YT-DLP VIDEO DOWNLOAD");
        console.log("URL:", videoUrl);
        console.log("Output:", outputPath);
        console.log("=================================");


        // =================================================
        // YT-DLP ARGUMENTS
        // =================================================

        const args = [

            // ---------------------------------------------
            // Do not download playlist
            // ---------------------------------------------

            "--no-playlist",


            // ---------------------------------------------
            // Explicit plugin directory
            // ---------------------------------------------

            "--plugin-dirs",
            ytDlpPluginDir,


            // ---------------------------------------------
            // Use Deno
            // ---------------------------------------------

            "--js-runtimes",
            "deno",


            // ---------------------------------------------
            // Explicit FFmpeg
            // ---------------------------------------------

            "--ffmpeg-location",
            ffmpegPath,


            // ---------------------------------------------
            // Use Android client
            // ---------------------------------------------

            "--extractor-args",
            `youtube:player_client=android`,


            // ---------------------------------------------
            // Prefer combined video + audio format
            //
            // Format 18 is currently available on the
            // tested YouTube URL.
            //
            // Fallback to best available format.
            // ---------------------------------------------

            "-f",
            "18/best",


            // ---------------------------------------------
            // Force overwrite
            // ---------------------------------------------

            "--force-overwrites",


            // ---------------------------------------------
            // Output
            // ---------------------------------------------

            "-o",
            outputPath,


            // ---------------------------------------------
            // URL
            // ---------------------------------------------

            videoUrl

        ];


        // =================================================
        // START YT-DLP
        // =================================================

        const ytdlp =
            spawn(
                ytDlpPath,
                args,
                {
                    windowsHide: true
                }
            );


        let errorOutput = "";


        // =================================================
        // STDOUT
        // =================================================

        ytdlp.stdout.on(
            "data",
            (data) => {

                console.log(
                    "[yt-dlp]",
                    data.toString().trim()
                );

            }
        );


        // =================================================
        // STDERR
        // =================================================

        ytdlp.stderr.on(
            "data",
            (data) => {

                const message =
                    data.toString();

                errorOutput += message;

                console.log(
                    "[yt-dlp]",
                    message.trim()
                );

            }
        );


        // =================================================
        // PROCESS ERROR
        // =================================================

        ytdlp.on(
            "error",
            (error) => {

                console.error(
                    "yt-dlp Process Error:",
                    error
                );


                reject(
                    new Error(
                        "yt-dlp could not be started. Check the yt-dlp installation path."
                    )
                );

            }
        );


        // =================================================
        // PROCESS COMPLETE
        // =================================================

        ytdlp.on(
            "close",
            (code) => {

                console.log(
                    "yt-dlp exited with code:",
                    code
                );


                if (code !== 0) {

                    console.error(
                        "yt-dlp Error Output:",
                        errorOutput
                    );


                    return reject(
                        new Error(
                            getYtDlpError(
                                errorOutput
                            )
                        )
                    );

                }


                // =================================================
                // CHECK OUTPUT
                // =================================================

                if (
                    !fs.existsSync(
                        outputPath
                    )
                ) {

                    return reject(
                        new Error(
                            "Video was downloaded but the output file could not be found."
                        )
                    );

                }


                const stats =
                    fs.statSync(
                        outputPath
                    );


                if (stats.size === 0) {

                    return reject(
                        new Error(
                            "Downloaded video file is empty."
                        )
                    );

                }


                console.log(
                    "Video downloaded successfully!"
                );

                console.log(
                    "Output:",
                    outputPath
                );


                resolve(
                    outputPath
                );

            }

        );

    });

}


// =====================================================
// EXTRACT AUDIO FROM DOWNLOADED VIDEO
// =====================================================

function extractAudioFromVideo(
    inputPath,
    outputPath
) {

    return new Promise((resolve, reject) => {

        if (!inputPath) {

            return reject(
                new Error(
                    "Input video path is required."
                )
            );

        }


        if (!outputPath) {

            return reject(
                new Error(
                    "Output audio path is required."
                )
            );

        }


        console.log("=================================");
        console.log("EXTRACTING AUDIO");
        console.log("Input :", inputPath);
        console.log("Output:", outputPath);
        console.log("=================================");


        // =================================================
        // FFMPEG ARGUMENTS
        // =================================================

        const args = [

            // Overwrite
            "-y",

            // Input
            "-i",
            inputPath,

            // Remove video
            "-vn",

            // MP3 encoder
            "-codec:a",
            "libmp3lame",

            // Audio bitrate
            "-b:a",
            "192k",

            // Output
            outputPath

        ];


        // =================================================
        // START FFMPEG
        // =================================================

        const ffmpeg =
            spawn(
                ffmpegPath,
                args,
                {
                    windowsHide: true
                }
            );


        let errorOutput = "";


        // =================================================
        // STDERR
        // =================================================

        ffmpeg.stderr.on(
            "data",
            (data) => {

                const message =
                    data.toString();

                errorOutput += message;

                console.log(
                    "[FFmpeg]",
                    message.trim()
                );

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
                        "FFmpeg could not be started. Check the FFmpeg installation path."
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

                console.log(
                    "FFmpeg exited with code:",
                    code
                );


                if (code !== 0) {

                    console.error(
                        "FFmpeg Error Output:",
                        errorOutput
                    );


                    return reject(
                        new Error(
                            getFFmpegError(
                                errorOutput
                            )
                        )
                    );

                }


                // =================================================
                // CHECK OUTPUT
                // =================================================

                if (
                    !fs.existsSync(
                        outputPath
                    )
                ) {

                    return reject(
                        new Error(
                            "Audio extraction completed but MP3 file could not be found."
                        )
                    );

                }


                const stats =
                    fs.statSync(
                        outputPath
                    );


                if (stats.size === 0) {

                    return reject(
                        new Error(
                            "Generated MP3 file is empty."
                        )
                    );

                }


                console.log(
                    "Audio extracted successfully!"
                );

                console.log(
                    "Output:",
                    outputPath
                );


                resolve(
                    outputPath
                );

            }

        );

    });

}


// =====================================================
// DOWNLOAD AUDIO FROM LINK
// =====================================================
//
// IMPORTANT:
//
// YouTube direct audio formats such as 140/251 can
// sometimes return HTTP 403.
//
// Therefore we first download an available combined
// video+audio format and then extract MP3 locally.
//
// =====================================================

async function downloadAudioFromLink(
    videoUrl,
    outputPath
) {

    if (!videoUrl) {

        throw new Error(
            "Video URL is required."
        );

    }


    if (!outputPath) {

        throw new Error(
            "Output path is required."
        );

    }


    // =================================================
    // TEMP VIDEO PATH
    // =================================================

    const outputDirectory =
        path.dirname(
            outputPath
        );


    const tempVideoPath =
        path.join(
            outputDirectory,
            "source_video.mp4"
        );


    console.log("=================================");
    console.log("VIDEO TO AUDIO FROM LINK");
    console.log("=================================");
    console.log("URL:", videoUrl);
    console.log("Temporary Video:", tempVideoPath);
    console.log("Final MP3:", outputPath);
    console.log("=================================");


    try {

        // =================================================
        // STEP 1
        // DOWNLOAD VIDEO
        // =================================================

        await downloadVideoFromLink(
            videoUrl,
            tempVideoPath
        );


        // =================================================
        // STEP 2
        // EXTRACT AUDIO
        // =================================================

        await extractAudioFromVideo(
            tempVideoPath,
            outputPath
        );


        // =================================================
        // STEP 3
        // DELETE TEMP VIDEO
        // =================================================

        try {

            if (
                fs.existsSync(
                    tempVideoPath
                )
            ) {

                fs.unlinkSync(
                    tempVideoPath
                );

                console.log(
                    "Temporary video deleted."
                );

            }

        } catch (cleanupError) {

            console.warn(
                "Could not delete temporary video:",
                cleanupError.message
            );

        }


        // =================================================
        // SUCCESS
        // =================================================

        console.log("=================================");
        console.log("VIDEO TO AUDIO SUCCESS");
        console.log("MP3:", outputPath);
        console.log("=================================");


        return outputPath;

    } catch (error) {

        // =================================================
        // CLEANUP AFTER ERROR
        // =================================================

        try {

            if (
                fs.existsSync(
                    tempVideoPath
                )
            ) {

                fs.unlinkSync(
                    tempVideoPath
                );

            }

        } catch (cleanupError) {

            console.warn(
                "Temporary video cleanup failed:",
                cleanupError.message
            );

        }


        throw error;

    }

}


// =====================================================
// CONVERT LOCAL VIDEO TO MP3
// =====================================================

function convertVideoToAudio(
    input,
    outputPath
) {

    return new Promise((resolve, reject) => {

        if (!input) {

            return reject(
                new Error(
                    "Video input is required."
                )
            );

        }


        if (!outputPath) {

            return reject(
                new Error(
                    "Output path is required."
                )
            );

        }


        console.log("=================================");
        console.log("VIDEO TO AUDIO");
        console.log("Input :", input);
        console.log("Output:", outputPath);
        console.log("=================================");


        // =================================================
        // FFMPEG ARGUMENTS
        // =================================================

        const args = [

            // Overwrite
            "-y",

            // Input
            "-i",
            input,

            // Remove video
            "-vn",

            // MP3 encoder
            "-codec:a",
            "libmp3lame",

            // Audio quality
            "-b:a",
            "192k",

            // Output
            outputPath

        ];


        // =================================================
        // START FFMPEG
        // =================================================

        const ffmpeg =
            spawn(
                ffmpegPath,
                args,
                {
                    windowsHide: true
                }
            );


        let errorOutput = "";


        // =================================================
        // STDERR
        // =================================================

        ffmpeg.stderr.on(
            "data",
            (data) => {

                const message =
                    data.toString();

                errorOutput += message;

                console.log(
                    "[FFmpeg]",
                    message.trim()
                );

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
                        "FFmpeg could not be started. Check the FFmpeg installation path."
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

                console.log(
                    "FFmpeg exited with code:",
                    code
                );


                if (code === 0) {

                    if (
                        !fs.existsSync(
                            outputPath
                        )
                    ) {

                        return reject(
                            new Error(
                                "MP3 file was not created."
                            )
                        );

                    }


                    const stats =
                        fs.statSync(
                            outputPath
                        );


                    if (stats.size === 0) {

                        return reject(
                            new Error(
                                "Generated MP3 file is empty."
                            )
                        );

                    }


                    console.log(
                        "Video converted to MP3 successfully!"
                    );


                    resolve({
                        success: true,
                        outputPath
                    });


                    return;

                }


                reject(
                    new Error(
                        getFFmpegError(
                            errorOutput
                        )
                    )
                );

            }

        );

    });

}


// =====================================================
// YT-DLP ERROR HANDLER
// =====================================================

function getYtDlpError(errorOutput) {

    if (!errorOutput) {

        return (
            "Unable to download the video from the provided link."
        );

    }


    // =================================================
    // VIDEO UNAVAILABLE
    // =================================================

    if (
        errorOutput.includes(
            "Video unavailable"
        )
    ) {

        return (
            "This video is unavailable."
        );

    }


    // =================================================
    // PRIVATE VIDEO
    // =================================================

    if (
        errorOutput.includes(
            "Private video"
        )
    ) {

        return (
            "This video is private and cannot be accessed."
        );

    }


    // =================================================
    // AUTHENTICATION
    // =================================================

    if (
        errorOutput.includes(
            "Sign in to confirm"
        )
    ) {

        return (
            "This video requires authentication and cannot be accessed."
        );

    }


    // =================================================
    // UNSUPPORTED URL
    // =================================================

    if (
        errorOutput.includes(
            "Unsupported URL"
        )
    ) {

        return (
            "This video link is not supported."
        );

    }


    // =================================================
    // FORMAT NOT AVAILABLE
    // =================================================

    if (
        errorOutput.includes(
            "Requested format is not available"
        )
    ) {

        return (
            "No downloadable format is currently available for this video."
        );

    }


    // =================================================
    // HTTP 403
    // =================================================

    if (
        errorOutput.includes(
            "HTTP Error 403"
        )
    ) {

        return (
            "YouTube refused the download request. Please try another video or try again later."
        );

    }


    // =================================================
    // HTTP ERROR
    // =================================================

    if (
        errorOutput.includes(
            "HTTP Error"
        )
    ) {

        return (
            "Unable to download the video from this link."
        );

    }


    // =================================================
    // JAVASCRIPT RUNTIME
    // =================================================

    if (
        errorOutput.includes(
            "JavaScript runtime"
        )
    ) {

        return (
            "YouTube extraction requires a supported JavaScript runtime."
        );

    }


    // =================================================
    // PO TOKEN
    // =================================================

    if (
        errorOutput.includes(
            "PO Token"
        ) ||
        errorOutput.includes(
            "PO Token Providers"
        )
    ) {

        return (
            "YouTube security token could not be generated. Make sure the BGUTIL server is running."
        );

    }


    // =================================================
    // FIND USEFUL ERROR
    // =================================================

    const lines =
        errorOutput
            .split("\n")
            .map(
                line =>
                    line.trim()
            )
            .filter(Boolean);


    const usefulLine =
        lines
            .reverse()
            .find(
                line =>
                    line.includes("ERROR") ||
                    line.includes("Error") ||
                    line.includes("error")
            );


    return (
        usefulLine ||
        "Unable to download the video from the provided link."
    );

}


// =====================================================
// FFMPEG ERROR HANDLER
// =====================================================

function getFFmpegError(errorOutput) {

    if (!errorOutput) {

        return (
            "Video to audio conversion failed."
        );

    }


    // =================================================
    // INVALID FILE
    // =================================================

    if (
        errorOutput.includes(
            "Invalid data found when processing input"
        )
    ) {

        return (
            "The provided video could not be read or is not a supported video."
        );

    }


    // =================================================
    // FILE NOT FOUND
    // =================================================

    if (
        errorOutput.includes(
            "No such file or directory"
        )
    ) {

        return (
            "The video file could not be found."
        );

    }


    // =================================================
    // UNSUPPORTED FORMAT
    // =================================================

    if (
        errorOutput.includes(
            "Unknown format"
        )
    ) {

        return (
            "The video format is not supported."
        );

    }


    // =================================================
    // CODEC ERROR
    // =================================================

    if (
        errorOutput.includes(
            "Unknown encoder"
        )
    ) {

        return (
            "The required MP3 encoder is not available in FFmpeg."
        );

    }


    // =================================================
    // FIND USEFUL ERROR
    // =================================================

    const lines =
        errorOutput
            .split("\n")
            .map(
                line =>
                    line.trim()
            )
            .filter(Boolean);


    const usefulLine =
        lines
            .reverse()
            .find(
                line =>
                    line.includes("Error") ||
                    line.includes("error") ||
                    line.includes("failed")
            );


    return (
        usefulLine ||
        "Video to audio conversion failed."
    );

}


// =====================================================
// EXPORT
// =====================================================

module.exports = {

    convertVideoToAudio,

    downloadAudioFromLink

};