const fs = require("fs");
const path = require("path");
const os = require("os");
const { pathToFileURL } = require("url");
const { execFile } = require("child_process");

const IS_WINDOWS = process.platform === "win32";

const CONVERSION_TIMEOUT = 10 * 60 * 1000; // 10 minutes
const FILE_WAIT_TIMEOUT = 60 * 1000;       // 60 seconds
const MIN_PDF_SIZE = 100;
const MAX_BUFFER = 50 * 1024 * 1024;
const POWERPOINT_ATTEMPTS = 2;

// LibreOffice is NOT used on a machine that has PowerPoint unless explicitly
// enabled (it renders differently and would hide PowerPoint failures).
const ENV_ALLOW_LIBREOFFICE_FALLBACK =
    process.env.ZFILEO_PPT_ALLOW_LIBREOFFICE_FALLBACK === "1";

// If set, the conversion FAILS instead of silently using LibreOffice when
// PowerPoint is not installed / not on Windows. Recommended in production
// when visual fidelity matters more than "always produce something".
const ENV_REQUIRE_POWERPOINT =
    process.env.ZFILEO_PPT_REQUIRE_POWERPOINT === "1";

// PDF export intent for ExportAsFixedFormat:
//   2 = ppFixedFormatIntentPrint  -> "Standard (publishing online and printing)"
//   1 = ppFixedFormatIntentScreen -> "Minimum size", downsamples images
// Intent affects image quality / file size, NOT text layout.
const ENV_PDF_INTENT = process.env.ZFILEO_PPT_PDF_INTENT === "1" ? 1 : 2;

// Diagnostic A/B switch: open the deck with a (minimized) PowerPoint window.
const ENV_WITH_WINDOW = process.env.ZFILEO_PPT_WITH_WINDOW === "1";


// ============================================================
// HELPERS
// ============================================================

function sanitizeBaseName(name) {
    return String(name || "output")
        .replace(/\.[^/.]+$/, "")
        .replace(/[<>:"/\\|?*\x00-\x1F]/g, "_")
        .replace(/\s+/g, " ")
        .trim()
        .replace(/[. ]+$/g, "")
        .slice(0, 180) || "output";
}

function waitForFile(filePath, timeout = FILE_WAIT_TIMEOUT) {
    return new Promise((resolve, reject) => {
        const start = Date.now();

        const check = () => {
            try {
                if (fs.existsSync(filePath)) {
                    const stat = fs.statSync(filePath);
                    if (stat.isFile() && stat.size >= MIN_PDF_SIZE) {
                        return resolve(true);
                    }
                }
            } catch (_) {
                // File may still be writing.
            }

            if (Date.now() - start >= timeout) {
                return reject(new Error(`Timed out waiting for PDF: ${filePath}`));
            }

            setTimeout(check, 300);
        };

        check();
    });
}

function isValidPdf(filePath) {
    try {
        if (!fs.existsSync(filePath)) return false;

        const stat = fs.statSync(filePath);
        if (!stat.isFile() || stat.size < MIN_PDF_SIZE) return false;

        const fd = fs.openSync(filePath, "r");

        try {
            const header = Buffer.alloc(5);
            fs.readSync(fd, header, 0, 5, 0);
            if (header.toString("ascii") !== "%PDF-") return false;

            const tailLength = Math.min(stat.size, 4096);
            const tailBuffer = Buffer.alloc(tailLength);
            fs.readSync(fd, tailBuffer, 0, tailLength, stat.size - tailLength);

            return tailBuffer.toString("latin1").includes("%%EOF");
        } finally {
            fs.closeSync(fd);
        }
    } catch (_) {
        return false;
    }
}

function removeIfExists(filePath) {
    try {
        if (filePath && fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
        }
    } catch (_) {
        // Ignore cleanup errors.
    }
}

function removeDirIfExists(dirPath) {
    try {
        if (dirPath && fs.existsSync(dirPath)) {
            fs.rmSync(dirPath, { recursive: true, force: true });
        }
    } catch (_) {
        // Ignore cleanup errors.
    }
}

function moveFile(from, to) {
    try {
        fs.renameSync(from, to);
    } catch (err) {
        if (err && err.code === "EXDEV") {
            fs.copyFileSync(from, to);
            fs.unlinkSync(from);
        } else {
            throw err;
        }
    }
}

function runProcess(command, args, options = {}) {
    return new Promise((resolve, reject) => {
        const timeout =
            typeof options.timeout === "number"
                ? options.timeout
                : CONVERSION_TIMEOUT;

        execFile(
            command,
            args,
            {
                windowsHide: true,
                maxBuffer: MAX_BUFFER,
                ...options,
                timeout
            },
            (error, stdout, stderr) => {
                if (error) {
                    const message = [
                        error.message,
                        stderr ? String(stderr).trim() : "",
                        stdout ? String(stdout).trim() : ""
                    ]
                        .filter(Boolean)
                        .join("\n");

                    const err = new Error(message || "Process failed.");
                    err.code = error.code;
                    err.killed = error.killed;
                    err.signal = error.signal;
                    return reject(err);
                }

                resolve({
                    stdout: stdout || "",
                    stderr: stderr || ""
                });
            }
        ).on("error", reject);
    });
}


// ============================================================
// POWERPOINT: SERIALIZED ACCESS
// ============================================================

let powerPointQueue = Promise.resolve();

function runExclusive(task) {
    const run = powerPointQueue.then(task);
    powerPointQueue = run.then(() => {}, () => {});
    return run;
}

async function killStrayPowerPoint() {
    if (!IS_WINDOWS) return;
    try {
        await runProcess(
            "taskkill.exe",
            ["/F", "/IM", "POWERPNT.EXE", "/T"],
            { timeout: 15000 }
        );
    } catch (_) {
        // Nothing to kill, or already gone.
    }
}


// ============================================================
// ENGINE 1: MICROSOFT POWERPOINT (COM)
// ============================================================

// NOTE: every operator / parameter below is followed by a space on purpose
// (e.g. "-eq $x", "-LiteralPath $outputPath") so the script never depends on
// PowerShell's lenient tokenizing.
const POWERSHELL_SCRIPT = [
    "$ErrorActionPreference = 'Stop'",
    "$inputPath = $env:ZFILEO_INPUT",
    "$outputPath = $env:ZFILEO_OUTPUT",
    "$intent = 2",
    "if ($env:ZFILEO_INTENT -eq '1') { $intent = 1 }",
    "$windowFlag = 0",
    "if ($env:ZFILEO_WITH_WINDOW -eq '1') { $windowFlag = -1 }",
    "if (-not $inputPath) { throw 'Input PowerPoint path is missing.' }",
    "if (-not $outputPath) { throw 'Output PDF path is missing.' }",
    "if ($null -eq [type]::GetTypeFromProgID('PowerPoint.Application')) { Write-Output 'ZFILEO_POWERPOINT_NOT_INSTALLED'; exit 3 }",
    "$missing = [System.Reflection.Missing]::Value",
    "$powerPoint = $null",
    "$presentation = $null",
    "$method = ''",
    // PowerPoint is a single-instance COM server. If a PowerPoint is already
    // running (e.g. a developer has a deck open), New-Object attaches to it and
    // we must NOT Quit() it afterwards.
    "$wasRunning = $null -ne (Get-Process -Name POWERPNT -ErrorAction SilentlyContinue)",
    "try {",
    "    $powerPoint = New-Object -ComObject PowerPoint.Application",
    // ppAlertsNone = 2
    "    try { $powerPoint.DisplayAlerts = 2 } catch { }",
    // Open(FileName, ReadOnly=msoTrue, Untitled=msoFalse, WithWindow=0 or -1)
    "    $presentation = $powerPoint.Presentations.Open($inputPath, -1, 0, $windowFlag)",
    "    if ($null -eq $presentation) { throw 'PowerPoint could not open the presentation.' }",
    "    if ($windowFlag -eq -1) { try { $powerPoint.WindowState = 2 } catch { } }",
    // Diagnostic: fonts used by the deck that are neither embedded nor installed.
    // PowerPoint silently substitutes these, which changes glyph widths and is a
    // classic cause of "text wraps differently / boxes look different".
    "    try {",
    "        Add-Type -AssemblyName System.Drawing",
    "        $installed = New-Object System.Drawing.Text.InstalledFontCollection",
    "        $have = @{}",
    "        foreach ($fam in $installed.Families) { $have[$fam.Name.ToLowerInvariant()] = $true }",
    "        $absent = New-Object System.Collections.Generic.List[string]",
    "        foreach ($f in $presentation.Fonts) {",
    "            $n = [string]$f.Name",
    "            if ($n -and -not $n.StartsWith('+') -and -not ($f.Embedded -eq -1) -and -not $have.ContainsKey($n.ToLowerInvariant())) { $absent.Add($n) }",
    "        }",
    "        if ($absent.Count -gt 0) { Write-Output ('ZFILEO_MISSING_FONTS:' + ($absent -join '|')) }",
    "    } catch { }",
    "    try {",
    // ExportAsFixedFormat(Path, FixedFormatType=2 PDF, Intent, FrameSlides=0,
    //   HandoutOrder=1, OutputType=1 slides, PrintHiddenSlides=0, PrintRange,
    //   RangeType=1 all, SlideShowName='', IncludeDocProperties=-1,
    //   KeepIRMSettings=-1, DocStructureTags=-1, BitmapMissingFonts=-1,
    //   UseISO19005_1=0, ExternalExporter)
    "        $presentation.ExportAsFixedFormat($outputPath, 2, $intent, 0, 1, 1, 0, $missing, 1, '', -1, -1, -1, -1, 0, $missing)",
    "        $method = 'ExportAsFixedFormat'",
    "    } catch {",
    "        Write-Output ('ZFILEO_EXPORT_FAILED: ' + $_.Exception.Message)",
    "        if (Test-Path -LiteralPath $outputPath) { Remove-Item -LiteralPath $outputPath -Force -ErrorAction SilentlyContinue }",
    // Same PowerPoint renderer, different entry point (ppSaveAsPDF = 32).
    "        $presentation.SaveAs($outputPath, 32)",
    "        $method = 'SaveAs'",
    "    }",
    "    if (-not (Test-Path -LiteralPath $outputPath)) { throw 'PowerPoint did not create the PDF.' }",
    "    if ((Get-Item -LiteralPath $outputPath).Length -lt 100) { throw 'PowerPoint created an invalid PDF.' }",
    "    Write-Output ('ZFILEO_POWERPOINT_SUCCESS:' + $method)",
    "} finally {",
    "    if ($null -ne $presentation) {",
    "        try { $presentation.Close() } catch { }",
    "        try { [System.Runtime.InteropServices.Marshal]::ReleaseComObject($presentation) | Out-Null } catch { }",
    "    }",
    "    if ($null -ne $powerPoint) {",
    "        if (-not $wasRunning) { try { $powerPoint.Quit() } catch { } }",
    "        try { [System.Runtime.InteropServices.Marshal]::ReleaseComObject($powerPoint) | Out-Null } catch { }",
    "    }",
    "    [GC]::Collect()",
    "    [GC]::WaitForPendingFinalizers()",
    "    [GC]::Collect()",
    "    [GC]::WaitForPendingFinalizers()",
    "}"
].join("\r\n");

async function convertWithPowerPoint(inputPath, outputPath, psOptions = {}) {
    if (!IS_WINDOWS) {
        throw new Error("Microsoft PowerPoint PDF export requires Windows.");
    }

    const input = path.resolve(inputPath);
    const output = path.resolve(outputPath);
    const intent = psOptions.pdfIntent === 1 ? 1 : 2;
    const withWindow = psOptions.withWindow === true;

    const tempScript = path.join(
        os.tmpdir(),
        `ZFileo-PPT-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2)}.ps1`
    );

    // UTF-8 BOM so Windows PowerShell 5.1 reads the script reliably.
    fs.writeFileSync(tempScript, "\uFEFF" + POWERSHELL_SCRIPT, "utf8");

    try {
        let stdout = "";

        try {
            const result = await runProcess(
                "powershell.exe",
                [
                    "-NoLogo",
                    "-NoProfile",
                    "-NonInteractive",
                    "-ExecutionPolicy", "Bypass",
                    "-File", tempScript
                ],
                {
                    timeout: CONVERSION_TIMEOUT,
                    env: {
                        ...process.env,
                        ZFILEO_INPUT: input,
                        ZFILEO_OUTPUT: output,
                        ZFILEO_INTENT: String(intent),
                        ZFILEO_WITH_WINDOW: withWindow ? "1" : "0"
                    }
                }
            );
            stdout = result.stdout;
        } catch (error) {
            if (String(error.message).includes("ZFILEO_POWERPOINT_NOT_INSTALLED")) {
                const notInstalled = new Error("Microsoft PowerPoint is not installed.");
                notInstalled.code = "POWERPOINT_NOT_INSTALLED";
                throw notInstalled;
            }
            throw error;
        }

        await waitForFile(output);

        if (!isValidPdf(output)) {
            throw new Error("PowerPoint generated a PDF, but PDF validation failed.");
        }

        const success = /ZFILEO_POWERPOINT_SUCCESS:(\w+)/.exec(stdout);
        const fonts = /ZFILEO_MISSING_FONTS:([^\r\n]*)/.exec(stdout);
        const exportFailed = /ZFILEO_EXPORT_FAILED:([^\r\n]*)/.exec(stdout);

        return {
            path: output,
            engine: "powerpoint",
            method: success ? success[1] : "unknown",
            intent,
            withWindow,
            missingFonts: fonts
                ? fonts[1].split("|").map((s) => s.trim()).filter(Boolean)
                : [],
            exportError: exportFailed ? exportFailed[1].trim() : null
        };
    } finally {
        removeIfExists(tempScript);
    }
}


// ============================================================
// ENGINE 2: LIBREOFFICE
// ============================================================

function findLibreOfficePath() {
    if (IS_WINDOWS) {
        const candidates = [
            "C:\\Program Files\\LibreOffice\\program\\soffice.exe",
            "C:\\Program Files (x86)\\LibreOffice\\program\\soffice.exe"
        ];

        for (const candidate of candidates) {
            if (fs.existsSync(candidate)) return candidate;
        }

        return "soffice.exe";
    }

    return "soffice";
}

async function convertWithLibreOffice(inputPath, workDir, outputPath) {
    const libreOfficePath = findLibreOfficePath();
    const input = path.resolve(inputPath);
    const output = path.resolve(outputPath);

    const generatedPdf = path.join(
        workDir,
        `${path.basename(input, path.extname(input))}.pdf`
    );

    const profileDir = path.join(
        os.tmpdir(),
        `ZFileo-LO-profile-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2)}`
    );

    fs.mkdirSync(profileDir, { recursive: true });
    removeIfExists(generatedPdf);

    try {
        await runProcess(
            libreOfficePath,
            [
                "--headless",
                "--invisible",
                "--nodefault",
                "--nologo",
                "--nofirststartwizard",
                `-env:UserInstallation=${pathToFileURL(profileDir).href}`,
                "--convert-to", "pdf:impress_pdf_Export",
                "--outdir", workDir,
                input
            ],
            { timeout: CONVERSION_TIMEOUT, cwd: workDir }
        );

        await waitForFile(generatedPdf);

        if (!isValidPdf(generatedPdf)) {
            throw new Error("LibreOffice generated an invalid PDF.");
        }

        if (path.resolve(generatedPdf) !== output) {
            removeIfExists(output);
            moveFile(generatedPdf, output);
        }

        if (!isValidPdf(output)) {
            throw new Error("Final LibreOffice PDF failed validation.");
        }

        return { path: output, engine: "libreoffice", method: "convert-to" };
    } finally {
        removeIfExists(generatedPdf);
        removeDirIfExists(profileDir);
    }
}


// ============================================================
// MAIN CONVERTER
// ============================================================

async function convertPptToPdf(
    inputPath,
    outputDir,
    originalFileName,
    options = {}
) {
    if (!inputPath) {
        throw new Error("Input PowerPoint file is required.");
    }

    if (!outputDir) {
        throw new Error("Output directory is required.");
    }

    if (!fs.existsSync(inputPath)) {
        throw new Error("Input PowerPoint file does not exist.");
    }

    fs.mkdirSync(outputDir, { recursive: true });

    const allowed = new Set([".ppt", ".pptx"]);
    const inputExtension = path.extname(inputPath).toLowerCase();
    const originalExtension = path.extname(originalFileName || "").toLowerCase();

    const extension = allowed.has(inputExtension)
        ? inputExtension
        : allowed.has(originalExtension)
            ? originalExtension
            : "";

    if (!extension) {
        throw new Error("Only .ppt and .pptx files are supported.");
    }

    const sourceName = originalFileName || path.basename(inputPath);
    const baseName = sanitizeBaseName(sourceName);
    const finalOutputPath = path.join(outputDir, `ZFileo_${baseName}.pdf`);

    removeIfExists(finalOutputPath);

    const allowLibreOfficeFallback =
        typeof options.allowLibreOfficeFallback === "boolean"
            ? options.allowLibreOfficeFallback
            : ENV_ALLOW_LIBREOFFICE_FALLBACK;

    const requirePowerPoint =
        typeof options.requirePowerPoint === "boolean"
            ? options.requirePowerPoint
            : ENV_REQUIRE_POWERPOINT;

    const psOptions = {
        pdfIntent: options.pdfIntent === 1 || options.pdfIntent === 2
            ? options.pdfIntent
            : ENV_PDF_INTENT,
        withWindow: typeof options.withWindow === "boolean"
            ? options.withWindow
            : ENV_WITH_WINDOW
    };

    const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "ZFileo-ppt-"));
    const workInput = path.join(workDir, `input${extension}`);
    const workPdf = path.join(workDir, "output.pdf");

    try {
        fs.copyFileSync(inputPath, workInput);

        let result = null;
        let powerPointError = null;
        let powerPointAvailable = IS_WINDOWS;

        // ---------------- ENGINE 1: POWERPOINT ----------------
        if (IS_WINDOWS) {
            for (let attempt = 1; attempt <= POWERPOINT_ATTEMPTS; attempt++) {
                try {
                    console.log(
                        `[ZFileo] PPT -> PDF: Microsoft PowerPoint (attempt ${attempt}/${POWERPOINT_ATTEMPTS})...`
                    );

                    result = await runExclusive(() =>
                        convertWithPowerPoint(workInput, workPdf, psOptions)
                    );

                    console.log(
                        `[ZFileo] PPT -> PDF: PowerPoint export successful ` +
                        `(method=${result.method}, intent=${result.intent}, window=${result.withWindow}).`
                    );

                    if (result.exportError) {
                        console.warn(
                            "[ZFileo] PPT -> PDF: ExportAsFixedFormat failed, SaveAs was used instead:",
                            result.exportError
                        );
                    }

                    if (result.missingFonts.length) {
                        console.warn(
                            "[ZFileo] PPT -> PDF: fonts not installed and not embedded " +
                            "(PowerPoint substituted them, text metrics will differ): " +
                            result.missingFonts.join(", ")
                        );
                    }
                    break;
                } catch (error) {
                    if (error && error.code === "POWERPOINT_NOT_INSTALLED") {
                        powerPointAvailable = false;
                        console.warn("[ZFileo] PowerPoint is not installed on this machine.");
                        break;
                    }

                    powerPointError = error;
                    console.warn(
                        `[ZFileo] PowerPoint export failed (attempt ${attempt}):`,
                        error.message
                    );

                    removeIfExists(workPdf);
                    await killStrayPowerPoint();
                }
            }
        }

        // ---------------- ENGINE 2: LIBREOFFICE ----------------
        if (!result) {
            if (powerPointAvailable && !allowLibreOfficeFallback) {
                throw new Error(
                    "PPT to PDF conversion failed in Microsoft PowerPoint " +
                    "(LibreOffice fallback is disabled to preserve visual fidelity). " +
                    (powerPointError ? powerPointError.message : "")
                );
            }

            if (requirePowerPoint) {
                throw new Error(
                    "Microsoft PowerPoint is required for PPT to PDF conversion " +
                    "but is not available on this machine " +
                    "(ZFILEO_PPT_REQUIRE_POWERPOINT is enabled; LibreOffice will not be used)."
                );
            }

            console.warn(
                "[ZFileo] PPT -> PDF: *** USING LIBREOFFICE RENDERER *** " +
                "(layout, fonts, vertical text, autofit and rotation may differ from PowerPoint)."
            );

            try {
                result = await convertWithLibreOffice(workInput, workDir, workPdf);
                console.log("[ZFileo] PPT -> PDF: LibreOffice export successful.");
            } catch (error) {
                console.error("[ZFileo] PPT -> PDF: LibreOffice conversion failed:", error.message);
                throw new Error(`PPT to PDF conversion failed. ${error.message}`);
            }
        }

        if (typeof options.onEngine === "function") {
            try {
                options.onEngine({
                    engine: result.engine,
                    method: result.method,
                    missingFonts: result.missingFonts || [],
                    exportError: result.exportError || null
                });
            } catch (_) {
                // Never let a callback break the conversion.
            }
        }

        // ---------------- PUBLISH RESULT ----------------
        removeIfExists(finalOutputPath);
        moveFile(result.path, finalOutputPath);

        if (!isValidPdf(finalOutputPath)) {
            removeIfExists(finalOutputPath);
            throw new Error("Final PDF failed validation.");
        }

        return finalOutputPath;
    } catch (error) {
        removeIfExists(finalOutputPath);
        throw error;
    } finally {
        removeDirIfExists(workDir);
    }
}

module.exports = {
    convertPptToPdf
};