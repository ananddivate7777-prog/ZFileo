/* =====================================================
   ZFileo SEARCH
===================================================== */

document.addEventListener("DOMContentLoaded", function () {

    const searchBtn =
        document.getElementById("searchBtn");

    const searchOverlay =
        document.getElementById("searchOverlay");

    const searchInput =
        document.getElementById("searchInput");

    const searchClose =
        document.getElementById("searchClose");

    const searchResults =
        document.getElementById("searchResults");

    const searchNoResults =
        document.getElementById("searchNoResults");


    // -------------------------------------------------
    // CHECK ELEMENTS
    // -------------------------------------------------

    if (
        !searchBtn ||
        !searchOverlay ||
        !searchInput ||
        !searchClose ||
        !searchResults ||
        !searchNoResults
    ) {
        console.error("ZFileo Search: Required elements not found.");
        return;
    }


    // =================================================
    // TOOLS DATABASE
    // =================================================

    const tools = [

        // ---------------------------------------------
        // PDF TOOLS
        // ---------------------------------------------

        {
            name: "Merge PDF",
            description: "Combine multiple PDF files into one document.",
            icon: "fa-layer-group",
            url: "/merge-pdf",
            keywords: [
                "merge",
                "pdf",
                "combine",
                "join"
            ]
        },

        {
            name: "Compress PDF",
            description: "Reduce PDF file size while keeping good quality.",
            icon: "fa-file-zipper",
            url: "/compress-files",
            keywords: [
                "compress",
                "compression",
                "pdf",
                "reduce",
                "size"
            ]
        },

        {
            name: "Split PDF",
            description: "Convert PDF pages into high-quality images.",
            icon: "fa-file-image",
            url: "/split-pdf",
            keywords: [
                "pdf",
                "image",
                "images",
                "jpg",
                "png",
                "convert"
            ]
        },

        {
            name: "PDF to PPT",
            description: "Convert PDF files into PowerPoint presentations.",
            icon: "fa-file-powerpoint",
            url: "/pdf-to-ppt",
            keywords: [
                "pdf",
                "ppt",
                "powerpoint",
                "presentation",
                "convert"
            ]
        },

        {
            name: "PPT to PDF",
            description: "Convert PowerPoint presentations into PDF files.",
            icon: "fa-file-pdf",
            url: "/pptx-to-pdf",
            keywords: [
                "ppt",
                "pptx",
                "powerpoint",
                "pdf",
                "convert"
            ]
        },

        {
            name: "Split PDF",
            description: "Split PDF files into separate pages or documents.",
            icon: "fa-scissors",
            url: "/split-pdf",
            keywords: [
                "split",
                "pdf",
                "pages",
                "separate"
            ]
        },


        // ---------------------------------------------
        // IMAGE TOOLS
        // ---------------------------------------------

        {
            name: "Image to PDF",
            description: "Convert JPG and PNG images into PDF files.",
            icon: "fa-file-pdf",
            url: "/image-to-pdf",
            keywords: [
                "image",
                "jpg",
                "jpeg",
                "png",
                "pdf",
                "convert"
            ]
        },

        {
            name: "Image Compressor",
            description: "Reduce image file size quickly and easily.",
            icon: "fa-file-zipper",
            url: "/compress-files",
            keywords: [
                "image",
                "compress",
                "compression",
                "jpg",
                "jpeg",
                "png",
                "size"
            ]
        },

        {
            name: "Image Resizer",
            description: "Resize your images quickly and easily.",
            icon: "fa-expand",
            url: "/image-resizer",
            keywords: [
                "image",
                "resize",
                "resizer",
                "size",
                "jpg",
                "png"
            ]
        },

        {
            name: "Image Converter",
            description: "Convert images to different formats.",
            icon: "fa-file-image",
            url: "/image-converter",
            keywords: [
                "image",
                "converter",
                "convert",
                "jpg",
                "jpeg",
                "png",
                "webp",
                "gif",
                "tiff",
                "avif"
            ]
        },

        {
            name: "JPG Converter",
            description: "Convert images to JPG format.",
            icon: "fa-file-image",
            url: "/image-converter?format=jpg",
            keywords: [
                "jpg",
                "jpeg",
                "image",
                "converter",
                "convert"
            ]
        },

        {
            name: "JPEG Converter",
            description: "Convert images to JPEG format.",
            icon: "fa-file-image",
            url: "/image-converter?format=jpeg",
            keywords: [
                "jpeg",
                "jpg",
                "image",
                "converter",
                "convert"
            ]
        },

        {
            name: "PNG Converter",
            description: "Convert images to PNG format.",
            icon: "fa-file-image",
            url: "/image-converter?format=png",
            keywords: [
                "png",
                "image",
                "converter",
                "convert"
            ]
        },

        {
            name: "WebP Converter",
            description: "Convert images to WebP format.",
            icon: "fa-file-image",
            url: "/image-converter?format=webp",
            keywords: [
                "webp",
                "image",
                "converter",
                "convert"
            ]
        },

        {
            name: "GIF Converter",
            description: "Convert images to GIF format.",
            icon: "fa-file-image",
            url: "/image-converter?format=gif",
            keywords: [
                "gif",
                "image",
                "converter",
                "convert"
            ]
        },

        {
            name: "TIFF Converter",
            description: "Convert images to TIFF format.",
            icon: "fa-file-image",
            url: "/image-converter?format=tiff",
            keywords: [
                "tiff",
                "image",
                "converter",
                "convert"
            ]
        },

        {
            name: "AVIF Converter",
            description: "Convert images to AVIF format.",
            icon: "fa-file-image",
            url: "/image-converter?format=avif",
            keywords: [
                "avif",
                "image",
                "converter",
                "convert"
            ]
        },


        // ---------------------------------------------
        // VIDEO TOOLS
        // ---------------------------------------------

        {
            name: "Video Converter",
            description: "Convert videos to different formats.",
            icon: "fa-video",
            url: "/video-converter",
            keywords: [
                "video",
                "converter",
                "convert",
                "movie"
            ]
        },

        {
            name: "Video to Audio",
            description: "Extract audio from video files.",
            icon: "fa-music",
            url: "/video-to-audio",
            keywords: [
                "video",
                "audio",
                "mp3",
                "extract",
                "convert"
            ]
        },

        {
            name: "MP4 Converter",
            description: "Convert videos to MP4 format.",
            icon: "fa-video",
            url: "/video-converter?format=mp4",
            keywords: [
                "mp4",
                "video",
                "converter",
                "convert"
            ]
        },

        {
            name: "MKV Converter",
            description: "Convert videos to MKV format.",
            icon: "fa-video",
            url: "/video-converter?format=mkv",
            keywords: [
                "mkv",
                "video",
                "converter",
                "convert"
            ]
        },

        {
            name: "WebM Converter",
            description: "Convert videos to WebM format.",
            icon: "fa-video",
            url: "/video-converter?format=webm",
            keywords: [
                "webm",
                "video",
                "converter",
                "convert"
            ]
        },

        {
            name: "AVI Converter",
            description: "Convert videos to AVI format.",
            icon: "fa-video",
            url: "/video-converter?format=avi",
            keywords: [
                "avi",
                "video",
                "converter",
                "convert"
            ]
        },

        {
            name: "MOV Converter",
            description: "Convert videos to MOV format.",
            icon: "fa-video",
            url: "/video-converter?format=mov",
            keywords: [
                "mov",
                "video",
                "converter",
                "convert"
            ]
        },

        {
            name: "WMV Converter",
            description: "Convert videos to WMV format.",
            icon: "fa-video",
            url: "/video-converter?format=wmv",
            keywords: [
                "wmv",
                "video",
                "converter",
                "convert"
            ]
        },

        {
            name: "FLV Converter",
            description: "Convert videos to FLV format.",
            icon: "fa-video",
            url: "/video-converter?format=flv",
            keywords: [
                "flv",
                "video",
                "converter",
                "convert"
            ]
        },

        {
            name: "MPEG Converter",
            description: "Convert videos to MPEG format.",
            icon: "fa-video",
            url: "/video-converter?format=mpeg",
            keywords: [
                "mpeg",
                "video",
                "converter",
                "convert"
            ]
        },

        {
            name: "MPG Converter",
            description: "Convert videos to MPG format.",
            icon: "fa-video",
            url: "/video-converter?format=mpg",
            keywords: [
                "mpg",
                "mpeg",
                "video",
                "converter",
                "convert"
            ]
        },

        {
            name: "M4V Converter",
            description: "Convert videos to M4V format.",
            icon: "fa-video",
            url: "/video-converter?format=m4v",
            keywords: [
                "m4v",
                "video",
                "converter",
                "convert"
            ]
        },

        {
            name: "3GP Converter",
            description: "Convert videos to 3GP format.",
            icon: "fa-video",
            url: "/video-converter?format=3gp",
            keywords: [
                "3gp",
                "video",
                "converter",
                "convert"
            ]
        },

        {
            name: "3G2 Converter",
            description: "Convert videos to 3G2 format.",
            icon: "fa-video",
            url: "/video-converter?format=3g2",
            keywords: [
                "3g2",
                "video",
                "converter",
                "convert"
            ]
        },

        {
            name: "TS Converter",
            description: "Convert videos to TS format.",
            icon: "fa-video",
            url: "/video-converter?format=ts",
            keywords: [
                "ts",
                "video",
                "converter",
                "convert"
            ]
        },

        {
            name: "M2TS Converter",
            description: "Convert videos to M2TS format.",
            icon: "fa-video",
            url: "/video-converter?format=m2ts",
            keywords: [
                "m2ts",
                "video",
                "converter",
                "convert"
            ]
        },

        {
            name: "MTS Converter",
            description: "Convert videos to MTS format.",
            icon: "fa-video",
            url: "/video-converter?format=mts",
            keywords: [
                "mts",
                "video",
                "converter",
                "convert"
            ]
        },

        {
            name: "VOB Converter",
            description: "Convert videos to VOB format.",
            icon: "fa-video",
            url: "/video-converter?format=vob",
            keywords: [
                "vob",
                "video",
                "converter",
                "convert"
            ]
        },

        {
            name: "OGV Converter",
            description: "Convert videos to OGV format.",
            icon: "fa-video",
            url: "/video-converter?format=ogv",
            keywords: [
                "ogv",
                "video",
                "converter",
                "convert"
            ]
        },

        {
            name: "F4V Converter",
            description: "Convert videos to F4V format.",
            icon: "fa-video",
            url: "/video-converter?format=f4v",
            keywords: [
                "f4v",
                "video",
                "converter",
                "convert"
            ]
        },

        {
            name: "ASF Converter",
            description: "Convert videos to ASF format.",
            icon: "fa-video",
            url: "/video-converter?format=asf",
            keywords: [
                "asf",
                "video",
                "converter",
                "convert"
            ]
        },

        {
            name: "M2V Converter",
            description: "Convert videos to M2V format.",
            icon: "fa-video",
            url: "/video-converter?format=m2v",
            keywords: [
                "m2v",
                "video",
                "converter",
                "convert"
            ]
        },

        {
            name: "OGM Converter",
            description: "Convert videos to OGM format.",
            icon: "fa-video",
            url: "/video-converter?format=ogm",
            keywords: [
                "ogm",
                "video",
                "converter",
                "convert"
            ]
        },

        {
            name: "IVF Converter",
            description: "Convert videos to IVF format.",
            icon: "fa-video",
            url: "/video-converter?format=ivf",
            keywords: [
                "ivf",
                "video",
                "converter",
                "convert"
            ]
        },

        {
            name: "Y4M Converter",
            description: "Convert videos to Y4M format.",
            icon: "fa-video",
            url: "/video-converter?format=y4m",
            keywords: [
                "y4m",
                "video",
                "converter",
                "convert"
            ]
        },

        {
            name: "NUT Converter",
            description: "Convert videos to NUT format.",
            icon: "fa-video",
            url: "/video-converter?format=nut",
            keywords: [
                "nut",
                "video",
                "converter",
                "convert"
            ]
        },


        // ---------------------------------------------
        // AUDIO TOOLS
        // ---------------------------------------------

        {
            name: "Audio Converter",
            description: "Convert audio files to different formats.",
            icon: "fa-microphone",
            url: "/audio-converter",
            keywords: [
                "audio",
                "converter",
                "convert",
                "sound",
                "music"
            ]
        },

        {
            name: "MP3 Converter",
            description: "Convert audio files to MP3 format.",
            icon: "fa-music",
            url: "/audio-converter?format=mp3",
            keywords: [
                "mp3",
                "audio",
                "music",
                "converter",
                "convert"
            ]
        },

        {
            name: "WAV Converter",
            description: "Convert audio files to WAV format.",
            icon: "fa-music",
            url: "/audio-converter?format=wav",
            keywords: [
                "wav",
                "audio",
                "converter",
                "convert"
            ]
        },

        {
            name: "AAC Converter",
            description: "Convert audio files to AAC format.",
            icon: "fa-music",
            url: "/audio-converter?format=aac",
            keywords: [
                "aac",
                "audio",
                "converter",
                "convert"
            ]
        },

        {
            name: "FLAC Converter",
            description: "Convert audio files to FLAC format.",
            icon: "fa-music",
            url: "/audio-converter?format=flac",
            keywords: [
                "flac",
                "audio",
                "converter",
                "convert"
            ]
        },

        {
            name: "OGG Converter",
            description: "Convert audio files to OGG format.",
            icon: "fa-music",
            url: "/audio-converter?format=ogg",
            keywords: [
                "ogg",
                "audio",
                "converter",
                "convert"
            ]
        },

        {
            name: "M4A Converter",
            description: "Convert audio files to M4A format.",
            icon: "fa-music",
            url: "/audio-converter?format=m4a",
            keywords: [
                "m4a",
                "audio",
                "converter",
                "convert"
            ]
        },

        {
            name: "WMA Converter",
            description: "Convert audio files to WMA format.",
            icon: "fa-music",
            url: "/audio-converter?format=wma",
            keywords: [
                "wma",
                "audio",
                "converter",
                "convert"
            ]
        },

        {
            name: "OPUS Converter",
            description: "Convert audio files to OPUS format.",
            icon: "fa-music",
            url: "/audio-converter?format=opus",
            keywords: [
                "opus",
                "audio",
                "converter",
                "convert"
            ]
        },

        {
            name: "AIFF Converter",
            description: "Convert audio files to AIFF format.",
            icon: "fa-music",
            url: "/audio-converter?format=aiff",
            keywords: [
                "aiff",
                "audio",
                "converter",
                "convert"
            ]
        },

        {
            name: "MPEG Audio Converter",
            description: "Convert audio files to MPEG format.",
            icon: "fa-music",
            url: "/audio-converter?format=mpeg",
            keywords: [
                "mpeg",
                "audio",
                "converter",
                "convert"
            ]
        },


        // ---------------------------------------------
        // DOCUMENT TOOLS
        // ---------------------------------------------

        {
            name: "PDF to Word",
            description: "Convert PDF documents into editable Word files.",
            icon: "fa-file-word",
            url: "/pdf-to-word",
            keywords: [
                "pdf",
                "word",
                "doc",
                "docx",
                "document",
                "convert"
            ]
        },

        {
            name: "Word to PDF",
            description: "Convert Word documents into PDF files.",
            icon: "fa-file-pdf",
            url: "/docx-to-pdf",
            keywords: [
                "word",
                "doc",
                "docx",
                "pdf",
                "document",
                "convert"
            ]
        },

        {
            name: "OCR",
            description: "Extract text from images and scanned documents.",
            icon: "fa-text-height",
            url: "ocr.html",
            keywords: [
                "ocr",
                "text",
                "extract",
                "scan",
                "image",
                "document"
            ]
        },


        // ---------------------------------------------
        // OTHER TOOLS
        // ---------------------------------------------

        {
            name: "QR Generator",
            description: "Convert text or links into QR codes.",
            icon: "fa-qrcode",
            url: "/qr-code-generator",
            keywords: [
                "qr",
                "qrcode",
                "code",
                "link",
                "text",
                "generator"
            ]
        }

    ];


    // =================================================
    // OPEN SEARCH
    // =================================================

    function openSearch() {

        searchOverlay.style.display = "flex";

        searchInput.value = "";

        searchResults.innerHTML = "";

        searchNoResults.style.display = "none";

        setTimeout(function () {
            searchInput.focus();
        }, 50);

    }


    // =================================================
    // CLOSE SEARCH
    // =================================================

    function closeSearch() {

        searchOverlay.style.display = "none";

        searchInput.value = "";

        searchResults.innerHTML = "";

        searchNoResults.style.display = "none";

    }


    // =================================================
    // RENDER RESULTS
    // =================================================

    function renderResults(query) {

        const searchText =
            query.trim().toLowerCase();


        searchResults.innerHTML = "";

        searchNoResults.style.display = "none";


        // ---------------------------------------------
        // EMPTY SEARCH
        // ---------------------------------------------

        if (!searchText) {
            return;
        }


        // ---------------------------------------------
        // SEARCH
        // ---------------------------------------------

        const matchedTools =
            tools.filter(function (tool) {

                const searchableText = [

                    tool.name,

                    tool.description,

                    ...tool.keywords

                ]
                    .join(" ")
                    .toLowerCase();


                return searchableText.includes(
                    searchText
                );

            });


        // ---------------------------------------------
        // NO RESULTS
        // ---------------------------------------------

        if (matchedTools.length === 0) {

            searchNoResults.style.display = "block";

            return;
        }


        // ---------------------------------------------
        // SHOW RESULTS
        // ---------------------------------------------

        matchedTools.forEach(function (tool) {

            const result =
                document.createElement("a");

            result.className =
                "search-result-item";

            result.href = tool.url;


            result.innerHTML = `

                <div class="search-result-icon">

                    <i class="fa-solid ${tool.icon}"></i>

                </div>


                <div class="search-result-content">

                    <h4>
                        ${tool.name}
                    </h4>

                    <p>
                        ${tool.description}
                    </p>

                </div>


                <div class="search-result-arrow">

                    <i class="fa-solid fa-arrow-right"></i>

                </div>

            `;


            searchResults.appendChild(result);

        });

    }


    // =================================================
    // SEARCH BUTTON
    // =================================================

    searchBtn.addEventListener(
        "click",
        function () {

            openSearch();

        }
    );


    // =================================================
    // CLOSE BUTTON
    // =================================================

    searchClose.addEventListener(
        "click",
        function () {

            closeSearch();

        }
    );


    // =================================================
    // SEARCH INPUT
    // =================================================

    searchInput.addEventListener(
        "input",
        function () {

            renderResults(
                searchInput.value
            );

        }
    );


    // =================================================
    // CLICK OUTSIDE CARD
    // =================================================

    searchOverlay.addEventListener(
        "click",
        function (event) {

            if (
                event.target ===
                searchOverlay
            ) {

                closeSearch();

            }

        }
    );


    // =================================================
    // ESC KEY
    // =================================================

    document.addEventListener(
        "keydown",
        function (event) {

            if (
                event.key === "Escape" &&
                searchOverlay.style.display === "flex"
            ) {

                closeSearch();

            }

        }
    );


    // =================================================
    // CTRL + K / CMD + K
    // =================================================

    document.addEventListener(
        "keydown",
        function (event) {

            if (
                (event.ctrlKey || event.metaKey) &&
                event.key.toLowerCase() === "k"
            ) {

                event.preventDefault();

                openSearch();

            }

        }
    );


});