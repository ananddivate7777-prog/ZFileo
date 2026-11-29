// =====================================================
// ZFileo - PDF TO IMAGE
// =====================================================

(() => {

    "use strict";


    // =================================================
    // VARIABLES
    // =================================================

    let selectedFile = null;
    let convertedResult = null;

    let previewFiles = [];
    let currentPreviewIndex = 0;


    // =================================================
    // INITIALIZE
    // =================================================

    function initPdfToImage() {

        const dropArea =
            document.getElementById("dropArea");

        const fileInput =
            document.getElementById("fileInput");

        const chooseBtn =
            document.getElementById("chooseBtn");

        const convertBtn =
            document.getElementById("convertBtn");

        const fileList =
            document.getElementById("fileList");

        const fileInfo =
            document.getElementById("fileInfo");

        const toolInfo =
            document.getElementById("toolInfo");

        // IMPORTANT:
        // HTML ID = pdfImageFormat
        const imageFormat =
            document.getElementById("pdfImageFormat");


        console.log("=================================");
        console.log("PDF TO IMAGE JS LOADED");
        console.log("dropArea:", dropArea);
        console.log("fileInput:", fileInput);
        console.log("chooseBtn:", chooseBtn);
        console.log("convertBtn:", convertBtn);
        console.log("imageFormat:", imageFormat);
        console.log("=================================");


        // =================================================
        // REQUIRED ELEMENT CHECK
        // =================================================

        if (
            !dropArea ||
            !fileInput ||
            !chooseBtn ||
            !convertBtn ||
            !fileList ||
            !fileInfo ||
            !imageFormat
        ) {

            console.error(
                "PDF TO IMAGE: Required HTML element missing."
            );

            return;

        }


        // =================================================
        // CHOOSE FILE
        // =================================================

        chooseBtn.onclick = () => {

            fileInput.click();

        };


        // =================================================
        // FILE SELECT
        // =================================================

        fileInput.onchange = () => {

            if (!fileInput.files.length) {
                return;
            }


            const file =
                fileInput.files[0];


            if (!isPdf(file)) {

                alert(
                    "Please select a PDF file."
                );

                fileInput.value = "";

                return;

            }


            selectedFile = file;

            convertedResult = null;

            displayFile();

            fileInput.value = "";

        };


        // =================================================
        // DRAG ENTER / OVER
        // =================================================

        dropArea.addEventListener(
            "dragenter",
            handleDrag
        );

        dropArea.addEventListener(
            "dragover",
            handleDrag
        );


        function handleDrag(event) {

            event.preventDefault();
            event.stopPropagation();

            dropArea.classList.add("drag");

        }


        // =================================================
        // DRAG LEAVE
        // =================================================

        dropArea.addEventListener(
            "dragleave",
            event => {

                event.preventDefault();
                event.stopPropagation();

                dropArea.classList.remove("drag");

            }
        );


        // =================================================
        // DROP
        // =================================================

        dropArea.addEventListener(
            "drop",
            event => {

                event.preventDefault();
                event.stopPropagation();

                dropArea.classList.remove("drag");


                const files =
                    Array.from(
                        event.dataTransfer.files
                    );


                if (!files.length) {
                    return;
                }


                const file =
                    files[0];


                if (!isPdf(file)) {

                    alert(
                        "Please drop a PDF file."
                    );

                    return;

                }


                selectedFile = file;

                convertedResult = null;

                displayFile();

            }
        );


        // =================================================
        // PDF CHECK
        // =================================================

        function isPdf(file) {

            return (
                file &&
                (
                    file.type === "application/pdf" ||
                    file.name
                        .toLowerCase()
                        .endsWith(".pdf")
                )
            );

        }


        // =================================================
        // DISPLAY FILE
        // =================================================

        function displayFile() {

            if (!selectedFile) {

                fileList.innerHTML = "";

                fileInfo.textContent =
                    "Selected: 0 MB / 1024 MB";

                return;

            }


            const sizeMB =
                selectedFile.size /
                (1024 * 1024);


            fileList.innerHTML = `

                <div class="file-item">

                    <span>

                        <i class="fa-solid fa-file-pdf"></i>

                        ${escapeHTML(
                            selectedFile.name
                        )}

                    </span>

                    <sup
                        class="remove-btn"
                        id="removeFileBtn"
                        title="Remove file"
                    >

                        ✖

                    </sup>

                </div>

            `;


            fileInfo.textContent =
                `Selected: ${sizeMB.toFixed(2)} MB / 1024 MB`;


            const removeBtn =
                document.getElementById(
                    "removeFileBtn"
                );


            if (removeBtn) {

                removeBtn.onclick =
                    removeFile;

            }

        }


        // =================================================
        // REMOVE FILE
        // =================================================

        function removeFile() {

            selectedFile = null;

            convertedResult = null;

            displayFile();


            if (toolInfo) {

                toolInfo.textContent = "";

            }

        }


        // =================================================
        // ESCAPE HTML
        // =================================================

        function escapeHTML(text) {

            const div =
                document.createElement("div");

            div.textContent =
                text;

            return div.innerHTML;

        }


        // =================================================
        // CONVERT
        // =================================================

        convertBtn.onclick = async () => {

            console.log("=================================");
            console.log("🔥 PDF CONVERSION START");
            console.log("Selected File:", selectedFile);
            console.log("Format:", imageFormat.value);
            console.log("=================================");


            // ---------------------------------------------
            // FILE CHECK
            // ---------------------------------------------

            if (!selectedFile) {

                alert(
                    "Please select a PDF file."
                );

                return;

            }


            // ---------------------------------------------
            // FORMAT
            // ---------------------------------------------

            const format =
                String(
                    imageFormat.value || "jpg"
                ).toLowerCase();


            if (
                format !== "jpg" &&
                format !== "png"
            ) {

                alert(
                    "Please select JPG or PNG."
                );

                return;

            }


            // ---------------------------------------------
            // API
            // ---------------------------------------------

            const apiUrl =
                format === "png"
                    ? "/api/pdf-to-png"
                    : "/api/pdf-to-jpg";


            console.log(
                "📡 API:",
                apiUrl
            );


            // ---------------------------------------------
            // FORM DATA
            // ---------------------------------------------

            const formData =
                new FormData();


            formData.append(
                "file",
                selectedFile
            );


            // ---------------------------------------------
            // BUTTON
            // ---------------------------------------------

            convertBtn.disabled = true;

            convertBtn.innerHTML = `

                <i class="fa-solid fa-spinner fa-spin"></i>

                Converting...

            `;

            // START PROGRESS BAR
            ZFileoProgress.start();



            if (toolInfo) {

                toolInfo.textContent =
                    "Processing your PDF. Please wait...";

            }


            try {

                // =========================================
                // REQUEST
                // =========================================

                console.log(
                    "📤 Sending PDF..."
                );


                const response =
                    await fetch(
                        apiUrl,
                        {
                            method: "POST",
                            body: formData
                        }
                    );


                console.log(
                    "📥 HTTP STATUS:",
                    response.status
                );


                // =========================================
                // READ RESPONSE
                // =========================================

                const responseText =
                    await response.text();


                console.log(
                    "📥 SERVER RESPONSE:",
                    responseText
                );


                let result;


                try {

                    result =
                        JSON.parse(
                            responseText
                        );

                }

                catch (jsonError) {

                    console.error(
                        "JSON ERROR:",
                        jsonError
                    );

                    throw new Error(
                        "Server returned an invalid response."
                    );

                }


                console.log(
                    "📦 RESULT:",
                    result
                );


                // =========================================
                // SERVER ERROR
                // =========================================

                if (!response.ok) {

                    throw new Error(
                        result.message ||
                        result.error ||
                        `Server error: ${response.status}`
                    );

                }


                if (!result.success) {

                    throw new Error(
                        result.message ||
                        result.error ||
                        "PDF conversion failed."
                    );

                }


                // =========================================
                // FILE CHECK
                // =========================================

                if (
                    !Array.isArray(result.files) ||
                    result.files.length === 0
                ) {

                    throw new Error(
                        "Conversion completed but no images were returned."
                    );

                }


                // =========================================
                // SUCCESS
                // =========================================

                console.log(
                    "✅ PDF CONVERSION SUCCESS"
                );

                // CONVERSION ACTUALLY COMPLETED
                ZFileoProgress.complete();

                convertedResult =
                    result;


                if (toolInfo) {

                    toolInfo.textContent =
                        `PDF converted to ${format.toUpperCase()} successfully!`;

                }


                showConvertedFile(
                    result,
                    format
                );

            }

            catch (error) {

                console.error(
                    "❌ PDF TO IMAGE ERROR:",
                    error
                );

                // STOP / HIDE PROGRESS BAR ON ERROR
                ZFileoProgress.hide();



                if (toolInfo) {

                    toolInfo.textContent =
                        error.message ||
                        "PDF conversion failed.";

                }


                alert(
                    error.message ||
                    "PDF conversion failed!"
                );

            }

            finally {

                convertBtn.disabled =
                    false;


                convertBtn.innerHTML = `

                    <i class="fa-solid fa-arrows-rotate"></i>

                    Convert Now

                `;

            }

        };

        // =================================================
        // SHOW RESULT
        // =================================================

        function showConvertedFile(
            result,
            format
        ) {

            fileList.innerHTML = "";


            const fileName =
                `ZFileo.${format}`;


            const card =
                document.createElement("div");


            card.className =
                "file-item converted-file";


            card.innerHTML = `

                <div
                    class="converted-header"
                    style="
                        width:100%;
                        text-align:left;
                    "
                >

                    <span
                        class="converted-name"
                        style="
                            display:block;
                            width:100%;
                            text-align:left;
                        "
                    >

                        ${escapeHTML(fileName)}

                    </span>

                </div>


                <div
                    class="converted-status"
                    style="
                        color:#16a34a;
                        font-weight:600;
                        text-align:left;
                    "
                >

                    <i class="fa-solid fa-circle-check"></i>

                    Converted Successfully!
                    (${result.files.length} pages)

                </div>


                <div
                    class="converted-actions"
                    style="
                        display:flex;
                        align-items:center;
                        width:100%;
                        gap:10px;
                    "
                >

                    <button
                        type="button"
                        class="preview-file-btn"
                        style="flex:1;"
                    >

                        <i class="fa-solid fa-eye"></i>

                        Preview

                    </button>


                    <button
                        type="button"
                        class="download-btn"
                        style="flex:1;"
                    >

                        <i class="fa-solid fa-download"></i>

                        Download Files

                    </button>

                </div>

            `;


            fileList.appendChild(card);


            // =============================================
            // PREVIEW
            // =============================================

            const previewButton =
                card.querySelector(
                    ".preview-file-btn"
                );


            previewButton.onclick =
                () => {

                    openPreview(
                        result,
                        fileName
                    );

                };


            // =============================================
            // DOWNLOAD
            // =============================================

            const downloadButton =
                card.querySelector(
                    ".download-btn"
                );


            downloadButton.onclick =
                async () => {

                    await downloadAllFiles(
                        result.files,
                        downloadButton
                    );

                };

        }

// =================================================
// CREATE PREVIEW MODAL
// =================================================

function createPreviewModal() {

    let modal =
        document.getElementById(
            "previewModal"
        );


    if (modal) {

        return modal;

    }


    modal =
        document.createElement("div");


    modal.id =
        "previewModal";


    modal.className =
        "preview-modal";


    modal.innerHTML = `

        <div class="preview-modal-box">

            <div class="preview-modal-header">

                <span
                    id="previewTitle"
                    class="preview-title"
                >
                    Image Preview
                </span>


                <button
                    type="button"
                    id="closePreview"
                    class="preview-close"
                    aria-label="Close preview"
                >

                    &times;

                </button>

            </div>


            <div
                class="preview-viewer"
                style="
                    position:relative;
                    display:flex;
                    align-items:center;
                    justify-content:center;
                    width:100%;
                    min-height:500px;
                    overflow:hidden;
                "
            >

                <!-- PREVIOUS -->

                <button
                    type="button"
                    id="previewPrev"
                    class="preview-nav preview-prev"
                    aria-label="Previous page"
                    style="
                        position:absolute;
                        left:15px;
                        top:50%;
                        transform:translateY(-50%);
                        z-index:10;
                        width:44px;
                        height:44px;
                        border:none;
                        border-radius:50%;
                        display:flex;
                        align-items:center;
                        justify-content:center;
                        cursor:pointer;
                        font-size:20px;
                        background:#ffffff;
                        box-shadow:0 3px 12px rgba(0,0,0,0.18);
                    "
                >

                    <i class="fa-solid fa-chevron-left"></i>

                </button>


                <!-- IMAGE -->

                <div
                    id="previewContent"
                    class="preview-content"
                    style="
                        width:100%;
                        height:100%;
                        display:flex;
                        align-items:center;
                        justify-content:center;
                    "
                ></div>


                <!-- NEXT -->

                <button
                    type="button"
                    id="previewNext"
                    class="preview-nav preview-next"
                    aria-label="Next page"
                    style="
                        position:absolute;
                        right:15px;
                        top:50%;
                        transform:translateY(-50%);
                        z-index:10;
                        width:44px;
                        height:44px;
                        border:none;
                        border-radius:50%;
                        display:flex;
                        align-items:center;
                        justify-content:center;
                        cursor:pointer;
                        font-size:20px;
                        background:#ffffff;
                        box-shadow:0 3px 12px rgba(0,0,0,0.18);
                    "
                >

                    <i class="fa-solid fa-chevron-right"></i>

                </button>

            </div>


            <!-- PAGE COUNTER -->

            <div
                id="previewPageCounter"
                style="
                    text-align:center;
                    padding:10px 0 14px;
                    font-size:14px;
                    font-weight:600;
                "
            >
                Page 1 / 1
            </div>

        </div>

    `;


    document.body.appendChild(
        modal
    );


    // =============================================
    // CLOSE
    // =============================================

    document
        .getElementById("closePreview")
        .onclick =
        closePreview;


    // =============================================
    // PREVIOUS
    // =============================================

    document
        .getElementById("previewPrev")
        .onclick =
        () => {

            if (
                currentPreviewIndex > 0
            ) {

                currentPreviewIndex--;

                renderPreviewPage();

            }

        };


    // =============================================
    // NEXT
    // =============================================

    document
        .getElementById("previewNext")
        .onclick =
        () => {

            if (
                currentPreviewIndex <
                previewFiles.length - 1
            ) {

                currentPreviewIndex++;

                renderPreviewPage();

            }

        };


    // =============================================
    // CLICK OUTSIDE MODAL
    // =============================================

    modal.onclick =
        event => {

            if (
                event.target === modal
            ) {

                closePreview();

            }

        };


    return modal;

}

// =================================================
// RENDER CURRENT PREVIEW PAGE
// =================================================

function renderPreviewPage() {

    const content =
        document.getElementById(
            "previewContent"
        );


    const counter =
        document.getElementById(
            "previewPageCounter"
        );


    const prevButton =
        document.getElementById(
            "previewPrev"
        );


    const nextButton =
        document.getElementById(
            "previewNext"
        );


    if (
        !content ||
        !counter ||
        !prevButton ||
        !nextButton ||
        !previewFiles.length
    ) {

        return;

    }


    const file =
        previewFiles[
            currentPreviewIndex
        ];


    const imageUrl =
        file.previewUrl ||
        file.downloadUrl;


    if (!imageUrl) {

        content.innerHTML = `

            <div class="preview-unavailable">

                <i class="fa-solid fa-triangle-exclamation"></i>

                Unable to load Page
                ${currentPreviewIndex + 1}

            </div>

        `;

        return;

    }


    const fullUrl =
        imageUrl.startsWith("http")
            ? imageUrl
            : window.location.origin +
              imageUrl;


    // =============================================
    // CLEAR OLD IMAGE
    // =============================================

    content.innerHTML = "";


    // =============================================
    // IMAGE BOX
    // =============================================

    const imageBox =
        document.createElement(
            "div"
        );


    imageBox.className =
        "preview-image-box";


    imageBox.style =
        `
            width:100%;
            height:100%;
            display:flex;
            align-items:center;
            justify-content:center;
        `;


    // =============================================
    // IMAGE
    // =============================================

    const image =
        document.createElement(
            "img"
        );


    image.className =
        "image-preview";


    image.src =
        fullUrl;


    image.alt =
        file.fileName ||
        `Page ${currentPreviewIndex + 1}`;


    image.style =
        `
            max-width:90%;
            max-height:70vh;
            object-fit:contain;
            display:block;
        `;


    // =============================================
    // IMAGE ERROR
    // =============================================

    image.onerror =
        () => {

            imageBox.innerHTML = `

                <div class="preview-unavailable">

                    <i class="fa-solid fa-triangle-exclamation"></i>

                    Unable to load Page
                    ${currentPreviewIndex + 1}

                </div>

            `;

        };


    imageBox.appendChild(
        image
    );


    content.appendChild(
        imageBox
    );


    // =============================================
    // PAGE COUNTER
    // =============================================

    counter.textContent =
        `Page ${currentPreviewIndex + 1} / ${previewFiles.length}`;


    // =============================================
    // BUTTON STATE
    // =============================================

    prevButton.disabled =
        currentPreviewIndex === 0;


    nextButton.disabled =
        currentPreviewIndex ===
        previewFiles.length - 1;


    // =============================================
    // VISUAL DISABLED STATE
    // =============================================

    prevButton.style.opacity =
        prevButton.disabled
            ? "0.35"
            : "1";


    nextButton.style.opacity =
        nextButton.disabled
            ? "0.35"
            : "1";


    prevButton.style.cursor =
        prevButton.disabled
            ? "not-allowed"
            : "pointer";


    nextButton.style.cursor =
        nextButton.disabled
            ? "not-allowed"
            : "pointer";

}

// =================================================
// OPEN PREVIEW
// =================================================

function openPreview(
    result,
    fileName
) {

    if (
        !result ||
        !Array.isArray(result.files) ||
        result.files.length === 0
    ) {

        alert(
            "Preview is not available."
        );

        return;

    }


    const modal =
        createPreviewModal();


    const title =
        document.getElementById(
            "previewTitle"
        );


    title.textContent =
        fileName;


    // =============================================
    // STORE FILES FOR PREVIEW
    // =============================================

    previewFiles =
        result.files.filter(
            file =>
                file &&
                (
                    file.previewUrl ||
                    file.downloadUrl
                )
        );


    if (
        previewFiles.length === 0
    ) {

        alert(
            "Preview images are not available."
        );

        return;

    }


    // =============================================
    // START FROM FIRST PAGE
    // =============================================

    currentPreviewIndex = 0;


    // =============================================
    // SHOW MODAL
    // =============================================

    modal.style.display =
        "flex";


    // =============================================
    // RENDER FIRST PAGE
    // =============================================

    renderPreviewPage();

}


        // =================================================
        // CLOSE PREVIEW
        // =================================================

        function closePreview() {

            const modal =
                document.getElementById(
                    "previewModal"
                );


            if (modal) {

                modal.style.display =
                    "none";

            }

        }


        // =================================================
        // DOWNLOAD ONE FILE
        // =================================================

        async function downloadFile(
            url,
            fileName
        ) {

            if (!url) {

                throw new Error(
                    "Download link is not available."
                );

            }


            const fullUrl =
                url.startsWith("http")
                    ? url
                    : window.location.origin +
                      url;


            console.log(
                "DOWNLOAD:",
                fullUrl
            );


            const response =
                await fetch(
                    fullUrl
                );


            if (!response.ok) {

                throw new Error(
                    `Download failed: ${response.status}`
                );

            }


            const blob =
                await response.blob();


            if (
                !blob ||
                blob.size === 0
            ) {

                throw new Error(
                    "Downloaded file is empty."
                );

            }


            const blobUrl =
                URL.createObjectURL(
                    blob
                );


            const link =
                document.createElement("a");


            link.href =
                blobUrl;


            link.download =
                fileName;


            link.style.display =
                "none";


            document.body.appendChild(
                link
            );


            link.click();


            link.remove();


            setTimeout(
                () => {

                    URL.revokeObjectURL(
                        blobUrl
                    );

                },
                2000
            );

        }


        // =================================================
        // DOWNLOAD ALL FILES
        // =================================================

        async function downloadAllFiles(
            files,
            downloadButton
        ) {

            if (
                !Array.isArray(files) ||
                files.length === 0
            ) {

                alert(
                    "No converted images are available."
                );

                return;

            }


            downloadButton.disabled =
                true;


            try {

                for (
                    let i = 0;
                    i < files.length;
                    i++
                ) {

                    const file =
                        files[i];


                    if (!file.downloadUrl) {

                        console.warn(
                            `Download URL missing for Page ${i + 1}`
                        );

                        continue;

                    }


                    downloadButton.innerHTML = `

                        <i class="fa-solid fa-spinner fa-spin"></i>

                        Downloading
                        ${i + 1}/${files.length}...

                    `;


                    await downloadFile(
                        file.downloadUrl,
                        file.fileName ||
                        `ZFileo_Page-${i + 1}`
                    );


                    await new Promise(
                        resolve =>
                            setTimeout(
                                resolve,
                                400
                            )
                    );

                }


                downloadButton.innerHTML = `

                    <i class="fa-solid fa-circle-check"></i>

                    Downloaded

                `;


                if (toolInfo) {

                    toolInfo.textContent =
                        "All converted images downloaded successfully!";

                }


                setTimeout(
                    () => {

                        downloadButton.disabled =
                            false;

                        downloadButton.innerHTML = `

                            <i class="fa-solid fa-download"></i>

                            Download Files

                        `;

                    },
                    2000
                );

            }

            catch (error) {

                console.error(
                    "DOWNLOAD ERROR:",
                    error
                );


                downloadButton.disabled =
                    false;


                downloadButton.innerHTML = `

                    <i class="fa-solid fa-triangle-exclamation"></i>

                    Download Failed

                `;


                alert(
                    error.message ||
                    "Download failed."
                );

            }

        }


        // =================================================
        // ESC CLOSE PREVIEW
        // =================================================

        document.addEventListener(
    "keydown",
    event => {

        const modal =
            document.getElementById(
                "previewModal"
            );


        if (
            event.key === "Escape"
        ) {

            closePreview();

            return;

        }


        // Preview modal open nahi hai
        if (
            !modal ||
            modal.style.display !== "flex"
        ) {

            return;

        }


        // =============================================
        // PREVIOUS PAGE
        // =============================================

        if (
            event.key === "ArrowLeft"
        ) {

            if (
                currentPreviewIndex > 0
            ) {

                currentPreviewIndex--;

                renderPreviewPage();

            }

        }


        // =============================================
        // NEXT PAGE
        // =============================================

        if (
            event.key === "ArrowRight"
        ) {

            if (
                currentPreviewIndex <
                previewFiles.length - 1
            ) {

                currentPreviewIndex++;

                renderPreviewPage();

            }

        }

    }
);

    }


    // =====================================================
    // START
    // =====================================================

    if (
        document.readyState === "loading"
    ) {

        document.addEventListener(
            "DOMContentLoaded",
            initPdfToImage
        );

    } else {

        initPdfToImage();

    }

})();