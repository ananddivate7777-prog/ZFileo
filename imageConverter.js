// =====================================================
// ZFileo - IMAGE CONVERTER
// imageConverter.js
// =====================================================

document.addEventListener("DOMContentLoaded", () => {

    // =====================================================
    // ELEMENTS
    // =====================================================

    const convertBtn = document.getElementById("convertBtn");
    const chooseBtn = document.getElementById("chooseBtn");
    const imageFile =
    document.getElementById("fileInput") ||
    document.getElementById("imageFile");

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
    if (!imageFile) missing.push("imageFile");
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
            "Image Converter missing elements:",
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
    // SUPPORTED INPUT IMAGE FORMATS
    // =====================================================

    const supportedExtensions = [
        "jpg",
        "jpeg",
        "png",
        "webp",
        "gif",
        "tiff",
        "bmp",
        "avif",
        "heic",
        "heif",
        "jp2",
        "jxl",
    ];


    // =====================================================
    // CHOOSE FILE
    // =====================================================

    chooseBtn.addEventListener("click", (e) => {

        e.preventDefault();
        e.stopPropagation();

        imageFile.click();

    });


    // =====================================================
    // FILE SELECT
    // =====================================================

    imageFile.addEventListener("change", (e) => {

        const file =
            e.target.files &&
            e.target.files[0];

        if (!file) {
            return;
        }

        handleImageFile(file);

        // Same file can be selected again
        imageFile.value = "";

    });


    // =====================================================
    // HANDLE IMAGE FILE
    // =====================================================

    function handleImageFile(file) {

        if (!isSupportedImage(file)) {

            alert(
                "Please select a supported image file."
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

            // Image converter accepts ONE image
            handleImageFile(files[0]);

        }
    );


    // =====================================================
    // CHECK IMAGE
    // =====================================================

    function isSupportedImage(file) {

        if (!file) {
            return false;
        }

        const extension =
            getExtension(file.name).toLowerCase();

        return (

            (
                file.type &&
                file.type.startsWith("image/")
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
                Choose Image
            `;

            fileInfo.textContent =
                "No image selected";

            return;
        }


        chooseBtn.innerHTML = `
            <i class="fa-solid fa-image"></i>
            Image Selected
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

        imageFile.value = "";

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
        "Image format buttons found:",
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
                    "Please select an image file first."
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


            // Backend:
            // upload.single("file")

            formData.append(
                "file",
                selectedFile
            );


            // Backend:
            // req.body.outputFormat

            formData.append(
                "outputFormat",
                selectedOutputFormat
            );


            // ---------------------------------------------
            // DEBUG
            // ---------------------------------------------

            console.log(
                "Sending image:"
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
                // ACTUAL IMAGE CONVERSION REQUEST
                // -----------------------------------------
                // IMPORTANT:
                // Do NOT use /api/image-convert-test here.
                // Actual controller route is /api/image-convert.

                const response =
                    await fetch(
                        "/api/image-convert",
                        {
                            method: "POST",
                            body: formData
                        }
                    );


                // -----------------------------------------
                // RESPONSE TEXT FIRST
                // -----------------------------------------
                // This prevents:
                // Unexpected token '<'
                // when backend accidentally returns HTML.

                const responseText =
                    await response.text();


                console.log(
                    "Image Convert Raw Response:",
                    responseText
                );


                // -----------------------------------------
                // CHECK HTML RESPONSE
                // -----------------------------------------

                if (
                    responseText.trim().startsWith("<")
                ) {

                    throw new Error(
                        "Backend returned HTML instead of JSON. Check the image-convert route/controller."
                    );

                }


                // -----------------------------------------
                // PARSE JSON
                // -----------------------------------------

                let result;

                try {

                    result =
                        JSON.parse(
                            responseText
                        );

                }

                catch (jsonError) {

                    console.error(
                        "JSON Parse Error:",
                        jsonError
                    );

                    throw new Error(
                        "Backend returned an invalid JSON response."
                    );

                }


                console.log(
                    "Image Convert Response:",
                    result
                );


                // -----------------------------------------
                // RESPONSE CHECK
                // -----------------------------------------

                if (
                    !response.ok ||
                    !result.success
                ) {

                    throw new Error(
                        result.message ||
                        "Image conversion failed."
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
                    "Image Conversion Error:",
                    error
                );

                 // STOP / HIDE PROGRESS BAR ON ERROR
                ZFileoProgress.hide();

                alert(
                    error.message ||
                    "Image conversion failed."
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

        if (!result) {

            throw new Error(
                "No response received from server."
            );

        }


        if (!result.downloadUrl) {

            console.error(
                "Missing downloadUrl. Backend response:",
                result
            );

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


          // Avoid duplicate ZFileo_ prefix
          if (!/^zfileo_/i.test(fileName)) {
          fileName = `ZFileo_${fileName}`;
}


        fileName += extension;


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
                        Image Preview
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


        const image =
            document.createElement("img");


        image.src =
            fullUrl;

        image.alt =
            fileName;

        image.loading =
            "eager";

        image.className =
            "image-preview";


        image.style.width =
            "auto";

        image.style.maxWidth =
            "100%";

        image.style.maxHeight =
            "70vh";

        image.style.objectFit =
            "contain";


        image.addEventListener(
            "load",
            function () {

                content.innerHTML = "";

                content.appendChild(
                    image
                );

            }
        );


        image.addEventListener(
            "error",
            function () {

                content.innerHTML = `

                    <div class="preview-unavailable">

                        <i class="fa-solid fa-triangle-exclamation"></i>

                        Unable to load image preview.

                    </div>

                `;

            }
        );


        content.innerHTML = "";

        content.appendChild(
            image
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


        const image =
            content?.querySelector(
                "img"
            );


        if (image) {

            image.removeAttribute(
                "src"
            );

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
        "ZFileo imageConverter.js loaded successfully!"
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

        const formatButtons =
            document.querySelectorAll(
                ".format-menu button"
            );


        if (formatButtons.length) {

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
        // URL SE FORMAT REMOVE KAR DO
        // =================================================

        window.history.replaceState(
            {},
            document.title,
            window.location.pathname
        );

    }

});