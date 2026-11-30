
(() => {
    const cleanUrlMap = {
        "/ImageToPdf.html": "/image-to-pdf",
        "/imageResizer.html": "/image-resizer",
        "/imageConverter.html": "/image-converter",
        "/wordToPdf.html": "/docx-to-pdf",
        "/videoConverter.html": "/video-converter",
        "/pdfToWord.html": "/pdf-to-word",
        "/pdfToPpt.html": "/pdf-to-ppt",
        "/merge.html": "/merge-pdf",
        "/pdfToImages.html": "/split-pdf",
        "/compress.html": "/compress-files",
        "/pptToPdf.html": "/pptx-to-pdf",
        "/audioConverter.html": "/audio-converter",
        "/QR.html": "/qr-code-generator",
        "/videoToAudio.html": "/video-to-audio",
        "/index.html": "/file-converter",
        "/term.html": "/terms-conditions-zfileo",
        "/security.html": "/security-zfileo",
        "/qr-view.html": "/qr-view-zfileo",
        "/privacy.html": "/privacy-policy-zfileo",
        "/about.html": "/about-zfileo",
        "/linkDownloader.html": "/video-audio-downloader",
        "/account/dashboard.html": "/account/dashboard-zfileo",
        "/account/login.html": "/account/login-zfileo",
        "/account/signup.html": "/account/signup-zfileo"
    };

    const currentPath = window.location.pathname.replace(/^\/static-site/, "");
const cleanPath = cleanUrlMap[currentPath];

    if (cleanPath) {
        const newUrl =
            cleanPath +
            window.location.search +
            window.location.hash;

        window.history.replaceState(null, "", newUrl);
    }
})();
