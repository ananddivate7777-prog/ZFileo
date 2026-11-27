// =====================================================
// ZFileo - LINK DOWNLOADER
// yt-dlp + FFmpeg + Deno + PO TOKEN
// =====================================================

const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");


// =====================================================
// CONFIGURATION
// =====================================================

// -----------------------------------------------------
// yt-dlp executable
// -----------------------------------------------------

const YTDLP_PATH =
    process.env.YTDLP_PATH ||
    "C:/Users/Anand Divate/AppData/Local/Microsoft/WinGet/Packages/yt-dlp.yt-dlp_Microsoft.Winget.Source_8wekyb3d8bbwe/yt-dlp.exe";


// -----------------------------------------------------
// FFmpeg folder
// -----------------------------------------------------

const FFMPEG_PATH =
    process.env.FFMPEG_PATH ||
    "C:/Users/Anand Divate/Documents/Converter/ffmpeg-9.0.1-essentials_build/ffmpeg-9.0.1-essentials_build/bin";


// -----------------------------------------------------
// Deno executable
// -----------------------------------------------------

const DENO_PATH =
    process.env.DENO_PATH ||
    "C:/Users/Anand Divate/AppData/Local/Microsoft/WinGet/Packages/DenoLand.Deno_Microsoft.Winget.Source_8wekyb3d8bbwe/deno.exe";


// -----------------------------------------------------
// PO TOKEN PROVIDER
// -----------------------------------------------------

const POT_BASE_URL =
    process.env.POT_BASE_URL ||
    "http://127.0.0.1:4416";


// -----------------------------------------------------
// yt-dlp plugin directory
// -----------------------------------------------------

const YTDLP_PLUGIN_DIR =
    process.env.YTDLP_PLUGIN_DIR ||
    path.join(
        process.cwd(),
        "yt_dlp_plugins"
    );


// -----------------------------------------------------
// Optional PO Token script
// -----------------------------------------------------

const DEFAULT_POT_SCRIPT =
    path.join(
        YTDLP_PLUGIN_DIR,
        "bgutil-ytdlp-pot-provider",
        "server",
        "build",
        "generate_once.js"
    );


const POT_SCRIPT_PATH =
    process.env.POT_SCRIPT_PATH ||
    DEFAULT_POT_SCRIPT;


// =====================================================
// CHECK YT-DLP
// =====================================================

function getYtDlpExecutable() {

    if (
        !fs.existsSync(
            YTDLP_PATH
        )
    ) {

        throw new Error(
            `yt-dlp executable not found at:\n${YTDLP_PATH}`
        );

    }

    return YTDLP_PATH;

}


// =====================================================
// CHECK FFMPEG
// =====================================================

function getFFmpegPath() {

    if (
        !FFMPEG_PATH
    ) {

        return "";

    }


    // -------------------------------------------------
    // Check configured folder
    // -------------------------------------------------

    if (
        !fs.existsSync(
            FFMPEG_PATH
        )
    ) {

        throw new Error(
            `FFmpeg folder not found at:\n${FFMPEG_PATH}`
        );

    }


    // -------------------------------------------------
    // Check ffmpeg.exe
    // -------------------------------------------------

    const ffmpegExe =
        path.join(
            FFMPEG_PATH,
            "ffmpeg.exe"
        );


    if (
        !fs.existsSync(
            ffmpegExe
        )
    ) {

        throw new Error(
            `ffmpeg.exe not found at:\n${ffmpegExe}`
        );

    }


    return FFMPEG_PATH;

}


// =====================================================
// CHECK DENO
// =====================================================

function getDenoRuntime() {

    if (
        !DENO_PATH
    ) {

        return "deno";

    }


    if (
        !fs.existsSync(
            DENO_PATH
        )
    ) {

        throw new Error(
            `Deno executable not found at:\n${DENO_PATH}`
        );

    }


    return DENO_PATH;

}


// =====================================================
// BUILD COMMON ARGUMENTS
// =====================================================

function buildCommonArgs() {

    const args = [];


    // =================================================
    // PLUGIN DIRECTORY
    // =================================================

    if (
        fs.existsSync(
            YTDLP_PLUGIN_DIR
        )
    ) {

        args.push(
            "--plugin-dirs",
            YTDLP_PLUGIN_DIR
        );

    }


    // =================================================
    // YOUTUBE ANDROID CLIENT
    // =================================================
    //
    // THIS IS THE IMPORTANT FIX.
    //
    // Our successful PowerShell command was:
    //
    // yt-dlp --verbose
    // --extractor-args "youtube:player_client=android"
    // -f 18
    //
    // =================================================

    args.push(
        "--extractor-args",
        "youtube:player_client=android"
    );


    // =================================================
    // PO TOKEN HTTP PROVIDER
    // =================================================

    args.push(
        "--extractor-args",
        `youtubepot-bgutilhttp:base_url=${POT_BASE_URL}`
    );


    // =================================================
    // PO TOKEN SCRIPT PROVIDER
    // =================================================

    if (
        fs.existsSync(
            POT_SCRIPT_PATH
        )
    ) {

        args.push(
            "--extractor-args",
            `youtubepot-bgutilscript:script_path=${POT_SCRIPT_PATH}`
        );

    }


    // =================================================
    // DENO JAVASCRIPT RUNTIME
    // =================================================

    const denoRuntime =
        getDenoRuntime();


    args.push(
        "--js-runtimes",
        `deno:${denoRuntime}`
    );


    // =================================================
    // FFMPEG
    // =================================================

    const ffmpegPath =
        getFFmpegPath();


    if (
        ffmpegPath
    ) {

        args.push(
            "--ffmpeg-location",
            ffmpegPath
        );

    }


    // =================================================
    // RETRIES
    // =================================================

    args.push(
        "--retries",
        "3"
    );


    args.push(
        "--fragment-retries",
        "3"
    );


    args.push(
        "--extractor-retries",
        "3"
    );


    // =================================================
    // SOCKET TIMEOUT
    // =================================================

    args.push(
        "--socket-timeout",
        "30"
    );


    // =================================================
    // NO PLAYLIST
    // =================================================

    args.push(
        "--no-playlist"
    );


    // =================================================
    // CONTINUE DOWNLOAD
    // =================================================

    args.push(
        "--continue"
    );


    // =================================================
    // SAFE FILENAMES
    // =================================================

    args.push(
        "--restrict-filenames"
    );


    return args;

}


// =====================================================
// RUN YT-DLP
// =====================================================

function runYtDlp(
    args
) {

    return new Promise(
        (
            resolve,
            reject
        ) => {

            let executable;


            try {

                executable =
                    getYtDlpExecutable();

            }

            catch (error) {

                reject(error);

                return;

            }


            console.log(
                "================================="
            );

            console.log(
                "YT-DLP START"
            );

            console.log(
                "Executable:",
                executable
            );

            console.log(
                "Arguments:",
                args.join(" ")
            );

            console.log(
                "================================="
            );


            // =================================================
            // START PROCESS
            // =================================================

            const child =
                spawn(
                    executable,
                    args,
                    {
                        windowsHide: true
                    }
                );


            let stdout = "";

            let stderr = "";


            // =================================================
            // STDOUT
            // =================================================

            child.stdout.on(
                "data",
                data => {

                    const text =
                        data.toString();


                    stdout += text;


                    console.log(
                        "[yt-dlp]",
                        text.trim()
                    );

                }
            );


            // =================================================
            // STDERR
            // =================================================

            child.stderr.on(
                "data",
                data => {

                    const text =
                        data.toString();


                    stderr += text;


                    console.error(
                        "[yt-dlp]",
                        text.trim()
                    );

                }
            );


            // =================================================
            // PROCESS ERROR
            // =================================================

            child.on(
                "error",
                error => {

                    console.error(
                        "yt-dlp process error:",
                        error
                    );


                    reject(
                        new Error(
                            `Unable to start yt-dlp: ${error.message}`
                        )
                    );

                }
            );


            // =================================================
            // PROCESS CLOSE
            // =================================================

            child.on(
                "close",
                code => {

                    console.log(
                        "yt-dlp exited with code:",
                        code
                    );


                    if (
                        code !== 0
                    ) {

                        const errorText =
                            stderr.trim() ||
                            stdout.trim() ||
                            `yt-dlp exited with code ${code}`;


                        reject(
                            new Error(
                                errorText
                            )
                        );

                        return;

                    }


                    resolve({
                        stdout,
                        stderr
                    });

                }
            );

        }
    );

}


// =====================================================
// FIND DOWNLOADED FILE
// =====================================================

function findDownloadedFile(
    outputDir,
    beforeFiles = []
) {

    if (
        !fs.existsSync(
            outputDir
        )
    ) {

        throw new Error(
            "Output directory does not exist."
        );

    }


    const files =
        fs.readdirSync(
            outputDir
        );


    const validFiles =
        files.filter(
            file => {

                const fullPath =
                    path.join(
                        outputDir,
                        file
                    );


                // -------------------------------------------------
                // Ignore folders
                // -------------------------------------------------

                if (
                    !fs.statSync(
                        fullPath
                    ).isFile()
                ) {

                    return false;

                }


                // -------------------------------------------------
                // Ignore temporary files
                // -------------------------------------------------

                if (
                    file.endsWith(
                        ".part"
                    )
                ) {

                    return false;

                }


                if (
                    file.endsWith(
                        ".ytdl"
                    )
                ) {

                    return false;

                }


                return true;

            }
        );


    // =================================================
    // NEW FILES
    // =================================================

    const newFiles =
        validFiles.filter(
            file =>
                !beforeFiles.includes(
                    file
                )
        );


    const candidates =
        newFiles.length > 0
            ? newFiles
            : validFiles;


    if (
        candidates.length === 0
    ) {

        throw new Error(
            "yt-dlp completed but no output file was found."
        );

    }


    // =================================================
    // NEWEST FILE
    // =================================================

    candidates.sort(
        (
            a,
            b
        ) => {

            const aPath =
                path.join(
                    outputDir,
                    a
                );


            const bPath =
                path.join(
                    outputDir,
                    b
                );


            return (
                fs.statSync(
                    bPath
                ).mtimeMs -
                fs.statSync(
                    aPath
                ).mtimeMs
            );

        }
    );


    return path.join(
        outputDir,
        candidates[0]
    );

}


// =====================================================
// VERIFY OUTPUT
// =====================================================

function verifyOutputFile(
    outputPath,
    type
) {

    if (
        !fs.existsSync(
            outputPath
        )
    ) {

        throw new Error(
            `${type} download completed but file does not exist.`
        );

    }


    const stats =
        fs.statSync(
            outputPath
        );


    if (
        !stats.isFile()
    ) {

        throw new Error(
            `${type} output is not a file.`
        );

    }


    if (
        stats.size <= 0
    ) {

        throw new Error(
            `${type} downloaded file is empty.`
        );

    }


    return stats;

}


// =====================================================
// DOWNLOAD VIDEO
// =====================================================

async function downloadVideoFromLink(
    videoUrl,
    outputDir
) {

    // -------------------------------------------------
    // Validate URL
    // -------------------------------------------------

    if (
        !videoUrl ||
        typeof videoUrl !== "string"
    ) {

        throw new Error(
            "Video URL is required."
        );

    }


    // -------------------------------------------------
    // Validate output directory
    // -------------------------------------------------

    if (
        !outputDir
    ) {

        throw new Error(
            "Output directory is required."
        );

    }


    videoUrl =
        videoUrl.trim();


    // =================================================
    // CREATE OUTPUT DIRECTORY
    // =================================================

    fs.mkdirSync(
        outputDir,
        {
            recursive: true
        }
    );


    // =================================================
    // EXISTING FILES
    // =================================================

    const beforeFiles =
        fs.readdirSync(
            outputDir
        );


    // =================================================
    // OUTPUT TEMPLATE
    // =================================================

    const outputTemplate =
        path.join(
            outputDir,
            "%(title)s.%(ext)s"
        );


    // =================================================
    // COMMON ARGUMENTS
    // =================================================

    const args =
        buildCommonArgs();


    // =================================================
    // VIDEO FORMAT
    // =================================================
    //
    // IMPORTANT:
    //
    // Format 18 was successfully tested from PowerShell.
    //
    // It is a progressive MP4 containing video + audio.
    //
    // Therefore we DO NOT use:
    //
    // bestvideo*+bestaudio
    //
    // and we DO NOT force a merge.
    //
    // =================================================

    args.push(
        "-f",
        "18"
    );


    // =================================================
    // OUTPUT
    // =================================================

    args.push(
        "-o",
        outputTemplate
    );


    // =================================================
    // URL
    // =================================================

    args.push(
        videoUrl
    );


    // =================================================
    // RUN
    // =================================================

    await runYtDlp(
        args
    );


    // =================================================
    // FIND OUTPUT
    // =================================================

    const outputPath =
        findDownloadedFile(
            outputDir,
            beforeFiles
        );


    // =================================================
    // VERIFY
    // =================================================

    const stats =
        verifyOutputFile(
            outputPath,
            "Video"
        );


    // =================================================
    // SUCCESS LOG
    // =================================================

    console.log(
        "================================="
    );

    console.log(
        "VIDEO DOWNLOAD SUCCESS"
    );

    console.log(
        "Output:",
        outputPath
    );

    console.log(
        "Size:",
        stats.size
    );

    console.log(
        "================================="
    );


    return outputPath;

}


// =====================================================
// DOWNLOAD AUDIO
// =====================================================

async function downloadAudioFromLink(
    videoUrl,
    outputDir
) {

    // -------------------------------------------------
    // Validate URL
    // -------------------------------------------------

    if (
        !videoUrl ||
        typeof videoUrl !== "string"
    ) {

        throw new Error(
            "Video URL is required."
        );

    }


    // -------------------------------------------------
    // Validate output directory
    // -------------------------------------------------

    if (
        !outputDir
    ) {

        throw new Error(
            "Output directory is required."
        );

    }


    videoUrl =
        videoUrl.trim();


    // =================================================
    // CREATE OUTPUT DIRECTORY
    // =================================================

    fs.mkdirSync(
        outputDir,
        {
            recursive: true
        }
    );


    // =================================================
    // EXISTING FILES
    // =================================================

    const beforeFiles =
        fs.readdirSync(
            outputDir
        );


    // =================================================
    // OUTPUT TEMPLATE
    // =================================================

    const outputTemplate =
        path.join(
            outputDir,
            "%(title)s.%(ext)s"
        );


    // =================================================
    // COMMON ARGUMENTS
    // =================================================

    const args =
        buildCommonArgs();


    // =================================================
    // AUDIO FORMAT
    // =================================================
    //
    // Use best available audio.
    //
    // Android client is already configured
    // in buildCommonArgs().
    //
    // =================================================

    args.push(
        "-f",
        "bestaudio/best"
    );


    // =================================================
    // EXTRACT AUDIO
    // =================================================

    args.push(
        "-x"
    );


    // =================================================
    // MP3
    // =================================================

    args.push(
        "--audio-format",
        "mp3"
    );


    // =================================================
    // AUDIO QUALITY
    // =================================================

    args.push(
        "--audio-quality",
        "0"
    );


    // =================================================
    // OUTPUT
    // =================================================

    args.push(
        "-o",
        outputTemplate
    );


    // =================================================
    // URL
    // =================================================

    args.push(
        videoUrl
    );


    // =================================================
    // RUN
    // =================================================

    await runYtDlp(
        args
    );


    // =================================================
    // FIND OUTPUT
    // =================================================

    const outputPath =
        findDownloadedFile(
            outputDir,
            beforeFiles
        );


    // =================================================
    // VERIFY
    // =================================================

    const stats =
        verifyOutputFile(
            outputPath,
            "Audio"
        );


    // =================================================
    // SUCCESS LOG
    // =================================================

    console.log(
        "================================="
    );

    console.log(
        "AUDIO DOWNLOAD SUCCESS"
    );

    console.log(
        "Output:",
        outputPath
    );

    console.log(
        "Size:",
        stats.size
    );

    console.log(
        "================================="
    );


    return outputPath;

}


// =====================================================
// GENERIC LINK DOWNLOADER
// =====================================================

async function downloadLink(
    videoUrl,
    outputDir,
    type = "video"
) {

    if (
        !videoUrl ||
        typeof videoUrl !== "string"
    ) {

        throw new Error(
            "Video URL is required."
        );

    }


    // =================================================
    // AUDIO
    // =================================================

    if (
        type === "audio"
    ) {

        return await downloadAudioFromLink(
            videoUrl,
            outputDir
        );

    }


    // =================================================
    // VIDEO
    // =================================================

    return await downloadVideoFromLink(
        videoUrl,
        outputDir
    );

}


// =====================================================
// EXPORTS
// =====================================================

module.exports = {

    downloadLink,

    downloadVideoFromLink,

    downloadAudioFromLink

};