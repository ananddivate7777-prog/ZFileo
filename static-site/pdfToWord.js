const dropArea = document.getElementById("dropArea");
const fileInput = document.getElementById("fileInput");
const chooseBtn = document.getElementById("chooseBtn");
const convertBtn = document.getElementById("convertBtn");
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


    const file = fileInput.files[0];


    // =================================================
    // PDF VALIDATION
    // =================================================

    if (
        file.type !== "application/pdf" &&
        !file.name.toLowerCase().endsWith(".pdf")
    ) {

        alert("Please select a PDF file.");

        fileInput.value = "";

        return;

    }


    selectedFile = file;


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


    const file = files[0];


    // =================================================
    // PDF VALIDATION
    // =================================================

    if (
        file.type !== "application/pdf" &&
        !file.name.toLowerCase().endsWith(".pdf")
    ) {

        alert("Please drop a PDF file.");

        return;

    }


    selectedFile = file;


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
// PDF TO WORD
// =====================================================

convertBtn.addEventListener(
    "click",
    async () => {

        if (!selectedFile) {

            alert(
                "Please select a PDF file."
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

        convertBtn.disabled = true;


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
                    "/api/pdf-to-word",
                    {
                        method: "POST",
                        body: formData
                    }
                );


            const result =
                await response.json();


            console.log(
                "PDF to Word Response:",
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
                    "PDF to Word conversion failed."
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
                "PDF to Word Error:",
                error
            );

            // STOP / HIDE PROGRESS BAR ON ERROR
            ZFileoProgress.hide();

            alert(
                error.message ||
                "PDF to Word conversion failed!"
            );

        }

        finally {

            convertBtn.disabled = false;


            convertBtn.innerHTML = `

                <i class="fa-solid fa-file-word"></i>

                Convert to Word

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

    const originalName =
        selectedFile?.name ||
        "converted-file.pdf";


    const baseName =
        originalName.replace(
            /\.[^/.]+$/,
            ""
        );


    const fileName =
        `ZFileo_${baseName}.docx`;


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
    // ESCAPE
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


    // =================================================
    // WORD PREVIEW MESSAGE
    // =================================================

    // IMPORTANT:
    // We intentionally DO NOT render the DOCX here.
    // This prevents users from seeing an incorrect
    // document sequence/layout.

    if (
        fileName
            .toLowerCase()
            .endsWith(".docx")
    ) {

        content.innerHTML = `

            <div
                class="preview-unavailable"
                style="
                    width: 100%;
                    min-height: 300px;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    text-align: center;
                    padding: 40px 25px;
                    box-sizing: border-box;
                "
            >

                <i
                    class="fa-solid fa-triangle-exclamation"
                    style="
                        font-size: 42px;
                        margin-bottom: 18px;
                    "
                ></i>


                <div
                    style="
                        font-size: 20px;
                        font-weight: 700;
                        margin-bottom: 10px;
                    "
                >

                    Unable to load preview

                </div>


                <div
                    style="
                        max-width: 500px;
                        line-height: 1.6;
                        margin-bottom: 22px;
                    "
                >

                    The Word file was converted successfully,
                    but a reliable preview is not available.

                    <br>

                    You can download the output file
                    and open it in Microsoft Word
                    or another compatible application.

                </div>


                <button
                    type="button"
                    id="previewDownloadBtn"
                    style="
                        border: none;
                        border-radius: 8px;
                        padding: 11px 22px;
                        font-size: 15px;
                        font-weight: 600;
                        cursor: pointer;
                    "
                >

                    <i class="fa-solid fa-download"></i>

                    Download Output

                </button>

            </div>

        `;


        // =================================================
        // DOWNLOAD FROM PREVIEW MODAL
        // =================================================

        const previewDownloadBtn =
            document.getElementById(
                "previewDownloadBtn"
            );


        if (previewDownloadBtn) {

            previewDownloadBtn.addEventListener(
                "click",
                async () => {

                    const originalHTML =
                        previewDownloadBtn.innerHTML;


                    previewDownloadBtn.disabled =
                        true;


                    previewDownloadBtn.innerHTML = `

                        <i class="fa-solid fa-spinner fa-spin"></i>

                        Downloading...

                    `;


                    try {

                        await downloadPreviewFile(
                            downloadUrl,
                            fileName
                        );


                        previewDownloadBtn.innerHTML = `

                            <i class="fa-solid fa-circle-check"></i>

                            Downloaded

                        `;


                        setTimeout(() => {

                            previewDownloadBtn.disabled =
                                false;

                            previewDownloadBtn.innerHTML =
                                originalHTML;

                        }, 2000);

                    }

                    catch (error) {

                        console.error(
                            "Preview Download Error:",
                            error
                        );


                        previewDownloadBtn.disabled =
                            false;


                        previewDownloadBtn.innerHTML =
                            originalHTML;


                        alert(
                            "Download failed. Please try again."
                        );

                    }

                }
            );

        }


        modal.style.display =
            "flex";


        return;

    }


    // =================================================
    // NORMAL PDF PREVIEW
    // =================================================

    const fullUrl =
        downloadUrl.startsWith("http")
            ? downloadUrl
            : window.location.origin +
              downloadUrl;


    modal.style.display =
        "flex";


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


        content.innerHTML =
            "";


        content.appendChild(
            iframe
        );


        return;

    }


    // =================================================
    // IMAGE PREVIEW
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


        content.innerHTML =
            "";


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
// DOWNLOAD FROM PREVIEW MODAL
// =====================================================

async function downloadPreviewFile(
    url,
    fileName
) {

    const fullUrl =
        url.startsWith("http")
            ? url
            : window.location.origin +
              url;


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