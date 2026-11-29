const dropArea = document.getElementById("dropArea");
const fileInput = document.getElementById("fileInput");
fileInput.accept = "image/*";
const chooseBtn = document.getElementById("chooseBtn");
const fileList = document.getElementById("fileList");
const convertBtn = document.getElementById("convertBtn");
const fileInfo = document.getElementById("fileInfo");
const toolInfo = document.getElementById("toolInfo");

// =====================================================
// IMAGE CONVERTER DETECTION
// =====================================================

// Image Converter has its own file selection,
// drag/drop and conversion logic in imageConverter.js.
// Generic script.js must not interfere with it.
const isImageConverterPage =
    !!document.getElementById("formatMenu");


let selectedFiles = [];


// =====================================================
// FILE SELECT
// =====================================================

if (!isImageConverterPage) {

    chooseBtn.onclick = () => {

        fileInput.click();

    };


    fileInput.onchange = () => {

        const newFiles = [
            ...fileInput.files
        ];

        selectedFiles = [
            ...selectedFiles,
            ...newFiles
        ];

        displayFiles();
        updateFiles();

        fileInput.value = "";

    };

}


// =====================================================
// DRAG & DROP
// =====================================================

if (!isImageConverterPage) {

    ["dragenter", "dragover"].forEach(event => {

        dropArea.addEventListener(event, e => {

            e.preventDefault();
            e.stopPropagation();

            dropArea.style.borderColor =
                "#5b5cf0";

            dropArea.style.background =
                "#eef2ff";

        });

    });


    ["dragleave", "drop"].forEach(event => {

        dropArea.addEventListener(event, e => {

            e.preventDefault();
            e.stopPropagation();

            dropArea.style.borderColor =
                "#cfd2ff";

            dropArea.style.background =
                "#fff";

        });

    });


    dropArea.addEventListener("drop", e => {

        const droppedFiles = [
            ...e.dataTransfer.files
        ];

        selectedFiles = [
            ...selectedFiles,
            ...droppedFiles
        ];

        displayFiles();
        updateFiles();

    });

}


// =====================================================
// FILE INFORMATION
// =====================================================

function updateFiles() {

    let totalSize = 0;


    selectedFiles.forEach(file => {

        totalSize += file.size;

    });


    const totalMB =
        totalSize / (1024 * 1024);


    const remainingMB =
        1024 - totalMB;


    // =============================================
    // 1 GB LIMIT
    // =============================================

    if (
        totalSize >
        1024 * 1024 * 1024
    ) {

        alert(
            "Maximum upload size is 1 GB."
        );


        selectedFiles.pop();


        displayFiles();
        updateFiles();


        return;

    }


    // =============================================
    // CHOOSE BUTTON
    // =============================================

    chooseBtn.innerHTML =
        selectedFiles.length === 0
            ? `
                <i class="fa-solid fa-folder-open"></i>
                Choose Files
              `
            : `${selectedFiles.length} Files Selected`;


    // =============================================
    // FILE INFO
    // =============================================

    fileInfo.innerHTML =
        `Selected: ${totalMB.toFixed(2)} MB / 1024 MB | Remaining: ${remainingMB.toFixed(2)} MB`;

}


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

const removeButton = fileItem.querySelector(".remove-btn");

if (removeButton) {
    removeButton.addEventListener(
        "click",
        () => removeFile(index)
    );
}

        fileList.appendChild(
            fileItem
        );

    });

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
// LOGIN
// =====================================================

function openLogin() {

    const modal =
        document.getElementById(
            "loginModal"
        );


    if (modal) {

        modal.style.display =
            "flex";

    }

}


function closeLogin() {

    const modal =
        document.getElementById(
            "loginModal"
        );


    if (modal) {

        modal.style.display =
            "none";

    }

}


window.addEventListener(
    "click",
    e => {

        const modal =
            document.getElementById(
                "loginModal"
            );


        if (
            modal &&
            e.target === modal
        ) {

            modal.style.display =
                "none";

        }

    }
);


// =====================================================
// CONVERSION
// =====================================================

// Image Converter has its own conversion handler
// in imageConverter.js.
// Generic PDF conversion must NOT run there.

if (!isImageConverterPage) {

    convertBtn.addEventListener(
        "click",
        async () => {


            // =============================================
            // CHECK FILE
            // =============================================

            if (
                selectedFiles.length === 0
            ) {

                alert(
                    "Please select at least one file."
                );

                return;

            }


            // =============================================
            // FORM DATA
            // =============================================

            const formData =
                new FormData();


            selectedFiles.forEach(file => {

                formData.append(
                    "files",
                    file
                );

            });


            formData.append(
                "outputFormat",
                "pdf"
            );


            // =============================================
            // BACKEND
            // =============================================

            const apiUrl =
                "/api/upload";


            console.log(
                "API:",
                apiUrl
            );


            // =============================================
            // CONVERTING BUTTON
            // =============================================

            convertBtn.disabled =
                true;


            convertBtn.innerHTML = `

                <i class="fa-solid fa-spinner fa-spin"></i>

                Converting...

            `;


            // =============================================
            // TOOL INFO
            // =============================================

            if (toolInfo) {

                toolInfo.innerHTML =
                    "Processing your files. Please wait...";

            }


            // =============================================
            // FILE STATUS
            // =============================================

            markFilesAsConverting();

            // START PROGRESS BAR
            ZFileoProgress.start();


            try {

                // =========================================
                // BACKEND REQUEST
                // =========================================

                const response =
                    await fetch(
                        apiUrl,
                        {
                            method: "POST",
                            body: formData
                        }
                    );


                const result =
                    await response.json();


                console.log(
                    "Server Response:",
                    result
                );


                // =========================================
                // ERROR
                // =========================================

                if (
                    !response.ok ||
                    !result.success
                ) {

                    throw new Error(
                        result.message ||
                        "Conversion failed."
                    );

                }


                // =========================================
                // SUCCESS
                // =========================================

                if (toolInfo) {

                    toolInfo.innerHTML =
                        "Conversion completed successfully!";

                }

                // CONVERSION ACTUALLY COMPLETED
                ZFileoProgress.complete();


                showConvertedFiles(
                    result
                );

            }

            catch (error) {

                console.error(
                    "Conversion Error:",
                    error
                );

                // STOP / HIDE PROGRESS BAR ON ERROR
                ZFileoProgress.hide();

                if (toolInfo) {

                    toolInfo.innerHTML =
                        "";

                }


                alert(
                    error.message ||
                    "Conversion Failed!"
                );


                markFilesAsFailed();

            }

            finally {

                convertBtn.disabled =
                    false;


                convertBtn.innerHTML = `

                    <i class="fa-solid fa-arrows-rotate"></i>

                    Convert Now

                `;

            }

        }
    );

}


// =====================================================
// CONVERTING STATUS
// =====================================================

function markFilesAsConverting() {

    const items =
        document.querySelectorAll(
            ".file-item"
        );


    items.forEach(item => {

        item.classList.add(
            "converting"
        );


        const status =
            document.createElement(
                "div"
            );


        status.className =
            "conversion-status";


        status.innerHTML = `

            <i class="fa-solid fa-spinner fa-spin"></i>

            Converting...

        `;


        item.appendChild(
            status
        );

        const removeButton = item.querySelector(".remove-btn");

        if (removeButton) {
          removeButton.style.display = "none";
        }

    });

}


// =====================================================
// FAILED STATUS
// =====================================================

function markFilesAsFailed() {

    const items =
        document.querySelectorAll(
            ".file-item"
        );


    items.forEach(item => {

        item.classList.remove(
            "converting"
        );


        const status =
            item.querySelector(
                ".conversion-status"
            );


        if (status) {

            status.innerHTML = `

                <i class="fa-solid fa-circle-xmark"></i>

                Conversion Failed

            `;

        }

    });

}


// =====================================================
// SHOW CONVERTED FILES
// =====================================================

function showConvertedFiles(result) {

    fileList.innerHTML = "";


    // =============================================
    // MULTIPLE FILES
    // =============================================

    if (
        Array.isArray(result.files)
    ) {

        result.files.forEach(
            (file, index) => {

                createConvertedFileCard(
                    file,
                    index
                );

            }
        );


        return;

    }


    // =============================================
    // SINGLE FILE
    // =============================================

    if (
        result.downloadUrl
    ) {

        createConvertedFileCard(

            {

                originalName:
                    selectedFiles[0]?.name ||
                    "converted-file",


                fileName:
                    result.fileName ||
                    createOutputFileName(
                        selectedFiles[0]?.name ||
                        "converted-file"
                    ),


                downloadUrl:
                    result.downloadUrl

            },

            0

        );


        return;

    }


    throw new Error(
        "Conversion completed, but converted file information was not received."
    );

}


// =====================================================
// CONVERTED FILE CARD
// =====================================================

function createConvertedFileCard(
    file,
    index
) {

    const card =
        document.createElement("div");


    card.className =
        "file-item converted-file";


    // =============================================
    // ORIGINAL NAME
    // =============================================

    const originalName =
        file.originalName ||
        selectedFiles[index]?.name ||
        selectedFiles[0]?.name ||
        "converted-file";


    // =============================================
    // EXTENSION
    // =============================================

    let extension =
        ".pdf";


    if (file.fileName) {

        const match =
            file.fileName.match(
                /\.[^/.]+$/
            );


        if (match) {

            extension =
                match[0];

        }

    }


    // =============================================
    // FINAL FILE NAME
    // =============================================

    const fileName =
        `ZFileo_${originalName.replace(
            /\.[^/.]+$/,
            ""
        )}${extension}`;


    // =============================================
    // DOWNLOAD URL
    // =============================================

    const downloadUrl =
        file.downloadUrl ||
        file.url;


    // =============================================
    // CARD
    // =============================================

    card.innerHTML = `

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


        <div
            class="converted-actions"
            style="
                display: flex;
                align-items: center;
                width: 100%;
                gap: 10px;
            "
        >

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


    // =============================================
    // PREVIEW
    // =============================================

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


    // =============================================
    // DOWNLOAD
    // =============================================

    const downloadButton =
        card.querySelector(
            ".download-btn"
        );


    downloadButton.addEventListener(
        "click",
        () => {

            downloadConvertedFile(
                downloadUrl,
                fileName,
                downloadButton
            );

        }
    );

}


// =====================================================
// PREVIEW MODAL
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


    document
        .getElementById(
            "closePreview"
        )
        .addEventListener(
            "click",
            closePreview
        );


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


    // =============================================
    // PREVIEW URL
    // =============================================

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


    // =============================================
    // PDF
    // =============================================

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


    // =============================================
    // IMAGE
    // =============================================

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


    // =============================================
    // OTHER
    // =============================================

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
// DOWNLOAD
// =====================================================

async function downloadConvertedFile(
    url,
    fileName,
    button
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


    // =============================================
    // BUTTON → DOWNLOADING
    // =============================================

    if (button) {

        button.disabled = true;

        button.innerHTML = `

            <i class="fa-solid fa-spinner fa-spin"></i>

            Downloading...

        `;

    }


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


        window.URL.revokeObjectURL(
            blobUrl
        );


        // =============================================
        // BUTTON → DOWNLOADED
        // =============================================

        if (button) {

            button.innerHTML = `

                <i class="fa-solid fa-circle-check"></i>

                Downloaded

            `;

        }

    }

    catch (error) {

        console.error(
            "Download Error:",
            error
        );


        if (button) {

            button.disabled = false;

            button.innerHTML = `

                <i class="fa-solid fa-download"></i>

                Download File

            `;

        }


        alert(
            "Download failed. Please try again."
        );

    }

}


// =====================================================
// OUTPUT FILE NAME
// =====================================================

function createOutputFileName(
    originalName
) {

    const baseName =
        originalName.replace(
            /\.[^/.]+$/,
            ""
        );


    return `ZFileo_${baseName}.pdf`;

}


// =====================================================
// EXPOSE FRONTEND FUNCTIONS
// =====================================================

window.showConvertedFiles =
    showConvertedFiles;

window.openPreview =
    openPreview;

window.closePreview =
    closePreview;

window.downloadConvertedFile =
    downloadConvertedFile;