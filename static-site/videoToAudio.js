// =====================================================
// VIDEO TO AUDIO
// =====================================================


// =====================================================
// ELEMENTS
// =====================================================

const convertAudioBtn =
    document.getElementById("convertAudioBtn");

const videoFile =
    document.getElementById("videoFile");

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
// CHECK REQUIRED ELEMENTS
// =====================================================

if (
    !convertAudioBtn ||
    !videoFile ||
    !chooseBtn ||
    !uploadBox ||
    !fileList ||
    !fileInfo
) {

    console.error(
        "Video to Audio: Required HTML element is missing."
    );

}


// =====================================================
// CHOOSE VIDEO
// =====================================================

chooseBtn.addEventListener(
    "click",
    () => {

        videoFile.click();

    }
);


// =====================================================
// FILE SELECT
// =====================================================

videoFile.addEventListener(
    "change",
    (e) => {

        const file =
            e.target.files[0];


        if (!file) {

            return;

        }


        // =================================================
        // VALIDATE VIDEO
        // =================================================

        if (
            !file.type ||
            !file.type.startsWith("video/")
        ) {

            alert(
                "Please select a valid video file."
            );

            videoFile.value = "";

            return;

        }


        selectedFile =
            file;


        displayFile();

        updateFileInfo();


        // Allow selecting same file again

        videoFile.value = "";

    }
);


// =====================================================
// DRAG ENTER / OVER
// =====================================================

["dragenter", "dragover"].forEach(
    event => {

        uploadBox.addEventListener(
            event,
            (e) => {

                e.preventDefault();
                e.stopPropagation();


                uploadBox.style.borderColor =
                    "#5b5cf0";

                uploadBox.style.background =
                    "#eef2ff";

            }
        );

    }
);


// =====================================================
// DRAG LEAVE / DROP
// =====================================================

["dragleave", "drop"].forEach(
    event => {

        uploadBox.addEventListener(
            event,
            (e) => {

                e.preventDefault();
                e.stopPropagation();


                uploadBox.style.borderColor =
                    "#cfd2ff";

                uploadBox.style.background =
                    "#fff";

            }
        );

    }
);


// =====================================================
// DROP VIDEO
// =====================================================

uploadBox.addEventListener(
    "drop",
    (e) => {

        e.preventDefault();


        const files =
            Array.from(
                e.dataTransfer.files
            );


        if (files.length === 0) {

            return;

        }


        const file =
            files[0];


        // =================================================
        // VALIDATE
        // =================================================

        if (
            !file.type ||
            !file.type.startsWith("video/")
        ) {

            alert(
                "Please select a video file only."
            );

            return;

        }


        selectedFile =
            file;


        displayFile();

        updateFileInfo();

    }
);


// =====================================================
// DISPLAY SELECTED FILE
// =====================================================

function displayFile() {

    fileList.innerHTML =
        "";


    if (!selectedFile) {

        return;

    }


    const fileItem =
        document.createElement(
            "div"
        );


    fileItem.className =
        "file-item";


    fileItem.innerHTML = `

        <span>

            ${escapeHTML(
                selectedFile.name
            )}

        </span>


        <sup
            class="remove-btn"
            title="Remove file"
        >

            ✖

        </sup>

    `;


    fileList.appendChild(
        fileItem
    );


    // =================================================
    // REMOVE BUTTON
    // =================================================

    const removeButton =
        fileItem.querySelector(
            ".remove-btn"
        );


    removeButton.addEventListener(
        "click",
        removeFile
    );

}


// =====================================================
// UPDATE FILE INFO
// =====================================================

function updateFileInfo() {

    if (!selectedFile) {

        chooseBtn.innerHTML = `

            <i class="fa-solid fa-folder-open"></i>

            Choose Video

        `;


        fileInfo.textContent =
            "No video selected";


        return;

    }


    chooseBtn.innerHTML = `

        <i class="fa-solid fa-file-video"></i>

        Video Selected

    `;


    fileInfo.textContent =
        selectedFile.name;

}


// =====================================================
// REMOVE FILE
// =====================================================

function removeFile() {

    selectedFile =
        null;


    fileList.innerHTML =
        "";


    updateFileInfo();

}


// =====================================================
// HTML SECURITY
// =====================================================

function escapeHTML(text) {

    const div =
        document.createElement(
            "div"
        );


    div.textContent =
        text;


    return div.innerHTML;

}


// =====================================================
// CONVERT VIDEO TO AUDIO
// =====================================================

convertAudioBtn.addEventListener(
    "click",
    async () => {


        // =================================================
        // VALIDATE FILE
        // =================================================

        if (!selectedFile) {

            alert(
                "Please select a video file first."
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
        // BUTTON LOADING
        // =================================================

        convertAudioBtn.disabled =
            true;


        convertAudioBtn.innerHTML = `

            <i class="fa-solid fa-spinner fa-spin"></i>

            Converting...

        `;

        // START PROGRESS BAR
        ZFileoProgress.start();



        try {

            console.log(
                "Sending Video to Audio request..."
            );


            // =================================================
            // BACKEND
            // =================================================

            const response =
                await fetch(
                    "/api/video-to-audio",
                    {
                        method: "POST",
                        body: formData
                    }
                );


            // =================================================
            // RESPONSE
            // =================================================

            let result;


            try {

                result =
                    await response.json();

            }

            catch {

                throw new Error(
                    "Server returned an invalid response."
                );

            }


            console.log(
                "Video to Audio Response:",
                result
            );


            // =================================================
            // CHECK RESPONSE
            // =================================================

            if (
                !response.ok ||
                !result.success
            ) {

                throw new Error(
                    result.message ||
                    "Video to audio conversion failed."
                );

            }

            // CONVERSION ACTUALLY COMPLETED
            ZFileoProgress.complete();

            // =================================================
            // SHOW RESULT
            // =================================================

            showAudioFile(
                result
            );

        }

        catch (error) {

            console.error(
                "Video to Audio Error:",
                error
            );

            // STOP / HIDE PROGRESS BAR ON ERROR
            ZFileoProgress.hide();



            alert(
                error.message ||
                "Video to audio conversion failed."
            );

        }

        finally {

            // =================================================
            // RESET BUTTON
            // =================================================

            convertAudioBtn.disabled =
                false;


            convertAudioBtn.innerHTML = `

                <i class="fa-solid fa-music"></i>

                Convert to Audio

            `;

        }

    }
);


// =====================================================
// SHOW CONVERTED AUDIO
// =====================================================

function showAudioFile(result) {

    if (!result) {

        throw new Error(
            "No conversion result received."
        );

    }


    if (!result.downloadUrl) {

        throw new Error(
            "Converted audio information was not received."
        );

    }


    // =================================================
    // BACKEND FILE NAME
    // =================================================

    const backendFileName =
        result.fileName ||
        "audio.mp3";


    // =================================================
    // REMOVE EXTENSION
    // =================================================

    const baseName =
        backendFileName.replace(
            /\.[^/.]+$/,
            ""
        );


    // =================================================
    // ZFileo FILE NAME
    // =================================================

    const fileName =
        `ZFileo_${baseName}.mp3`;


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


        <!-- ACTION BUTTONS -->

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

                    Audio Preview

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
        (e) => {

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
        (e) => {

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
// OPEN AUDIO PREVIEW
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
        "Audio Preview:",
        fullUrl
    );


    // =================================================
    // AUDIO PLAYER
    // =================================================

    const audio =
        document.createElement(
            "audio"
        );


    audio.controls =
        true;


    audio.preload =
        "metadata";


    audio.className =
        "audio-preview";


    audio.src =
        fullUrl;


    audio.addEventListener(
        "error",
        () => {

            content.innerHTML = `

                <div class="preview-unavailable">

                    <i class="fa-solid fa-triangle-exclamation"></i>

                    Unable to load audio preview.

                </div>

            `;

        }
    );


    content.innerHTML =
        "";


    content.appendChild(
        audio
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


    const content =
        document.getElementById(
            "previewContent"
        );


    if (content) {

        content.innerHTML =
            "";

    }


    modal.style.display =
        "none";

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
    // DOWNLOADING
    // =================================================

    downloadButton.disabled =
        true;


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


        setTimeout(
            () => {

                window.URL.revokeObjectURL(
                    blobUrl
                );

            },
            1000
        );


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
        // RESET
        // =================================================

        setTimeout(
            () => {

                downloadButton.innerHTML =
                    originalHTML;

            },
            2000
        );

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


        downloadButton.disabled =
            false;


        setTimeout(
            () => {

                downloadButton.innerHTML =
                    originalHTML;

            },
            2000
        );


        alert(
            error.message ||
            "Download failed. Please try again."
        );

    }

}