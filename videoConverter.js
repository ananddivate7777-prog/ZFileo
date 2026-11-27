// =====================================================
// ZFileo - VIDEO CONVERTER
// videoConverter.js
// =====================================================

document.addEventListener("DOMContentLoaded", () => {

    // =====================================================
    // ELEMENTS
    // =====================================================

    const convertBtn = document.getElementById("convertBtn");
    const videoFile = document.getElementById("videoFile");
    const chooseBtn = document.getElementById("chooseBtn");

    const uploadBox = document.getElementById("dropArea");

    const fileList = document.getElementById("fileList");
    const fileInfo = document.getElementById("fileInfo");

    const formatDropdownBtn =
        document.getElementById("formatDropdownBtn");

    const formatMenu =
        document.getElementById("formatMenu");

    const selectedFormat =
        document.getElementById("selectedFormat");

    const outputFormat =
        document.getElementById("outputFormat");


    // =====================================================
    // ELEMENT CHECK
    // =====================================================

    const missing = [];

    if (!convertBtn) missing.push("convertBtn");
    if (!videoFile) missing.push("videoFile");
    if (!chooseBtn) missing.push("chooseBtn");
    if (!uploadBox) missing.push("dropArea");
    if (!fileList) missing.push("fileList");
    if (!fileInfo) missing.push("fileInfo");
    if (!formatDropdownBtn) missing.push("formatDropdownBtn");
    if (!formatMenu) missing.push("formatMenu");
    if (!selectedFormat) missing.push("selectedFormat");
    if (!outputFormat) missing.push("outputFormat");

    if (missing.length > 0) {

        console.error(
            "Video Converter missing elements:",
            missing
        );

        return;
    }


    // =====================================================
    // VARIABLES
    // =====================================================

    let selectedFile = null;
    let selectedOutputFormat = "";


    // =====================================================
    // SUPPORTED INPUT VIDEO FORMATS
    // =====================================================

    const supportedExtensions = [
        "mp4",
        "mkv",
        "avi",
        "mov",
        "wmv",
        "flv",
        "webm",
        "mpeg",
        "mpg",
        "m4v",
        "ts",
        "m2ts",
        "mts",
        "vob",
        "ogv",
        "f4v",
        "asf",
        "m2v",
        "ogm",
        "gif",
        "ivf",
        "y4m",
        "nut"
    ];


    // =====================================================
    // CHOOSE FILE
    // =====================================================

    chooseBtn.addEventListener("click", (e) => {

        e.preventDefault();
        e.stopPropagation();

        videoFile.click();

    });


    // =====================================================
    // FILE SELECT
    // =====================================================

    videoFile.addEventListener("change", (e) => {

        const file =
            e.target.files &&
            e.target.files[0];

        if (!file) {
            return;
        }

        handleVideoFile(file);

        // Same file can be selected again
        videoFile.value = "";

    });


    // =====================================================
    // HANDLE VIDEO FILE
    // =====================================================

    function handleVideoFile(file) {

        if (!isSupportedVideo(file)) {

            alert(
                "Please select a supported video file."
            );

            return;
        }

        selectedFile = file;

        displaySelectedFile();

        updateFileInfo();

    }


    // =====================================================
    // DRAG ENTER / OVER
    // =====================================================

    uploadBox.addEventListener(
        "dragenter",
        (e) => {

            e.preventDefault();
            e.stopPropagation();

            uploadBox.style.borderColor =
                "#5b5cf0";

            uploadBox.style.background =
                "#eef2ff";

        }
    );


    uploadBox.addEventListener(
        "dragover",
        (e) => {

            e.preventDefault();
            e.stopPropagation();

            uploadBox.style.borderColor =
                "#5b5cf0";

            uploadBox.style.background =
                "#eef2ff";

        }
    );


    // =====================================================
    // DRAG LEAVE
    // =====================================================

    uploadBox.addEventListener(
        "dragleave",
        (e) => {

            e.preventDefault();
            e.stopPropagation();

            uploadBox.style.borderColor =
                "#cfd2ff";

            uploadBox.style.background =
                "#fff";

        }
    );


    // =====================================================
    // DROP
    // =====================================================

    uploadBox.addEventListener(
        "drop",
        (e) => {

            e.preventDefault();
            e.stopPropagation();

            uploadBox.style.borderColor =
                "#cfd2ff";

            uploadBox.style.background =
                "#fff";

            const files =
                Array.from(
                    e.dataTransfer.files || []
                );

            if (files.length === 0) {
                return;
            }

            // Video converter accepts ONE video
            handleVideoFile(files[0]);

        }
    );


    // =====================================================
    // CHECK VIDEO
    // =====================================================

    function isSupportedVideo(file) {

        if (!file) {
            return false;
        }

        const extension =
            getExtension(file.name).toLowerCase();

        return (

            (
                file.type &&
                file.type.startsWith("video/")
            )

            ||

            supportedExtensions.includes(
                extension
            )

        );

    }


    // =====================================================
    // DISPLAY SELECTED FILE
    // =====================================================

    function displaySelectedFile() {

        fileList.innerHTML = "";

        if (!selectedFile) {
            return;
        }

        const fileItem =
            document.createElement("div");

        fileItem.className =
            "file-item";

        fileItem.innerHTML = `

            <span>
                ${escapeHTML(selectedFile.name)}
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


        if (removeButton) {

            removeButton.addEventListener(
                "click",
                removeSelectedFile
            );

        }

    }


    // =====================================================
    // FILE INFO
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
            <i class="fa-solid fa-video"></i>
            Video Selected
        `;


        fileInfo.textContent =
            selectedFile.name;

    }


    // =====================================================
    // REMOVE FILE
    // =====================================================

    function removeSelectedFile() {

        selectedFile = null;

        fileList.innerHTML = "";

        videoFile.value = "";

        updateFileInfo();

    }


    // =====================================================
    // ESCAPE HTML
    // =====================================================

    function escapeHTML(text) {

        const div =
            document.createElement("div");

        div.textContent =
            text;

        return div.innerHTML;

    }


    // =====================================================
    // FORMAT DROPDOWN
    // =====================================================

    formatDropdownBtn.addEventListener(
        "click",
        function (e) {

            e.preventDefault();
            e.stopPropagation();

            const isOpen =
                formatMenu.classList.contains("active");


            if (isOpen) {

                formatMenu.classList.remove(
                    "active"
                );

            } else {

                formatMenu.classList.add(
                    "active"
                );

            }

        }
    );


    // =====================================================
    // FORMAT BUTTONS
    // =====================================================

    const formatButtons =
        formatMenu.querySelectorAll(
            "[data-format]"
        );


    console.log(
        "Video format buttons found:",
        formatButtons.length
    );


    formatButtons.forEach(
        function (button) {

            button.addEventListener(
                "click",
                function (e) {

                    e.preventDefault();
                    e.stopPropagation();


                    const format =
                        button.getAttribute(
                            "data-format"
                        );


                    if (!format) {
                        return;
                    }


                    // -----------------------------------------
                    // SAVE FORMAT
                    // -----------------------------------------

                    selectedOutputFormat =
                        format
                            .trim()
                            .toLowerCase()
                            .replace(".", "");


                    // -----------------------------------------
                    // UPDATE VISIBLE TEXT
                    // -----------------------------------------

                    selectedFormat.textContent =
                        selectedOutputFormat.toUpperCase();


                    // -----------------------------------------
                    // UPDATE HIDDEN INPUT
                    // -----------------------------------------

                    outputFormat.value =
                        selectedOutputFormat;


                    // -----------------------------------------
                    // SELECTED CLASS
                    // -----------------------------------------

                    formatButtons.forEach(
                        function (btn) {

                            btn.classList.remove(
                                "selected"
                            );

                        }
                    );


                    button.classList.add(
                        "selected"
                    );


                    // -----------------------------------------
                    // CLOSE DROPDOWN
                    // -----------------------------------------

                    formatMenu.classList.remove(
                        "active"
                    );


                    console.log(
                        "Selected output format:",
                        selectedOutputFormat
                    );

                }
            );

        }
    );


    // =====================================================
    // CLOSE DROPDOWN OUTSIDE
    // =====================================================

    document.addEventListener(
        "click",
        function (e) {

            if (
                !formatDropdownBtn.contains(e.target) &&
                !formatMenu.contains(e.target)
            ) {

                formatMenu.classList.remove(
                    "active"
                );

            }

        }
    );


    // =====================================================
    // CONVERT
    // =====================================================

    convertBtn.addEventListener(
        "click",
        async function (e) {

            e.preventDefault();
            e.stopPropagation();


            // ---------------------------------------------
            // FILE CHECK
            // ---------------------------------------------

            if (!selectedFile) {

                alert(
                    "Please select a video file first."
                );

                return;

            }


            // ---------------------------------------------
            // FORMAT CHECK
            // ---------------------------------------------

            if (!selectedOutputFormat) {

                alert(
                    "Please select an output format."
                );

                return;

            }


            // ---------------------------------------------
            // FORM DATA
            // ---------------------------------------------

            const formData =
                new FormData();


            // IMPORTANT:
            // Backend uses req.file
            // Multer uses upload.single("file")

            formData.append(
                "file",
                selectedFile
            );


            // IMPORTANT:
            // Backend expects outputFormat

            formData.append(
                "outputFormat",
                selectedOutputFormat
            );


            // ---------------------------------------------
            // DEBUG
            // ---------------------------------------------

            console.log(
                "Sending video:"
            );

            console.log(
                "File:",
                selectedFile.name
            );

            console.log(
                "Output Format:",
                selectedOutputFormat
            );


            // ---------------------------------------------
            // BUTTON
            // ---------------------------------------------

            const originalButtonHTML =
                convertBtn.innerHTML;


            convertBtn.disabled =
                true;


            convertBtn.innerHTML = `
                <i class="fa-solid fa-spinner fa-spin"></i>
                Converting...
            `;

            // START PROGRESS BAR
            ZFileoProgress.start();


            try {

                // -----------------------------------------
                // REQUEST
                // -----------------------------------------

                const response =
                    await fetch(
                        "/api/video-convert",
                        {
                            method: "POST",
                            body: formData
                        }
                    );


                // -----------------------------------------
                // JSON
                // -----------------------------------------

                const result =
                    await response.json();


                console.log(
                    "Video Convert Response:",
                    result
                );


                if (
                    !response.ok ||
                    !result.success
                ) {

                    throw new Error(
                        result.message ||
                        "Video conversion failed."
                    );

                }

                
                // CONVERSION ACTUALLY COMPLETED
                ZFileoProgress.complete();



                // -----------------------------------------
                // RESULT
                // -----------------------------------------

                showConvertedFile(result);

            }

            catch (error) {

                console.error(
                    "Video Conversion Error:",
                    error
                );

                
                // STOP / HIDE PROGRESS BAR ON ERROR
                ZFileoProgress.hide();



                alert(
                    error.message ||
                    "Video conversion failed."
                );

            }

            finally {

                convertBtn.disabled =
                    false;

                convertBtn.innerHTML =
                    originalButtonHTML;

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

const backendFileName =
    result.fileName ||
    `converted.${selectedOutputFormat}`;

let extension = getExtension(backendFileName);

if (!extension) {
    extension = "." + selectedOutputFormat;
}

// Remove extension
let baseName = backendFileName.replace(/\.[^/.]+$/, "");

// Remove all existing ZFileo_ prefixes
baseName = baseName.replace(/^(ZFileo_)+/i, "");

// Add exactly one ZFileo_ prefix
let fileName = `ZFileo_${baseName}${extension}`;

        // ---------------------------------------------
        // CLEAR OLD
        // ---------------------------------------------

        fileList.innerHTML = "";


        // ---------------------------------------------
        // CARD
        // ---------------------------------------------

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
                    title="${escapeHTML(fileName)}"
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
                    style="
                        flex:1;
                        text-align:center;
                    "
                >

                    <i class="fa-solid fa-eye"></i>

                    Preview

                </button>


                <button
                    type="button"
                    class="download-btn"
                    style="
                        flex:1;
                        text-align:center;
                    "
                >

                    <i class="fa-solid fa-download"></i>

                    Download File

                </button>

            </div>

        `;


        fileList.appendChild(card);


        // ---------------------------------------------
        // PREVIEW
        // ---------------------------------------------

        const previewButton =
            card.querySelector(
                ".preview-file-btn"
            );


        previewButton.addEventListener(
            "click",
            function (e) {

                e.preventDefault();
                e.stopPropagation();

                openPreview(
                    result.previewUrl ||
                    result.downloadUrl,
                    fileName
                );

            }
        );


        // ---------------------------------------------
        // DOWNLOAD
        // ---------------------------------------------

        const downloadButton =
            card.querySelector(
                ".download-btn"
            );


        downloadButton.addEventListener(
            "click",
            function (e) {

                e.preventDefault();
                e.stopPropagation();

                downloadFile(
                    result.downloadUrl,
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

        if (!fileName) {
            return "";
        }

        const match =
            fileName.match(
                /\.[^/.]+$/
            );

        return match
            ? match[0]
            : "";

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
                        Video Preview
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


        const closeButton =
            modal.querySelector(
                "#closePreview"
            );


        closeButton.addEventListener(
            "click",
            closePreview
        );


        modal.addEventListener(
            "click",
            function (e) {

                if (e.target === modal) {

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
        previewUrl,
        fileName
    ) {

        if (!previewUrl) {

            alert(
                "Preview is not available."
            );

            return;

        }


        const modal =
            createPreviewModal();


        const title =
            modal.querySelector(
                "#previewTitle"
            );


        const content =
            modal.querySelector(
                "#previewContent"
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


        let fullUrl =
            previewUrl;


        if (
            !fullUrl.startsWith("http")
        ) {

            fullUrl =
                window.location.origin +
                fullUrl;

        }


        const video =
            document.createElement("video");


        video.src =
            fullUrl;

        video.controls =
            true;

        video.preload =
            "metadata";

        video.playsInline =
            true;

        video.className =
            "video-preview";


        video.style.width =
            "100%";

        video.style.maxWidth =
            "100%";

        video.style.maxHeight =
            "70vh";


        video.addEventListener(
            "error",
            function () {

                content.innerHTML = `

                    <div class="preview-unavailable">

                        <i class="fa-solid fa-triangle-exclamation"></i>

                        Unable to load video preview.

                    </div>

                `;

            }
        );


        content.innerHTML = "";

        content.appendChild(
            video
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
            modal.querySelector(
                "#previewContent"
            );


        const video =
            content?.querySelector(
                "video"
            );


        if (video) {

            video.pause();

            video.removeAttribute(
                "src"
            );

            video.load();

        }


        modal.style.display =
            "none";


        if (content) {

            content.innerHTML =
                "";

        }

    }


    // =====================================================
    // ESC KEY
    // =====================================================

    document.addEventListener(
        "keydown",
        function (e) {

            if (e.key === "Escape") {

                closePreview();

            }

        }
    );


    // =====================================================
    // DOWNLOAD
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


        const originalHTML =
            downloadButton.innerHTML;


        downloadButton.disabled =
            true;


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

                    window.URL.revokeObjectURL(
                        blobUrl
                    );

                },
                1000
            );


            downloadButton.innerHTML = `
                <i class="fa-solid fa-circle-check"></i>
                Downloaded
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
                "Download failed."
            );

        }

    }


    // =====================================================
    // INITIAL STATE
    // =====================================================

    updateFileInfo();


    console.log(
        "ZFileo videoConverter.js loaded successfully!"
    );

});


// =====================================================
// SELECT FORMAT FROM URL
// =====================================================

document.addEventListener("DOMContentLoaded", () => {

    const params =
        new URLSearchParams(
            window.location.search
        );

    const format =
        params.get("format");


    if (format) {

        const formatButton =
            document.querySelector(
                ".format-dropdown-btn"
            );

        const formatMenu =
            document.querySelector(
                ".format-menu"
            );

        const formatButtons =
            document.querySelectorAll(
                ".format-menu button"
            );


        if (
            formatButton &&
            formatButtons.length
        ) {

            formatButtons.forEach(
                button => {

                    const buttonFormat =
                        button.dataset.format;


                    if (
                        buttonFormat &&
                        buttonFormat.toLowerCase() ===
                        format.toLowerCase()
                    ) {

                        // Select format
                        button.click();

                    }

                }
            );

        }


        // =================================================
        // IMPORTANT:
        // URL SE FORMAT REMOVE KAR DO
        // =================================================

        window.history.replaceState(
            {},
            document.title,
            window.location.pathname
        );

    }

});