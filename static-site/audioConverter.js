// =====================================================
// ZFileo - AUDIO CONVERTER
// audioConverter.js
// =====================================================

document.addEventListener("DOMContentLoaded", () => {

    // =====================================================
    // ELEMENTS
    // =====================================================

    const convertBtn =
        document.getElementById("convertBtn");

    const audioFile =
        document.getElementById("audioFile");

    const chooseBtn =
        document.getElementById("chooseBtn");

    const uploadBox =
        document.getElementById("dropArea");

    const fileList =
        document.getElementById("fileList");

    const fileInfo =
        document.getElementById("fileInfo");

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
    if (!audioFile) missing.push("audioFile");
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
            "Audio Converter missing elements:",
            missing
        );

        return;
    }


    // =====================================================
    // ENABLE MULTIPLE FILE SELECTION
    // =====================================================

    // SINGLE FILE SELECTION

    audioFile.multiple = false;


    // =====================================================
    // VARIABLES
    // =====================================================

    let selectedFiles = [];

    let selectedOutputFormat = "";


    // =====================================================
    // SUPPORTED INPUT AUDIO FORMATS
    // =====================================================

    const supportedExtensions = [

        "mp3",
        "mpeg",
        "mpg",
        "wav",
        "aac",
        "flac",
        "ogg",
        "oga",
        "m4a",
        "wma",
        "opus",
        "aiff",
        "aif",
        "amr",
        "ac3",
        "mka",
        "au"

    ];


    // =====================================================
    // CHOOSE FILE
    // =====================================================

    chooseBtn.addEventListener(
        "click",
        (e) => {

            e.preventDefault();
            e.stopPropagation();

            audioFile.click();

        }
    );


    // =====================================================
    // FILE SELECT
    // =====================================================

    audioFile.addEventListener("change", (e) => {

    const file = e.target.files?.[0];

    if (!file) return;

    selectedFiles = [];
    fileList.innerHTML = "";

    handleAudioFile(file);

    audioFile.value = "";

});


    // =====================================================
    // HANDLE AUDIO FILE
    // =====================================================

    function handleAudioFile(file) {

        if (!isSupportedAudio(file)) {

            alert(
                `${file.name} is not a supported audio file.`
            );

            return;
        }


        // Avoid duplicate file selection

        const alreadySelected =
            selectedFiles.some(
                selected =>
                    selected.name === file.name &&
                    selected.size === file.size &&
                    selected.lastModified === file.lastModified
            );


        if (alreadySelected) {
            return;
        }


        selectedFiles.push(file);


        displaySelectedFiles();


        updateFileInfo();

    }


    // =====================================================
    // DRAG ENTER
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


    // =====================================================
    // DRAG OVER
    // =====================================================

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


            const file = e.dataTransfer.files?.[0];

if (!file) return;

selectedFiles = [];
fileList.innerHTML = "";

handleAudioFile(file);

        }
    );


    // =====================================================
    // CHECK AUDIO
    // =====================================================

    function isSupportedAudio(file) {

        if (!file) {
            return false;
        }

        const extension =
            getExtension(file.name)
                .toLowerCase()
                .replace(".", "");

        return (
            (
                file.type &&
                file.type.startsWith("audio/")
            )
            ||
            supportedExtensions.includes(
                extension
            )
        );

    }


    // =====================================================
    // DISPLAY SELECTED FILES
    // =====================================================

    function displaySelectedFiles() {

        fileList.innerHTML = "";


        if (selectedFiles.length === 0) {
            return;
        }


        selectedFiles.forEach(
            (file, index) => {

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


                fileList.appendChild(
                    fileItem
                );


                const removeButton =
                    fileItem.querySelector(
                        ".remove-btn"
                    );


                if (removeButton) {

                    removeButton.addEventListener(
                        "click",
                        function () {

                            removeSelectedFile(index);

                        }
                    );

                }

            }
        );

    }


    // =====================================================
    // FILE INFO
    // =====================================================

    function updateFileInfo() {

        if (selectedFiles.length === 0) {

            chooseBtn.innerHTML = `
                <i class="fa-solid fa-folder-open"></i>
                Choose Audio
            `;


            fileInfo.textContent =
                "No audio selected";


            return;
        }


        chooseBtn.innerHTML = `
            <i class="fa-solid fa-music"></i>
            Audio Selected
        `;


        if (selectedFiles.length === 1) {

            fileInfo.textContent =
                selectedFiles[0].name;

        } else {

            fileInfo.textContent =
                `${selectedFiles.length} audio files selected`;

        }

    }


    // =====================================================
    // REMOVE FILE
    // =====================================================

    function removeSelectedFile(index) {

        selectedFiles.splice(
            index,
            1
        );


        audioFile.value = "";


        displaySelectedFiles();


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
                formatMenu.classList.contains(
                    "active"
                );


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
        "Audio format buttons found:",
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
                        "Selected audio output format:",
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
                !formatDropdownBtn.contains(
                    e.target
                )

                &&

                !formatMenu.contains(
                    e.target
                )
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

            if (selectedFiles.length === 0) {

                alert(
                    "Please select an audio file first."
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


            selectedFiles.forEach(
                file => {

                    formData.append(
                        "files",
                        file
                    );

                }
            );


            // Backend expects outputFormat

            formData.append(
                "outputFormat",
                selectedOutputFormat
            );


            // ---------------------------------------------
            // DEBUG
            // ---------------------------------------------

            console.log(
                "Sending audio files:"
            );


            selectedFiles.forEach(
                file => {

                    console.log(
                        "File:",
                        file.name
                    );

                }
            );


            console.log(
                "Total Files:",
                selectedFiles.length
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
                        "/api/audio-convert",
                        {
                            method: "POST",
                            body: formData
                        }
                    );


                // -----------------------------------------
                // JSON
                // -----------------------------------------

                const text =
                    await response.text();


                console.log(
                    "STATUS:",
                    response.status
                );


                console.log(
                    "RESPONSE:",
                    text
                );


                let result;


                try {

                    result =
                        JSON.parse(text);

                }

                catch (error) {

                    throw new Error(
                        "Server returned non-JSON response: " +
                        text.substring(0, 200)
                    );

                }


                console.log(
                    "Audio Convert Response:",
                    result
                );


                if (
                    !response.ok ||
                    !result.success
                ) {

                    throw new Error(
                        result.message ||
                        "Audio conversion failed."
                    );

                }

                // CONVERSION ACTUALLY COMPLETED
                ZFileoProgress.complete();


                // -----------------------------------------
                // RESULT
                // -----------------------------------------

                showConvertedFiles(
                    result
                );

            }


            catch (error) {

                console.error(
                    "Audio Conversion Error:",
                    error
                );

                // STOP / HIDE PROGRESS BAR ON ERROR
                ZFileoProgress.hide();

                alert(
                    error.message ||
                    "Audio conversion failed."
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
    // SHOW CONVERTED FILES
    // =====================================================

    function showConvertedFiles(result) {

        // -------------------------------------------------
        // MULTIPLE FILE RESPONSE
        // -------------------------------------------------

        if (
            Array.isArray(result.files) &&
            result.files.length > 0
        ) {

            fileList.innerHTML = "";


            result.files.forEach(
                fileResult => {

                    showConvertedFile(
                        fileResult
                    );

                }
            );


            return;

        }


        // -------------------------------------------------
        // SINGLE FILE RESPONSE
        // -------------------------------------------------

        showConvertedFile(
            result
        );

    }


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


        let extension =
            getExtension(
                backendFileName
            );


        if (!extension) {

            extension =
                "." +
                selectedOutputFormat;

        }


        const baseName =
            backendFileName.replace(
                /\.[^/.]+$/,
                ""
            );


        let fileName =
            baseName;


        // Avoid duplicate ZFileo_

        // Remove existing ZFileo_ prefixes

fileName = fileName.replace(
    /^(ZFileo_)+/i,
    ""
);

// Add exactly one ZFileo_ prefix

fileName = `ZFileo_${fileName}`;


        fileName += extension;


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


        fileList.appendChild(
            card
        );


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


        // =================================================
        // AUDIO PREVIEW
        // =================================================

        const audio =
            document.createElement("audio");


        audio.src =
            fullUrl;


        audio.controls =
            true;


        audio.preload =
            "metadata";


        audio.className =
            "audio-preview";


        audio.style.width =
            "100%";


        audio.style.maxWidth =
            "100%";


        audio.addEventListener(
            "error",
            function () {

                content.innerHTML = `

                    <div class="preview-unavailable">

                        <i class="fa-solid fa-triangle-exclamation"></i>

                        Unable to load audio preview.

                    </div>

                `;

            }
        );


        content.innerHTML = "";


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
            modal.querySelector(
                "#previewContent"
            );


        const audio =
            content?.querySelector(
                "audio"
            );


        if (audio) {

            audio.pause();


            audio.removeAttribute(
                "src"
            );


            audio.load();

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
                "Audio Download Error:",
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
        "ZFileo audioConverter.js loaded successfully!"
    );

});


// =====================================================
// SELECT FORMAT FROM URL
// =====================================================

document.addEventListener(
    "DOMContentLoaded",
    () => {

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

                            buttonFormat
                                .toLowerCase() ===
                            format.toLowerCase()
                        ) {

                            // Select format
                            button.click();

                        }

                    }
                );

            }


            // =================================================
            // REMOVE FORMAT FROM URL
            // =================================================

            window.history.replaceState(
                {},
                document.title,
                window.location.pathname
            );

        }

    }
);