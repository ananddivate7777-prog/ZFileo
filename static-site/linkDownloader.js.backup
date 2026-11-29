// =====================================================
// ZFileo - LINK DOWNLOADER
// linkDownloader.js
// =====================================================

document.addEventListener("DOMContentLoaded", () => {

    // =====================================================
    // ELEMENTS
    // =====================================================

    const videoModeBtn =
        document.getElementById("videoModeBtn");

    const audioModeBtn =
        document.getElementById("audioModeBtn");

    const downloadUrlInput =
        document.getElementById("downloadUrl");

    const linkInfo =
        document.getElementById("linkInfo");

    const convertLinkBtn =
        document.getElementById("convertLinkBtn");

    const downloadResult =
        document.getElementById("downloadResult");


    // =====================================================
    // ELEMENT CHECK
    // =====================================================

    const missing = [];

    if (!videoModeBtn) missing.push("videoModeBtn");
    if (!audioModeBtn) missing.push("audioModeBtn");
    if (!downloadUrlInput) missing.push("downloadUrl");
    if (!linkInfo) missing.push("linkInfo");
    if (!convertLinkBtn) missing.push("convertLinkBtn");
    if (!downloadResult) missing.push("downloadResult");


    if (missing.length > 0) {

        console.error(
            "Link Downloader missing elements:",
            missing
        );

        return;
    }


    // =====================================================
    // VARIABLES
    // =====================================================

    let selectedMode = "video";


    // =====================================================
    // VIDEO MODE
    // =====================================================

    videoModeBtn.addEventListener(
        "click",
        function (e) {

            e.preventDefault();
            e.stopPropagation();

            selectedMode = "video";

            videoModeBtn.classList.add("active");
            audioModeBtn.classList.remove("active");

            downloadUrlInput.placeholder =
                "Paste video URL here...";

            updateLinkInfo();

            console.log(
                "Link Downloader Mode: VIDEO"
            );

        }
    );


    // =====================================================
    // AUDIO MODE
    // =====================================================

    audioModeBtn.addEventListener(
        "click",
        function (e) {

            e.preventDefault();
            e.stopPropagation();

            selectedMode = "audio";

            audioModeBtn.classList.add("active");
            videoModeBtn.classList.remove("active");

            downloadUrlInput.placeholder =
                "Paste video URL here...";

            updateLinkInfo();

            console.log(
                "Link Downloader Mode: AUDIO"
            );

        }
    );


    // =====================================================
    // URL INPUT
    // =====================================================

    downloadUrlInput.addEventListener(
        "input",
        function () {

            updateLinkInfo();

        }
    );


    // =====================================================
    // UPDATE LINK INFO
    // =====================================================

    function updateLinkInfo() {

        const url =
            downloadUrlInput.value.trim();


        if (!url) {

            linkInfo.textContent =
                "No link entered";

            return;

        }


        linkInfo.textContent =
            selectedMode === "video"
                ? "Video link ready"
                : "Audio link ready";

    }


    // =====================================================
    // CONVERT / DOWNLOAD
    // =====================================================

    convertLinkBtn.addEventListener(
    "click",
    async function (e) {

        e.preventDefault();
        e.stopPropagation();

        const url =
            document
                .getElementById("downloadUrl")
                .value
                .trim();

        const type =
            videoModeBtn.classList.contains("active")
                ? "video"
                : "audio";


        if (!url) {

            alert("Please enter a video or audio URL.");

            return;
        }


        const originalHTML =
            convertLinkBtn.innerHTML;


        convertLinkBtn.disabled = true;

        convertLinkBtn.innerHTML = `
            <i class="fa-solid fa-spinner fa-spin"></i>
            Converting...
        `;

        // START PROGRESS BAR
        ZFileoProgress.start();

        try {

            const response =
                await fetch(
                    "/api/link-downloader",
                    {
                        method: "POST",

                        headers: {
                            "Content-Type": "application/json"
                        },

                        body: JSON.stringify({

                            videoUrl: url,

                            type: type

                        })
                    }
                );


            const text =
                await response.text();


            let result;

            try {

                result =
                    JSON.parse(text);

            } catch {

                throw new Error(
                    "Server returned non-JSON response: " +
                    text.substring(0, 200)
                );

            }


            if (
                !response.ok ||
                !result.success
            ) {

                throw new Error(
                    result.message ||
                    "Download failed."
                );

            }


            console.log(
                "Link Downloader Response:",
                result
            );

            
            // CONVERSION ACTUALLY COMPLETED
            ZFileoProgress.complete();



            // Yaha tumhara existing result-card function call karo
            showDownloadedFile(result);

        }

        catch (error) {

            console.error(
                "Link Downloader Error:",
                error
            );

            // STOP / HIDE PROGRESS BAR ON ERROR
            ZFileoProgress.hide();

            alert(
                error.message ||
                "Unable to download file."
            );

        }

        finally {

            convertLinkBtn.disabled = false;

            convertLinkBtn.innerHTML =
                originalHTML;

        }

    }
);

    // =====================================================
    // SHOW RESULT FILE
    // =====================================================

    function showDownloadedFile(result) {

        if (!result.downloadUrl) {

            throw new Error(
                "Download information was not received."
            );

        }


        // =================================================
        // BACKEND FILE NAME
        // =================================================

        const backendFileName =
            result.fileName ||
            (
                selectedMode === "video"
                    ? "video.mp4"
                    : "audio.mp3"
            );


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

        let baseName =
            backendFileName.replace(
                /\.[^/.]+$/,
                ""
            );


        // =================================================
        // ZFileo FILE NAME
        // =================================================

        let fileName =
            baseName;


        if (
            !fileName
                .toLowerCase()
                .startsWith(
                    "ZFileo_"
                )
        ) {

            fileName =
                `ZFileo_${fileName}`;

        }


        fileName +=
            extension ||
            (
                selectedMode === "video"
                    ? ".mp4"
                    : ".mp3"
            );


        // =================================================
        // CLEAR OLD RESULT
        // =================================================

        downloadResult.innerHTML =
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

            <!-- ================= FILE NAME ================= -->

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
                        cursor:default;
                    "
                >

                    ${escapeHTML(fileName)}

                </span>

            </div>


            <!-- ================= SUCCESS ================= -->

            <div
                class="converted-status"
                style="
                    color:#16a34a;
                    font-weight:600;
                    text-align:left;
                "
            >

                <i class="fa-solid fa-circle-check"></i>

                Download Ready

            </div>


            <!-- ================= BUTTONS ================= -->

            <div
                class="converted-actions"
                style="
                    display:flex;
                    align-items:center;
                    width:100%;
                    gap:10px;
                "
            >

                <!-- PREVIEW -->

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


                <!-- DOWNLOAD -->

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


        downloadResult.appendChild(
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
        // SCROLL TO RESULT
        // =================================================

        setTimeout(
            () => {

                card.scrollIntoView({
                    behavior: "smooth",
                    block: "center"
                });

            },
            100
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
    // ESCAPE HTML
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

        const closeButton =
            modal.querySelector(
                "#closePreview"
            );


        closeButton.addEventListener(
            "click",
            closePreview
        );


        // =================================================
        // OUTSIDE CLICK
        // =================================================

        modal.addEventListener(
            "click",
            function (e) {

                if (
                    e.target === modal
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


        // =================================================
        // FULL URL
        // =================================================

        let fullUrl =
            previewUrl;


        if (
            !fullUrl.startsWith(
                "http"
            )
        ) {

            fullUrl =
                window.location.origin +
                fullUrl;

        }


        console.log(
            "Preview URL:",
            fullUrl
        );


        // =================================================
        // VIDEO PREVIEW
        // =================================================

        if (
            fileName
                .toLowerCase()
                .match(
                    /\.(mp4|webm|mkv|mov|avi|flv|m4v)$/
                )
        ) {

            const video =
                document.createElement(
                    "video"
                );


            video.src =
                fullUrl;


            video.controls =
                true;


            video.preload =
                "metadata";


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


            content.innerHTML =
                "";


            content.appendChild(
                video
            );


            return;

        }


        // =================================================
        // AUDIO PREVIEW
        // =================================================

        if (
            fileName
                .toLowerCase()
                .match(
                    /\.(mp3|wav|aac|flac|ogg|oga|m4a|wma|opus|aiff|aif|mpeg|mpg|amr|ac3|mka|au)$/
                )
        ) {

            const audio =
                document.createElement(
                    "audio"
                );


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


            content.innerHTML =
                "";


            content.appendChild(
                audio
            );


            return;

        }


        // =================================================
        // UNKNOWN FILE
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


        const content =
            modal.querySelector(
                "#previewContent"
            );


        // =================================================
        // STOP VIDEO
        // =================================================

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


        // =================================================
        // STOP AUDIO
        // =================================================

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

            if (
                e.key === "Escape"
            ) {

                closePreview();

            }

        }
    );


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
        // ORIGINAL BUTTON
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
                "Downloading:",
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
            // BLOB
            // =================================================

            const blob =
                await response.blob();


            // =================================================
            // CREATE DOWNLOAD URL
            // =================================================

            const blobUrl =
                window.URL.createObjectURL(
                    blob
                );


            // =================================================
            // CREATE LINK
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
            // CLEANUP
            // =================================================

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


            // =================================================
            // FAILED
            // =================================================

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


    // =====================================================
    // INITIAL STATE
    // =====================================================

    selectedMode =
        "video";


    videoModeBtn.classList.add(
        "active"
    );


    audioModeBtn.classList.remove(
        "active"
    );


    updateLinkInfo();


    console.log(
        "ZFileo linkDownloader.js loaded successfully!"
    );

});