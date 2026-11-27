/* =====================================================
   ZFileo - PDF TO PPT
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
// CHOOSE PDF
// =====================================================

chooseBtn.addEventListener("click", () => {

    fileInput.click();

});


// =====================================================
// FILE SELECT
// =====================================================

fileInput.addEventListener("change", (e) => {

    if (!e.target.files.length) {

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
// DROP PDF
// =====================================================

uploadBox.addEventListener("drop", (e) => {

    e.preventDefault();
    e.stopPropagation();


    if (!e.dataTransfer.files.length) {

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
    // PDF CHECK
    // =================================================

    const isPDF =
        file.type === "application/pdf" ||
        file.name
            .toLowerCase()
            .endsWith(".pdf");


    if (!isPDF) {

        alert(
            "Please select a PDF file only."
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


    selectedFile =
        file;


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

                <i class="fa-solid fa-file-pdf"></i>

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

        <i class="fa-solid fa-file-pdf"></i>

        PDF Selected

    `;


    const removeButton =
        document.getElementById(
            "removeFileBtn"
        );


    removeButton.addEventListener(
        "click",
        removeFile
    );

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

        Choose PDF

    `;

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
// PDF → PPT
// =====================================================

convertBtn.addEventListener(
    "click",
    async () => {

        if (!selectedFile) {

            alert(
                "Please select a PDF file first."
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
            // BACKEND
            // =================================================

            const response =
                await fetch(
                    "/api/pdf-to-ppt",
                    {
                        method: "POST",
                        body: formData
                    }
                );


            const result =
                await response.json();


            console.log(
                "PDF to PPT Response:",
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
                    "PDF to PPT conversion failed."
                );

            }

            // CONVERSION ACTUALLY COMPLETED
            ZFileoProgress.complete();

            // =================================================
            // SHOW RESULT
            // =================================================

            showConvertedFile(result);

        }

        catch (error) {

            console.error(
                "PDF to PPT Error:",
                error
            );

            // STOP / HIDE PROGRESS BAR ON ERROR
            ZFileoProgress.hide();

            alert(
                error.message ||
                "PDF to PPT conversion failed."
            );

        }

        finally {

            // =================================================
            // RESTORE CONVERT BUTTON
            // =================================================

            convertBtn.disabled =
                false;


            convertBtn.innerHTML = `

                <i class="fa-solid fa-file-powerpoint"></i>

                Convert to PPT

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
    // FILE NAME
    // =================================================

    const backendFileName =
        result.fileName ||
        "converted.pptx";


    const extension =
        getExtension(
            backendFileName
        );


    const baseName =
        backendFileName.replace(
            /\.[^/.]+$/,
            "")
        .replace(/^ZFileo_/i,"");


    const fileName =
        `ZFileo_${baseName}${extension}`;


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

                <i class="fa-solid fa-file-powerpoint"></i>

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
        : ".pptx";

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
    // CREATE FULL DOWNLOAD URL
    // =================================================

    const fullUrl =
        downloadUrl.startsWith("http")
            ? downloadUrl
            : window.location.origin +
              downloadUrl;


    console.log(
        "PPT Preview:",
        fullUrl
    );


    // =================================================
    // PPT / PPTX PREVIEW
    // =================================================

    const officeViewer =
        "https://view.officeapps.live.com/op/embed.aspx?src=" +
        encodeURIComponent(fullUrl);


    const iframe =
        document.createElement(
            "iframe"
        );


    iframe.src =
        officeViewer;


    iframe.className =
        "pdf-preview";


    iframe.title =
        "PowerPoint Preview";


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

                Unable to load PPT preview.

            </div>

        `;

    };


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
        // FETCH BACKEND DOWNLOAD URL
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


        const blob =
            await response.blob();


        // =================================================
        // CREATE BLOB URL
        // =================================================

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


        downloadButton.disabled =
            false;


        // =================================================
        // RESTORE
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
        // FAILED
        // =================================================

        downloadButton.innerHTML = `

            <i class="fa-solid fa-circle-xmark"></i>

            Download Failed

        `;


        downloadButton.disabled =
            false;


        setTimeout(() => {

            downloadButton.innerHTML =
                originalHTML;

        }, 2000);


        alert(
            "Download failed. Please try again."
        );

    }

}