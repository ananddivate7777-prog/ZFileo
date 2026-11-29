const dropArea = document.getElementById("dropArea");
const fileInput = document.getElementById("fileInput");
const chooseBtn = document.getElementById("chooseBtn");
const compressBtn = document.getElementById("compressBtn");
const fileList = document.getElementById("fileList");
const fileInfo = document.getElementById("fileInfo");

let selectedFile = null;


// =====================================================
// CHOOSE FILE
// =====================================================

chooseBtn.onclick = () => {

    fileInput.click();

};


// =====================================================
// FILE SELECT
// =====================================================

fileInput.onchange = () => {

    if (!fileInput.files.length) {

        return;

    }


    selectedFile =
        fileInput.files[0];


    displayFile();


    fileInput.value = "";

};


// =====================================================
// DRAG & DROP
// =====================================================

["dragenter", "dragover"].forEach(event => {

    dropArea.addEventListener(event, e => {

        e.preventDefault();
        e.stopPropagation();

        dropArea.classList.add("drag");

    });

});


["dragleave", "drop"].forEach(event => {

    dropArea.addEventListener(event, e => {

        e.preventDefault();
        e.stopPropagation();

        dropArea.classList.remove("drag");

    });

});


dropArea.addEventListener("drop", e => {

    const files =
        Array.from(
            e.dataTransfer.files
        );


    if (!files.length) {

        return;

    }


    selectedFile =
        files[0];


    displayFile();

});


// =====================================================
// DISPLAY SELECTED FILE
// =====================================================

function displayFile() {

    if (!selectedFile) {

        fileList.innerHTML = "";


        fileInfo.innerHTML =
            "Selected: 0 MB / 1024 MB";


        return;

    }


    const sizeMB =
        selectedFile.size /
        (1024 * 1024);


    fileList.innerHTML = `

        <div class="file-item">

            <span>

                <i class="fa-solid fa-file"></i>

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


    fileInfo.innerHTML =
        `Selected: ${sizeMB.toFixed(2)} MB / 1024 MB`;


    document
        .getElementById("removeFileBtn")
        .addEventListener(
            "click",
            removeFile
        );

}


// =====================================================
// REMOVE FILE
// =====================================================

function removeFile() {

    selectedFile = null;


    displayFile();

}


// =====================================================
// HTML SECURITY
// =====================================================

function escapeHTML(text) {

    const div =
        document.createElement("div");


    div.textContent =
        text;


    return div.innerHTML;

}


// =====================================================
// COMPRESS
// =====================================================

compressBtn.addEventListener(
    "click",
    async () => {

        if (!selectedFile) {

            alert(
                "Please select a file."
            );

            return;

        }


        const formData =
            new FormData();


        formData.append(
            "file",
            selectedFile
        );


        // =================================================
        // BUTTON STATE
        // =================================================

        compressBtn.disabled = true;


        compressBtn.innerHTML = `

            <i class="fa-solid fa-spinner fa-spin"></i>

            Compressing...

        `;

        // START PROGRESS BAR
        ZFileoProgress.start();

        try {

            // =================================================
            // BACKEND - UNCHANGED
            // =================================================

            const response =
                await fetch(
                    "/api/compress-file",
                    {
                        method: "POST",
                        body: formData
                    }
                );


            const result =
                await response.json();


            console.log(
                "Compression Response:",
                result
            );


            // =================================================
            // ERROR
            // =================================================

            if (
                !response.ok ||
                !result.success
            ) {

                throw new Error(
                    result.message ||
                    "Compression failed."
                );

            }

            // CONVERSION ACTUALLY COMPLETED
            ZFileoProgress.complete();

            // =================================================
            // SHOW RESULT
            // =================================================

            showCompressedFile(result);

        }

        catch (error) {

            console.error(
                "Compression Error:",
                error
            );

            // STOP / HIDE PROGRESS BAR ON ERROR
            ZFileoProgress.hide();

            alert(
                error.message ||
                "Compression Failed!"
            );

        }

        finally {

            compressBtn.disabled = false;


            compressBtn.innerHTML = `

                <i class="fa-solid fa-file-zipper"></i>

                Compress Now

            `;

        }

    }
);


// =====================================================
// SHOW COMPRESSED FILE
// =====================================================

function showCompressedFile(result) {

    if (!result.downloadUrl) {

        throw new Error(
            "Compressed file information was not received."
        );

    }


    // =================================================
    // FILE NAME
    // =================================================

    const originalName =
        selectedFile?.name ||
        "converted-file";


    const extension =
        getExtension(
            result.fileName ||
            originalName
        );


    const baseName =
        originalName.replace(
            /\.[^/.]+$/,
            ""
        );


    const fileName =
        `ZFileo_${baseName}${extension}`;


    const downloadUrl =
        result.downloadUrl;


    // =================================================
    // CLEAR OLD FILE
    // =================================================

    fileList.innerHTML = "";


    // =================================================
    // RESULT CARD
    // =================================================

    const card =
        document.createElement("div");


    card.className =
        "file-item converted-file";


    card.innerHTML = `

        <!-- FILE NAME -->

        <div
            class="converted-header"
            style="
                width: 100%;
                text-align: left;
            "
        >

            <span
                class="converted-name"
                title="${escapeHTML(fileName)}"
                style="
                    display: block;
                    width: 100%;
                    text-align: left;
                    cursor: default;
                "
            >

                ${escapeHTML(fileName)}

            </span>

        </div>


        <!-- SUCCESS -->

        <div
            class="converted-status"
            style="
                color: #16a34a;
                font-weight: 600;
                text-align: left;
            "
        >

            <i class="fa-solid fa-circle-check"></i>

            Compressed Successfully!

        </div>


        <!-- BUTTONS -->

        <div
            class="converted-actions"
            style="
                display: flex;
                align-items: center;
                width: 100%;
                gap: 10px;
            "
        >

            <!-- PREVIEW -->

            <button
                type="button"
                class="preview-file-btn"
                style="
                    flex: 1;
                    text-align: center;
                "
            >

                <i class="fa-solid fa-eye"></i>

                Preview

            </button>


            <!-- DOWNLOAD -->

            <button
                type="button"
                class="download-btn"
                style="
                    flex: 1;
                    text-align: center;
                "
            >

                <i class="fa-solid fa-download"></i>

                Download File

            </button>

        </div>

    `;


    fileList.appendChild(card);


    // =================================================
    // PREVIEW BUTTON
    // =================================================

    const previewButton =
        card.querySelector(
            ".preview-file-btn"
        );


    previewButton.addEventListener(
        "click",
        () => {

            openPreview(
                downloadUrl,
                fileName
            );

        }
    );


    // =================================================
    // DOWNLOAD BUTTON
    // =================================================

    const downloadButton =
        card.querySelector(
            ".download-btn"
        );


    downloadButton.addEventListener(
        "click",
        () => {

            downloadFile(
                downloadUrl,
                fileName,
                downloadButton
            );

        }
    );

}


// =====================================================
// GET EXTENSION
// =====================================================

function getExtension(fileName) {

    const match =
        fileName.match(
            /\.[^/.]+$/
        );


    return match
        ? match[0]
        : ".pdf";

}


// =====================================================
// CREATE PREVIEW MODAL
// =====================================================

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

                    File Preview

                </span>


                <button
                    type="button"
                    id="closePreview"
                    class="preview-close"
                >

                    &times;

                </button>

            </div>


            <div
                id="previewContent"
                class="preview-content"
            >

                <div class="preview-loading">

                    <i class="fa-solid fa-spinner fa-spin"></i>

                    Loading preview...

                </div>

            </div>

        </div>

    `;


    document.body.appendChild(
        modal
    );


    // =================================================
    // CLOSE BUTTON
    // =================================================

    document
        .getElementById("closePreview")
        .addEventListener(
            "click",
            closePreview
        );


    // =================================================
    // OUTSIDE CLICK
    // =================================================

    modal.addEventListener(
        "click",
        e => {

            if (
                e.target === modal
            ) {

                closePreview();

            }

        }
    );


    // =================================================
    // ESC
    // =================================================

    document.addEventListener(
        "keydown",
        e => {

            if (
                e.key === "Escape"
            ) {

                closePreview();

            }

        }
    );


    return modal;

}


// =====================================================
// OPEN PREVIEW
// =====================================================

function openPreview(
    downloadUrl,
    fileName
) {

    if (!downloadUrl) {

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


    const content =
        document.getElementById(
            "previewContent"
        );


    title.textContent =
        fileName;


    content.innerHTML = `

        <div class="preview-loading">

            <i class="fa-solid fa-spinner fa-spin"></i>

            Loading preview...

        </div>

    `;


    modal.style.display =
        "flex";


    // =================================================
    // DOWNLOAD URL → PREVIEW URL
    // =================================================

    let previewUrl =
        downloadUrl;


    if (
        previewUrl.includes(
            "/download/"
        )
    ) {

        previewUrl =
            previewUrl.replace(
                "/download/",
                "/preview/"
            );

    }


    const fullUrl =
        previewUrl.startsWith("http")
            ? previewUrl
            : window.location.origin +
              previewUrl;


    console.log(
        "Preview:",
        fullUrl
    );


    // =================================================
    // PDF
    // =================================================

    if (
        fileName
            .toLowerCase()
            .endsWith(".pdf")
    ) {

        const iframe =
            document.createElement(
                "iframe"
            );


        iframe.src =
            fullUrl;


        iframe.className =
            "pdf-preview";


        iframe.title =
            "PDF Preview";


        iframe.onerror = () => {

            content.innerHTML = `

                <div class="preview-unavailable">

                    <i class="fa-solid fa-triangle-exclamation"></i>

                    Unable to load PDF preview.

                </div>

            `;

        };


        content.innerHTML = "";


        content.appendChild(
            iframe
        );


        return;

    }


    // =================================================
    // IMAGE
    // =================================================

    if (
        fileName
            .toLowerCase()
            .match(
                /\.(jpg|jpeg|png|webp)$/
            )
    ) {

        const image =
            document.createElement(
                "img"
            );


        image.src =
            fullUrl;


        image.className =
            "image-preview";


        image.alt =
            fileName;


        image.onerror = () => {

            content.innerHTML = `

                <div class="preview-unavailable">

                    <i class="fa-solid fa-triangle-exclamation"></i>

                    Unable to load image preview.

                </div>

            `;

        };


        content.innerHTML = "";


        content.appendChild(
            image
        );


        return;

    }


    // =================================================
    // OTHER FILES
    // =================================================

    content.innerHTML = `

        <div class="preview-unavailable">

            <i class="fa-solid fa-file"></i>

            Preview not available for this file.

        </div>

    `;

}


// =====================================================
// CLOSE PREVIEW
// =====================================================

function closePreview() {

    const modal =
        document.getElementById(
            "previewModal"
        );


    if (!modal) {

        return;

    }


    modal.style.display =
        "none";


    const content =
        document.getElementById(
            "previewContent"
        );


    if (content) {

        content.innerHTML =
            "";

    }

}


// =====================================================
// DOWNLOAD FILE
// =====================================================

async function downloadFile(
    url,
    fileName,
    downloadButton
) {

    if (!url) {

        alert(
            "Download link is not available."
        );

        return;

    }


    const fullUrl =
        url.startsWith("http")
            ? url
            : window.location.origin +
              url;


    console.log(
        "Download:",
        fullUrl
    );


    // =================================================
    // SAVE ORIGINAL BUTTON
    // =================================================

    const originalHTML =
        downloadButton.innerHTML;


    // =================================================
    // DOWNLOADING
    // =================================================

    downloadButton.disabled = true;


    downloadButton.innerHTML = `

        <i class="fa-solid fa-spinner fa-spin"></i>

        Downloading...

    `;


    try {

        const response =
            await fetch(
                fullUrl
            );


        if (!response.ok) {

            throw new Error(
                "Unable to download file."
            );

        }


        const blob =
            await response.blob();


        const blobUrl =
            window.URL.createObjectURL(
                blob
            );


        const link =
            document.createElement(
                "a"
            );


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


        setTimeout(() => {

            window.URL.revokeObjectURL(
                blobUrl
            );

        }, 1000);


        // =================================================
        // DOWNLOADED
        // =================================================

        downloadButton.innerHTML = `

            <i class="fa-solid fa-circle-check"></i>

            Downloaded

        `;


        downloadButton.disabled = false;


        // =================================================
        // RESET
        // =================================================

        setTimeout(() => {

            downloadButton.innerHTML =
                originalHTML;

        }, 2000);

    }

    catch (error) {

        console.error(
            "Download Error:",
            error
        );


        downloadButton.innerHTML = `

            <i class="fa-solid fa-circle-xmark"></i>

            Download Failed

        `;


        downloadButton.disabled = false;


        setTimeout(() => {

            downloadButton.innerHTML =
                originalHTML;

        }, 2000);


        alert(
            "Download failed. Please try again."
        );

    }

}