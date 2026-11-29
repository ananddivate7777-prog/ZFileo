// =====================================================
// ZFileo - IMAGE RESIZER
// imageResizer.js
// =====================================================

document.addEventListener("DOMContentLoaded", () => {

    // =====================================================
    // ELEMENTS
    // =====================================================

    const resizeBtn =
        document.getElementById("resizeBtn");

    const imageFile =
    document.getElementById("fileInput") ||
    document.getElementById("imageFile");

    const chooseBtn =
        document.getElementById("chooseBtn");

    const uploadBox =
        document.getElementById("dropArea");

    const fileList =
        document.getElementById("fileList");

    const fileInfo =
        document.getElementById("fileInfo");

    const originalDimensions =
        document.getElementById("originalDimensions");

    const resizeWidth =
        document.getElementById("resizeWidth");

    const resizeHeight =
        document.getElementById("resizeHeight");

    const maintainAspect =
        document.getElementById("maintainAspect");

    const resizePercentage =
        document.getElementById("resizePercentage");

    const resizePreview =
        document.getElementById("resizePreview");

    const previewImage =
        document.getElementById("previewImage");

    const resultInfo =
        document.getElementById("resultInfo");


    // =====================================================
    // ELEMENT CHECK
    // =====================================================

    const missing = [];

    if (!resizeBtn) missing.push("resizeBtn");
    if (!imageFile) missing.push("imageFile");
    if (!chooseBtn) missing.push("chooseBtn");
    if (!uploadBox) missing.push("dropArea");
    if (!fileList) missing.push("fileList");
    if (!fileInfo) missing.push("fileInfo");
    if (!originalDimensions) missing.push("originalDimensions");
    if (!resizeWidth) missing.push("resizeWidth");
    if (!resizeHeight) missing.push("resizeHeight");
    if (!maintainAspect) missing.push("maintainAspect");
    if (!resizePercentage) missing.push("resizePercentage");

    if (missing.length > 0) {

        console.error(
            "Image Resizer missing elements:",
            missing
        );

        return;
    }


    // =====================================================
    // VARIABLES
    // =====================================================

    let selectedFile = null;

    let originalWidth = 0;
    let originalHeight = 0;

    let selectedMode = "pixels";

    let selectedPercentage = null;

    let selectedPreset = null;


    // =====================================================
    // SUPPORTED IMAGE FORMATS
    // =====================================================

    const supportedExtensions = [
        "jpg",
        "jpeg",
        "png",
        "webp",
        "gif",
        "tiff",
        "tif",
        "bmp",
        "avif",
        "heic",
        "heif",
        "ico",
        "jp2",
        "jxl"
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

        // Show complete resize interface again
        // when a new image is selected.
        showResizeControls();

        displaySelectedFile();

        updateFileInfo();

        loadImageDimensions(file);

        hideResult();

    }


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
                extension.replace(".", "")
            )

        );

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

            const files =
                Array.from(
                    e.dataTransfer.files || []
                );

            if (files.length === 0) {
                return;
            }

            // Image Resizer accepts ONE image
            handleImageFile(files[0]);

        }
    );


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
    // LOAD IMAGE DIMENSIONS
    // =====================================================

    function loadImageDimensions(file) {

        const objectUrl =
            URL.createObjectURL(file);


        const img =
            new Image();


        img.onload = function () {

            originalWidth =
                img.naturalWidth;

            originalHeight =
                img.naturalHeight;


            originalDimensions.innerHTML =
                `Original dimensions: <strong>${originalWidth} × ${originalHeight} px</strong>`;


            // Default pixel values
            resizeWidth.value =
                originalWidth;

            resizeHeight.value =
                originalHeight;


            // Reset selected percentage
            selectedPercentage =
                null;

            resizePercentage.value =
                "";


            // Reset preset
            selectedPreset =
                null;


            document
                .querySelectorAll(".preset-option")
                .forEach(button => {

                    button.classList.remove(
                        "active"
                    );

                });


            document
                .querySelectorAll(".percent-options button")
                .forEach(button => {

                    button.classList.remove(
                        "active"
                    );

                });


            URL.revokeObjectURL(
                objectUrl
            );

        };


        img.onerror = function () {

            URL.revokeObjectURL(
                objectUrl
            );

            alert(
                "Unable to read the image dimensions."
            );

        };


        img.src =
            objectUrl;

    }


    // =====================================================
    // REMOVE FILE
    // =====================================================

    function removeSelectedFile() {

        selectedFile = null;

        originalWidth = 0;

        originalHeight = 0;

        selectedPercentage = null;

        selectedPreset = null;

        fileList.innerHTML = "";

        imageFile.value = "";

        resizeWidth.value = "";

        resizeHeight.value = "";

        resizePercentage.value = "";

        originalDimensions.innerHTML =
            `Original dimensions: <strong>Not selected</strong>`;

        document
            .querySelectorAll(".preset-option")
            .forEach(button => {

                button.classList.remove(
                    "active"
                );

            });


        document
            .querySelectorAll(".percent-options button")
            .forEach(button => {

                button.classList.remove(
                    "active"
                );

            });


        updateFileInfo();

        hideResult();

        showResizeControls();

    }


    // =====================================================
    // RESIZE MODE BUTTONS
    // =====================================================

    const resizeModeButtons =
        document.querySelectorAll(
            ".resize-mode-btn"
        );


    resizeModeButtons.forEach(
        function (button) {

            button.addEventListener(
                "click",
                function (e) {

                    e.preventDefault();
                    e.stopPropagation();


                    const mode =
                        button.getAttribute(
                            "data-mode"
                        );


                    if (!mode) {
                        return;
                    }


                    selectedMode =
                        mode;


                    resizeModeButtons.forEach(
                        function (btn) {

                            btn.classList.remove(
                                "active"
                            );

                        }
                    );


                    button.classList.add(
                        "active"
                    );


                    showResizePanel(
                        mode
                    );

                }
            );

        }
    );


    // =====================================================
    // SHOW RESIZE PANEL
    // =====================================================

    function showResizePanel(mode) {

        const pixelsPanel =
            document.getElementById(
                "pixelsPanel"
            );

        const percentagePanel =
            document.getElementById(
                "percentagePanel"
            );

        const presetPanel =
            document.getElementById(
                "presetPanel"
            );


        if (pixelsPanel) {

            pixelsPanel.classList.remove(
                "active"
            );

        }


        if (percentagePanel) {

            percentagePanel.classList.remove(
                "active"
            );

        }


        if (presetPanel) {

            presetPanel.classList.remove(
                "active"
            );

        }


        if (mode === "pixels") {

            if (pixelsPanel) {

                pixelsPanel.classList.add(
                    "active"
                );

            }

        }


        if (mode === "percentage") {

            if (percentagePanel) {

                percentagePanel.classList.add(
                    "active"
                );

            }

        }


        if (mode === "preset") {

            if (presetPanel) {

                presetPanel.classList.add(
                    "active"
                );

            }

        }

    }


    // =====================================================
    // WIDTH INPUT
    // =====================================================

    resizeWidth.addEventListener(
        "input",
        function () {

            if (
                !maintainAspect.checked ||
                !originalWidth ||
                !originalHeight
            ) {

                return;

            }


            const width =
                parseInt(
                    this.value,
                    10
                );


            if (!width || width < 1) {
                return;
            }


            const height =
                Math.round(
                    width *
                    originalHeight /
                    originalWidth
                );


            resizeHeight.value =
                height;

        }
    );


    // =====================================================
    // HEIGHT INPUT
    // =====================================================

    resizeHeight.addEventListener(
        "input",
        function () {

            if (
                !maintainAspect.checked ||
                !originalWidth ||
                !originalHeight
            ) {

                return;

            }


            const height =
                parseInt(
                    this.value,
                    10
                );


            if (!height || height < 1) {
                return;
            }


            const width =
                Math.round(
                    height *
                    originalWidth /
                    originalHeight
                );


            resizeWidth.value =
                width;

        }
    );


    // =====================================================
    // PERCENTAGE BUTTONS
    // =====================================================

    const percentageButtons =
        document.querySelectorAll(
            ".percent-options button"
        );


    percentageButtons.forEach(
        function (button) {

            button.addEventListener(
                "click",
                function (e) {

                    e.preventDefault();
                    e.stopPropagation();


                    if (
                        !originalWidth ||
                        !originalHeight
                    ) {

                        alert(
                            "Please select an image first."
                        );

                        return;

                    }


                    const percent =
                        parseInt(
                            button.getAttribute(
                                "data-percent"
                            ),
                            10
                        );


                    if (
                        !percent ||
                        percent < 1
                    ) {

                        return;

                    }


                    selectedPercentage =
                        percent;


                    resizePercentage.value =
                        percent;


                    percentageButtons.forEach(
                        function (btn) {

                            btn.classList.remove(
                                "active"
                            );

                        }
                    );


                    button.classList.add(
                        "active"
                    );


                    console.log(
                        "Selected percentage:",
                        percent + "%"
                    );

                }
            );

        }
    );


    // =====================================================
    // PRESET BUTTONS
    // =====================================================

    const presetButtons =
        document.querySelectorAll(
            ".preset-option"
        );


    presetButtons.forEach(
        function (button) {

            button.addEventListener(
                "click",
                function (e) {

                    e.preventDefault();
                    e.stopPropagation();


                    const width =
                        parseInt(
                            button.getAttribute(
                                "data-width"
                            ),
                            10
                        );


                    const height =
                        parseInt(
                            button.getAttribute(
                                "data-height"
                            ),
                            10
                        );


                    if (
                        !width ||
                        !height
                    ) {

                        return;

                    }


                    selectedPreset = {

                        width: width,

                        height: height

                    };


                    presetButtons.forEach(
                        function (btn) {

                            btn.classList.remove(
                                "active"
                            );

                        }
                    );


                    button.classList.add(
                        "active"
                    );


                    console.log(
                        "Selected preset:",
                        width,
                        "x",
                        height
                    );

                }
            );

        }
    );


    // =====================================================
    // GET TARGET DIMENSIONS
    // =====================================================

    function getTargetDimensions() {

        if (
            !originalWidth ||
            !originalHeight
        ) {

            return null;

        }


        // ---------------------------------------------
        // PIXELS
        // ---------------------------------------------

        if (selectedMode === "pixels") {

            let width =
                parseInt(
                    resizeWidth.value,
                    10
                );

            let height =
                parseInt(
                    resizeHeight.value,
                    10
                );


            if (
                !width ||
                width < 1 ||
                !height ||
                height < 1
            ) {

                return null;

            }


            return {

                width: width,

                height: height

            };

        }


        // ---------------------------------------------
        // PERCENTAGE
        // ---------------------------------------------

        if (
            selectedMode ===
            "percentage"
        ) {

            if (
                !selectedPercentage
            ) {

                return null;

            }


            const width =
                Math.max(
                    1,
                    Math.round(
                        originalWidth *
                        selectedPercentage /
                        100
                    )
                );


            const height =
                Math.max(
                    1,
                    Math.round(
                        originalHeight *
                        selectedPercentage /
                        100
                    )
                );


            return {

                width: width,

                height: height

            };

        }


        // ---------------------------------------------
        // PRESET
        // ---------------------------------------------

        if (
            selectedMode ===
            "preset"
        ) {

            if (!selectedPreset) {

                return null;

            }


            let width =
                selectedPreset.width;

            let height =
                selectedPreset.height;


            // -----------------------------------------
            // MAINTAIN ASPECT RATIO
            // -----------------------------------------

            if (
                maintainAspect.checked
            ) {

                const originalRatio =
                    originalWidth /
                    originalHeight;


                const presetRatio =
                    width /
                    height;


                if (
                    Math.abs(
                        originalRatio -
                        presetRatio
                    ) > 0.001
                ) {

                    if (
                        originalRatio >
                        presetRatio
                    ) {

                        height =
                            Math.round(
                                width /
                                originalRatio
                            );

                    } else {

                        width =
                            Math.round(
                                height *
                                originalRatio
                            );

                    }

                }

            }


            return {

                width: width,

                height: height

            };

        }


        return null;

    }


    // =====================================================
    // RESIZE
    // =====================================================

    resizeBtn.addEventListener(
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
            // TARGET DIMENSIONS
            // ---------------------------------------------

            const dimensions =
                getTargetDimensions();


            if (!dimensions) {

                if (
                    selectedMode ===
                    "pixels"
                ) {

                    alert(
                        "Please enter valid width and height."
                    );

                }

                else if (
                    selectedMode ===
                    "percentage"
                ) {

                    alert(
                        "Please select a percentage."
                    );

                }

                else if (
                    selectedMode ===
                    "preset"
                ) {

                    alert(
                        "Please select a preset size."
                    );

                }

                return;

            }


            // ---------------------------------------------
            // FORM DATA
            // ---------------------------------------------

            const formData =
                new FormData();


            formData.append(
                "file",
                selectedFile
            );


            formData.append(
                "mode",
                selectedMode
            );


            formData.append(
                "width",
                dimensions.width
            );


            formData.append(
                "height",
                dimensions.height
            );


            formData.append(
                "maintainAspect",
                maintainAspect.checked
                    ? "true"
                    : "false"
            );


            // ---------------------------------------------
            // SEND ONLY CURRENT MODE DATA
            // ---------------------------------------------

            if (
                selectedMode ===
                "percentage" &&
                selectedPercentage
            ) {

                formData.append(
                    "percentage",
                    selectedPercentage
                );

            }


            if (
                selectedMode ===
                "preset" &&
                selectedPreset
            ) {

                formData.append(
                    "presetWidth",
                    selectedPreset.width
                );

                formData.append(
                    "presetHeight",
                    selectedPreset.height
                );

            }


            // ---------------------------------------------
            // DEBUG
            // ---------------------------------------------

            console.log(
                "Sending image resize request:"
            );

            console.log(
                "File:",
                selectedFile.name
            );

            console.log(
                "Mode:",
                selectedMode
            );

            console.log(
                "Width:",
                dimensions.width
            );

            console.log(
                "Height:",
                dimensions.height
            );

            console.log(
                "Maintain Aspect:",
                maintainAspect.checked
            );


            // ---------------------------------------------
            // BUTTON
            // ---------------------------------------------

            const originalButtonHTML =
                resizeBtn.innerHTML;


            resizeBtn.disabled =
                true;


            resizeBtn.innerHTML = `
                <i class="fa-solid fa-spinner fa-spin"></i>
                Resizing...
            `;

            // START PROGRESS BAR
            ZFileoProgress.start();

            try {

                // -----------------------------------------
                // RESIZE REQUEST
                // -----------------------------------------

                const response =
                    await fetch(
                        "/api/image-resize",
                        {
                            method: "POST",
                            body: formData
                        }
                    );


                // -----------------------------------------
                // RESPONSE TEXT FIRST
                // -----------------------------------------

                const responseText =
                    await response.text();


                console.log(
                    "Image Resize Raw Response:",
                    responseText
                );


                // -----------------------------------------
                // CHECK HTML RESPONSE
                // -----------------------------------------

                if (
                    responseText
                        .trim()
                        .startsWith("<")
                ) {

                    throw new Error(
                        "Backend returned HTML instead of JSON. Check the image-resize route/controller."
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
                    "Image Resize Response:",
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
                        "Image resizing failed."
                    );

                }

                // CONVERSION ACTUALLY COMPLETED
                ZFileoProgress.complete();

                // -----------------------------------------
                // SHOW RESULT
                // -----------------------------------------

                showResizedFile(
                    result,
                    dimensions
                );

            }

            catch (error) {

                console.error(
                    "Image Resize Error:",
                    error
                );

                // STOP / HIDE PROGRESS BAR ON ERROR
                ZFileoProgress.hide();

                alert(
                    error.message ||
                    "Image resizing failed."
                );

            }

            finally {

                resizeBtn.disabled =
                    false;

                resizeBtn.innerHTML =
                    originalButtonHTML;

            }

        }
    );


    // =====================================================
    // HIDE RESIZE CONTROLS
    // =====================================================

    function hideResizeControls() {

        // Mode buttons
        resizeModeButtons.forEach(
            function (button) {

                button.style.display =
                    "none";

            }
        );


        // Pixel panel
        const pixelsPanel =
            document.getElementById(
                "pixelsPanel"
            );

        if (pixelsPanel) {

            pixelsPanel.style.display =
                "none";

        }


        // Percentage panel
        const percentagePanel =
            document.getElementById(
                "percentagePanel"
            );

        if (percentagePanel) {

            percentagePanel.style.display =
                "none";

        }


        // Preset panel
        const presetPanel =
            document.getElementById(
                "presetPanel"
            );

        if (presetPanel) {

            presetPanel.style.display =
                "none";

        }


        // Resize button
        if (resizeBtn) {

            resizeBtn.style.display =
                "none";

        }


        // Original dimensions
        if (originalDimensions) {

            originalDimensions.style.display =
                "none";

        }

    }


    // =====================================================
    // SHOW RESIZE CONTROLS
    // =====================================================

    function showResizeControls() {

        // Mode buttons
        resizeModeButtons.forEach(
            function (button) {

                button.style.display =
                    "";

            }
        );


        // Pixel panel
        const pixelsPanel =
            document.getElementById(
                "pixelsPanel"
            );

        if (pixelsPanel) {

            pixelsPanel.style.display =
                "";

        }


        // Percentage panel
        const percentagePanel =
            document.getElementById(
                "percentagePanel"
            );

        if (percentagePanel) {

            percentagePanel.style.display =
                "";

        }


        // Preset panel
        const presetPanel =
            document.getElementById(
                "presetPanel"
            );

        if (presetPanel) {

            presetPanel.style.display =
                "";

        }


        // Resize button
        if (resizeBtn) {

            resizeBtn.style.display =
                "";

        }


        // Original dimensions
        if (originalDimensions) {

            originalDimensions.style.display =
                "";

        }


        // Restore currently selected panel
        showResizePanel(
            selectedMode
        );

    }


    // =====================================================
    // SHOW RESIZED FILE
    // =====================================================

    function showResizedFile(
        result,
        dimensions
    ) {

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
                "Resized file information was not received."
            );

        }


        const backendFileName =
            result.fileName ||
            `resized.${getExtension(selectedFile.name).replace(".", "") || "jpg"}`;


        let extension =
            getExtension(
                backendFileName
            );


        if (!extension) {

            extension =
                getExtension(
                    selectedFile.name
                ) || ".jpg";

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


        // =================================================
        // HIDE EXTRA PREVIEW
        // =================================================

        hideResult();


        // =================================================
        // HIDE ALL SETTINGS / CONTROLS
        // =================================================

        hideResizeControls();


        // =================================================
        // RESULT CARD ONLY
        // =================================================

        fileList.innerHTML = "";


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

                Resized Successfully!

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


            <button
                type="button"
                class="back-resize-btn"
                style="
                    width:100%;
                    margin-top:12px;
                    padding:10px 14px;
                    border:1px solid #d1d5db;
                    border-radius:8px;
                    background:#fff;
                    color:#374151;
                    cursor:pointer;
                    font-weight:600;
                "
            >

                <i class="fa-solid fa-arrow-left"></i>

                Back

            </button>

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


        // =================================================
        // DOWNLOAD BUTTON
        // =================================================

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


        // =================================================
        // BACK BUTTON
        // =================================================

        const backButton =
            card.querySelector(
                ".back-resize-btn"
            );


        backButton.addEventListener(
            "click",
            function (e) {

                e.preventDefault();
                e.stopPropagation();


                // Remove result card
                fileList.innerHTML = "";


                // Hide old result preview
                hideResult();
                                // Show complete resize interface
                showResizeControls();


                // Show selected file again
                if (selectedFile) {

                    displaySelectedFile();

                    updateFileInfo();

                }


                // Restore original dimensions
                if (
                    originalDimensions &&
                    originalWidth &&
                    originalHeight
                ) {

                    originalDimensions.innerHTML =
                        `Original dimensions: <strong>${originalWidth} × ${originalHeight} px</strong>`;

                }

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
    // HIDE RESULT
    // =====================================================

    function hideResult() {

        if (resizePreview) {

            resizePreview.classList.remove(
                "active"
            );

            resizePreview.style.display =
                "none";

        }


        if (previewImage) {

            previewImage.removeAttribute(
                "src"
            );

        }


        if (resultInfo) {

            resultInfo.textContent =
                "";

        }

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
    // INITIAL STATE
    // =====================================================

    updateFileInfo();


    showResizePanel(
        "pixels"
    );


    // Make sure separate preview area stays hidden
    hideResult();


    // Make sure controls are visible initially
    showResizeControls();


    console.log(
        "ZFileo imageResizer.js loaded successfully!"
    );

});