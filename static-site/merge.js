const mergeBtn = document.getElementById("mergeBtn");
const pdfFiles = document.getElementById("pdfFiles");
const chooseBtn = document.getElementById("chooseBtn");
const uploadBox = document.querySelector(".upload-box");
const fileList = document.getElementById("fileList");
const fileInfo = document.getElementById("fileInfo");

let selectedFiles = [];


// =====================================================
// CHOOSE FILES
// =====================================================

chooseBtn.addEventListener("click", () => {

    pdfFiles.click();

});


// =====================================================
// FILE SELECT
// =====================================================

pdfFiles.addEventListener("change", (e) => {

    const files =
        Array.from(e.target.files)
            .filter(file =>
                file.type === "application/pdf"
            );


    const remainingSlots = 4 - selectedFiles.length;

const acceptedFiles = files.slice(0, remainingSlots);

selectedFiles = [
    ...selectedFiles,
    ...acceptedFiles
];

if (files.length > remainingSlots) {
    alert("You can select a maximum of 4 PDF files. Only the first 4 files have been selected.");
}

displayFiles();
updateFiles();


    displayFiles();
    updateFiles();


    pdfFiles.value = "";

});


// =====================================================
// DRAG & DROP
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
// DROP
// =====================================================

uploadBox.addEventListener("drop", (e) => {

    e.preventDefault();


    const files =
        Array.from(e.dataTransfer.files)
            .filter(file =>
                file.type === "application/pdf"
            );


    if (files.length === 0) {

        alert(
            "Please select PDF files only."
        );

        return;

    }


    const remainingSlots = 4 - selectedFiles.length;

const acceptedFiles = files.slice(0, remainingSlots);

selectedFiles = [
    ...selectedFiles,
    ...acceptedFiles
];

if (files.length > remainingSlots) {
    alert("You can select a maximum of 4 PDF files. Only the first 4 files have been selected.");
}

displayFiles();
updateFiles();


    displayFiles();
    updateFiles();

});


// =====================================================
// DISPLAY FILES
// =====================================================

function displayFiles() {

    fileList.innerHTML = "";


    selectedFiles.forEach((file, index) => {

        const fileItem =
            document.createElement("div");


        fileItem.className =
            "file-item";


        fileItem.innerHTML = `

            <span>

                ${escapeHTML(file.name)}

            </span>


            <sup
                class="remove-btn"
                title="Remove file"
            >

                ✖

            </sup>

        `;


        fileList.appendChild(fileItem);


        const removeButton =
            fileItem.querySelector(
                ".remove-btn"
            );


        removeButton.addEventListener(
            "click",
            () => {

                removeFile(index);

            }
        );

    });

}


// =====================================================
// UPDATE FILE INFO
// =====================================================

function updateFiles() {

    if (selectedFiles.length === 0) {

        chooseBtn.innerHTML =
            "Choose PDF Files";


        fileInfo.innerHTML =
            "No PDF Selected";

    }

    else {

        chooseBtn.innerHTML =
            `${selectedFiles.length} PDF Selected`;


        fileInfo.innerHTML =
            `${selectedFiles.length} PDF Selected`;

    }

}


// =====================================================
// REMOVE FILE
// =====================================================

function removeFile(index) {

    selectedFiles.splice(
        index,
        1
    );


    displayFiles();
    updateFiles();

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
// MERGE PDF
// =====================================================

mergeBtn.addEventListener(
    "click",
    async () => {

        if (selectedFiles.length < 2) {

            alert(
                "Please select at least 2 PDF files."
            );

            return;

        }


        const formData =
            new FormData();


        selectedFiles.forEach(file => {

            formData.append(
                "files",
                file
            );

        });


        mergeBtn.disabled = true;


        mergeBtn.innerHTML = `

            <i class="fa-solid fa-spinner fa-spin"></i>

            Merging...

        `;

        // START PROGRESS BAR
        ZFileoProgress.start();

        try {

            // =================================================
            // BACKEND - UNCHANGED
            // =================================================

            const response =
                await fetch(
                    "/api/merge-pdf",
                    {
                        method: "POST",
                        body: formData
                    }
                );


            const result =
                await response.json();


            console.log(
                "Merge Response:",
                result
            );


            if (
                !response.ok ||
                !result.success
            ) {

                throw new Error(
                    result.message ||
                    "PDF merge failed."
                );

            }

            // CONVERSION ACTUALLY COMPLETED
            ZFileoProgress.complete();

            // =================================================
            // SHOW RESULT
            // =================================================

            showMergedFile(result);

        }

        catch (error) {

            console.error(
                "Merge Error:",
                error
            );

            // STOP / HIDE PROGRESS BAR ON ERROR
            ZFileoProgress.hide();

            alert(
                error.message ||
                "Merge Failed!"
            );

        }

        finally {

            mergeBtn.disabled = false;


            mergeBtn.innerHTML = `

                <i class="fa-solid fa-file-pdf"></i>

                Merge PDF

            `;

        }

    }
);


// =====================================================
// SHOW MERGED FILE
// =====================================================

function showMergedFile(result) {

    if (!result.downloadUrl) {

        throw new Error(
            "Merged file information was not received."
        );

    }


    // =================================================
    // FILE NAME
    // =================================================

    const backendFileName =
        result.fileName ||
        "merged.pdf";


    const extension =
        getExtension(
            backendFileName
        );


    const baseName =
        backendFileName.replace(
            /\.[^/.]+$/,
            ""
        );


    const fileName =
        `ZFileo_${baseName}${extension}`;


    const downloadUrl =
        result.downloadUrl;


    // =================================================
    // CLEAR OLD FILES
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

            Merged Successfully!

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
    // DOWNLOAD → PREVIEW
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
            : window.location.origin + url;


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

        console.log(
            "Download:",
            fullUrl
        );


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
        // RESET AFTER 2 SECONDS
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