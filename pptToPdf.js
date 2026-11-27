/* =====================================================
   ZFileo - PPT TO PDF
===================================================== */


const convertBtn =
    document.getElementById("convertBtn");

const fileInput =
    document.getElementById("fileInput");

const chooseBtn =
    document.getElementById("chooseBtn");

const uploadBox =
    document.getElementById("dropArea");

const fileList =
    document.getElementById("fileList");

const fileInfo =
    document.getElementById("fileInfo");


let selectedFile = null;


// =====================================================
// CHOOSE PPT
// =====================================================

chooseBtn.addEventListener("click", () => {

    fileInput.click();

});


// =====================================================
// FILE SELECT
// =====================================================

fileInput.addEventListener("change", (e) => {

    if (
        !e.target.files ||
        e.target.files.length === 0
    ) {

        return;

    }


    const file =
        e.target.files[0];


    handleFile(file);


    // Allow selecting same file again
    fileInput.value = "";

});


// =====================================================
// DRAG & DROP - DRAG ENTER / OVER
// =====================================================

["dragenter", "dragover"].forEach(event => {

    uploadBox.addEventListener(event, (e) => {

        e.preventDefault();
        e.stopPropagation();


        uploadBox.style.borderColor =
            "#5b5cf0";

        uploadBox.style.background =
            "#eef2ff";

    });

});


// =====================================================
// DRAG LEAVE / DROP
// =====================================================

["dragleave", "drop"].forEach(event => {

    uploadBox.addEventListener(event, (e) => {

        e.preventDefault();
        e.stopPropagation();


        uploadBox.style.borderColor =
            "#cfd2ff";

        uploadBox.style.background =
            "#fff";

    });

});


// =====================================================
// DROP PPT
// =====================================================

uploadBox.addEventListener("drop", (e) => {

    e.preventDefault();
    e.stopPropagation();


    if (
        !e.dataTransfer.files ||
        e.dataTransfer.files.length === 0
    ) {

        return;

    }


    const file =
        e.dataTransfer.files[0];


    handleFile(file);

});


// =====================================================
// HANDLE FILE
// =====================================================

function handleFile(file) {

    // =================================================
    // PPT / PPTX CHECK
    // =================================================

    const fileName =
        file.name.toLowerCase();


    const isPPT =
        fileName.endsWith(".ppt") ||
        fileName.endsWith(".pptx");


    if (!isPPT) {

        alert(
            "Please select a PowerPoint file only (.ppt or .pptx)."
        );

        return;

    }


    // =================================================
    // SIZE CHECK
    // =================================================

    const maxSize =
        1024 * 1024 * 1024;


    if (file.size > maxSize) {

        alert(
            "File size must be less than 1024 MB."
        );

        return;

    }


    // =================================================
    // SAVE FILE
    // =================================================

    selectedFile =
        file;


    // =================================================
    // DISPLAY FILE
    // =================================================

    displayFile(file);

}


// =====================================================
// DISPLAY SELECTED FILE
// =====================================================

function displayFile(file) {

    const sizeMB =
        (
            file.size /
            (1024 * 1024)
        ).toFixed(2);


    fileList.innerHTML = `

        <div class="file-item">

            <span>

                <i class="fa-solid fa-file-powerpoint"></i>

                ${escapeHTML(file.name)}

                <small>
                    (${sizeMB} MB)
                </small>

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
        `Selected: ${sizeMB} MB / 1024 MB`;


    chooseBtn.innerHTML = `

        <i class="fa-solid fa-file-powerpoint"></i>

        PPT Selected

    `;


    const removeButton =
        document.getElementById(
            "removeFileBtn"
        );


    if (removeButton) {

        removeButton.addEventListener(
            "click",
            removeFile
        );

    }

}


// =====================================================
// REMOVE FILE
// =====================================================

function removeFile() {

    selectedFile =
        null;


    fileList.innerHTML =
        "";


    fileInfo.innerHTML =
        "Selected: 0 MB / 1024 MB";


    chooseBtn.innerHTML = `

        <i class="fa-solid fa-folder-open"></i>

        Choose PPT

    `;


    // Clear input
    fileInput.value =
        "";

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
// PPT → PDF
// =====================================================

convertBtn.addEventListener(
    "click",
    async () => {

        // =================================================
        // CHECK FILE
        // =================================================

        if (!selectedFile) {

            alert(
                "Please select a PowerPoint file first."
            );

            return;

        }


        // =================================================
        // FORM DATA
        // =================================================

        const formData =
            new FormData();


        formData.append(
            "file",
            selectedFile
        );


        // =================================================
        // BUTTON - CONVERTING
        // =================================================

        convertBtn.disabled =
            true;


        convertBtn.innerHTML = `

            <i class="fa-solid fa-spinner fa-spin"></i>

            Converting...

        `;

        // START PROGRESS BAR
        ZFileoProgress.start();


        try {

            // =================================================
            // BACKEND REQUEST
            // =================================================

            const response =
                await fetch(
                    "/api/ppt-to-pdf",
                    {
                        method: "POST",
                        body: formData
                    }
                );


            // =================================================
            // READ RESPONSE
            // =================================================

            const contentType =
                response.headers.get(
                    "content-type"
                );


            let result;


            if (
                contentType &&
                contentType.includes(
                    "application/json"
                )
            ) {

                result =
                    await response.json();

            }

            else {

                const text =
                    await response.text();


                console.error(
                    "Server returned non-JSON response:",
                    text
                );


                throw new Error(
                    "Server returned an invalid response. Please check the server."
                );

            }


            console.log(
                "PPT to PDF Response:",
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
                    "PPT to PDF conversion failed."
                );

            }

            // CONVERSION ACTUALLY COMPLETED
            ZFileoProgress.complete();


            // =================================================
            // SHOW RESULT
            // =================================================

            showConvertedFile(
                result
            );

        }

        catch (error) {

            console.error(
                "PPT to PDF Error:",
                error
            );

            // STOP / HIDE PROGRESS BAR ON ERROR
            ZFileoProgress.hide();


            alert(
                error.message ||
                "PPT to PDF conversion failed."
            );

        }

        finally {

            // =================================================
            // RESTORE CONVERT BUTTON
            // =================================================

            convertBtn.disabled =
                false;


            convertBtn.innerHTML = `

                <i class="fa-solid fa-file-pdf"></i>

                Convert to PDF

            `;

        }

    }
);


// =====================================================
// SHOW CONVERTED FILE
// =====================================================

function showConvertedFile(result) {

    if (!result.downloadUrl) {

        throw new Error(
            "Converted file information was not received."
        );

    }


    // =================================================
    // BACKEND FILE NAME
    // =================================================

    const backendFileName =
        result.fileName ||
        "converted.pdf";


    // =================================================
    // EXTENSION
    // =================================================

    const extension =
        getExtension(
            backendFileName
        );


    // =================================================
    // BASE NAME
    // =================================================

    const baseName =
        backendFileName.replace(
            /\.[^/.]+$/,
            ""
        );


    // =================================================
    // FINAL ZFileo FILE NAME
    // =================================================

    let fileName;


    if (
        baseName.startsWith(
            "ZFileo_"
        )
    ) {

        fileName =
            `${baseName}${extension}`;

    }

    else {

        fileName =
            `ZFileo_${baseName}${extension}`;

    }


    // =================================================
    // DOWNLOAD URL
    // =================================================

    const downloadUrl =
        result.downloadUrl;


    // =================================================
    // CLEAR OLD FILE
    // =================================================

    fileList.innerHTML =
        "";


    // =================================================
    // RESULT CARD
    // =================================================

    const card =
        document.createElement(
            "div"
        );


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

                <i class="fa-solid fa-file-pdf"></i>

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

            Converted Successfully!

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


    fileList.appendChild(
        card
    );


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
        document.createElement(
            "div"
        );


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
        .getElementById(
            "closePreview"
        )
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
    // ESC KEY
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


    // =================================================
    // CREATE MODAL
    // =================================================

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


    // =================================================
    // TITLE
    // =================================================

    title.textContent =
        fileName;


    // =================================================
    // LOADING
    // =================================================

    content.innerHTML = `

        <div class="preview-loading">

            <i class="fa-solid fa-spinner fa-spin"></i>

            Loading preview...

        </div>

    `;


    modal.style.display =
        "flex";


    // =================================================
    // FULL DOWNLOAD URL
    // =================================================

    const fullUrl =
        downloadUrl.startsWith("http")
            ? downloadUrl
            : window.location.origin +
              downloadUrl;


    // =================================================
    // PREVIEW URL
    // =================================================

    const previewUrl =
        fullUrl.replace(
            "/download/",
            "/preview/"
        );


    console.log(
        "PDF Preview:",
        previewUrl
    );


    // =================================================
    // PDF IFRAME
    // =================================================

    const iframe =
        document.createElement(
            "iframe"
        );


    iframe.src =
        previewUrl;


    iframe.className =
        "pdf-preview";


    iframe.title =
        "PDF Preview";


    iframe.setAttribute(
        "frameborder",
        "0"
    );


    iframe.setAttribute(
        "allowfullscreen",
        "true"
    );


    iframe.onerror = () => {

        content.innerHTML = `

            <div class="preview-unavailable">

                <i class="fa-solid fa-triangle-exclamation"></i>

                Unable to load PDF preview.

            </div>

        `;

    };


    // =================================================
    // SHOW IFRAME
    // =================================================

    content.innerHTML =
        "";


    content.appendChild(
        iframe
    );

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


    // =================================================
    // FULL URL
    // =================================================

    const fullUrl =
        url.startsWith("http")
            ? url
            : window.location.origin +
              url;


    // =================================================
    // SAVE ORIGINAL BUTTON
    // =================================================

    const originalHTML =
        downloadButton.innerHTML;


    // =================================================
    // PREPARING
    // =================================================

    downloadButton.disabled =
        true;


    downloadButton.innerHTML = `

        <i class="fa-solid fa-spinner fa-spin"></i>

        Preparing...

    `;


    try {

        console.log(
            "Download:",
            fullUrl
        );


        // =================================================
        // FETCH FILE
        // =================================================

        const response =
            await fetch(
                fullUrl
            );


        if (!response.ok) {

            throw new Error(
                "Unable to download file."
            );

        }


        // =================================================
        // DOWNLOADING
        // =================================================

        downloadButton.innerHTML = `

            <i class="fa-solid fa-spinner fa-spin"></i>

            Downloading...

        `;


        // =================================================
        // BLOB
        // =================================================

        const blob =
            await response.blob();


        // =================================================
        // BLOB URL
        // =================================================

        const blobUrl =
            window.URL.createObjectURL(
                blob
            );


        // =================================================
        // CREATE DOWNLOAD LINK
        // =================================================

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


        // =================================================
        // CLEAN BLOB
        // =================================================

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


        downloadButton.disabled =
            false;


        // =================================================
        // RESTORE BUTTON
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


        // =================================================
        // DOWNLOAD FAILED
        // =================================================

        downloadButton.innerHTML = `

            <i class="fa-solid fa-circle-xmark"></i>

            Download Failed

        `;


        downloadButton.disabled =
            false;


        // =================================================
        // RESTORE BUTTON
        // =================================================

        setTimeout(() => {

            downloadButton.innerHTML =
                originalHTML;

        }, 2000);


        alert(
            "Download failed. Please try again."
        );

    }

}