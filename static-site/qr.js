// =====================================================
// ZFileo - QR CODE GENERATOR
// =====================================================


// ================= ELEMENTS =================

const qrText =
    document.getElementById("qrText");

const generateQrBtn =
    document.getElementById("generateQrBtn");

const qrResult =
    document.getElementById("qrResult");

const qrImage =
    document.getElementById("qrImage");

const qrInfo =
    document.getElementById("qrInfo");

const copyQrBtn =
    document.getElementById("copyQrBtn");

const downloadQrBtn =
    document.getElementById("downloadQrBtn");

const shareQrBtn =
    document.getElementById("shareQrBtn");


// =====================================================
// QR LIMIT
// =====================================================

const MAX_QR_BYTES = 2953;


// =====================================================
// CURRENT QR URL
// =====================================================

let currentQrUrl = "";


// =====================================================
// BYTE LENGTH
// =====================================================

function getByteLength(text) {

    return new TextEncoder()
        .encode(text)
        .length;

}


// =====================================================
// TEXTAREA INFORMATION
// =====================================================

qrText.addEventListener("input", () => {

    const text = qrText.value;

    const bytes =
        getByteLength(text);


    if (bytes > MAX_QR_BYTES) {

        qrInfo.textContent =
            `QR limit exceeded: ${bytes} / ${MAX_QR_BYTES} bytes`;

        return;

    }


    qrInfo.textContent =
        `${bytes} / ${MAX_QR_BYTES} bytes`;

});


// =====================================================
// GENERATE QR
// =====================================================

generateQrBtn.addEventListener(
    "click",
    async () => {

        const text =
            qrText.value.trim();


        // ---------------------------------------------
        // EMPTY INPUT
        // ---------------------------------------------

        if (!text) {

            qrInfo.textContent =
                "Please enter text or a link first.";

            qrText.focus();

            return;

        }


        // ---------------------------------------------
        // CHECK CAPACITY
        // ---------------------------------------------

        const bytes =
            getByteLength(text);


        if (bytes > MAX_QR_BYTES) {

            qrInfo.textContent =
                `Text is too large for a QR code. Maximum is ${MAX_QR_BYTES} bytes.`;

            return;

        }


        // ---------------------------------------------
        // BUTTON STATE
        // ---------------------------------------------

        const originalButtonHTML =
            generateQrBtn.innerHTML;


        generateQrBtn.disabled = true;

        generateQrBtn.innerHTML =
            '<i class="fa-solid fa-spinner fa-spin"></i> Generating QR...';


        try {

            // -----------------------------------------
            // SEND TO SERVER
            // -----------------------------------------

            const response =
                await fetch(
                    "/api/qr",
                    {
                        method: "POST",

                        headers: {
                            "Content-Type":
                                "application/json"
                        },

                        body: JSON.stringify({
                            text: text
                        })
                    }
                );


            const data =
                await response.json();


            console.log(
                "QR RESPONSE:",
                data
            );


            // -----------------------------------------
            // SERVER ERROR
            // -----------------------------------------

            if (!response.ok) {

                throw new Error(
                    data.message ||
                    "Failed to generate QR code."
                );

            }


            // -----------------------------------------
            // CHECK SUCCESS
            // -----------------------------------------

            if (
                !data.success ||
                !data.downloadUrl
            ) {

                throw new Error(
                    "QR code was not returned by the server."
                );

            }


            // -----------------------------------------
            // SAVE QR URL
            // -----------------------------------------

            currentQrUrl =
                data.downloadUrl;


            // -----------------------------------------
            // SHOW QR
            // -----------------------------------------

            qrImage.src =
                data.previewUrl ||
                data.downloadUrl;


            qrResult.style.display =
                "block";


            qrInfo.textContent =
                `${bytes} / ${MAX_QR_BYTES} bytes`;


            // -----------------------------------------
            // SCROLL TO RESULT
            // -----------------------------------------

            qrResult.scrollIntoView({
                behavior: "smooth",
                block: "center"
            });


        } catch (error) {

            console.error(
                "QR GENERATION ERROR:",
                error
            );


            qrInfo.textContent =
                error.message ||
                "Something went wrong while generating QR code.";


        } finally {

            generateQrBtn.disabled =
                false;

            generateQrBtn.innerHTML =
                originalButtonHTML;

        }

    }
);


// =====================================================
// COPY QR
// =====================================================

copyQrBtn.addEventListener(
    "click",
    async () => {

        if (!currentQrUrl) {
            return;
        }


        const originalHTML =
            copyQrBtn.innerHTML;


        copyQrBtn.disabled =
            true;

        copyQrBtn.innerHTML =
            '<i class="fa-solid fa-spinner fa-spin"></i> Copying...';


        try {

            const response =
                await fetch(currentQrUrl);


            const blob =
                await response.blob();


            if (
                navigator.clipboard &&
                window.ClipboardItem
            ) {

                const item =
                    new ClipboardItem({
                        [blob.type]:
                            blob
                    });


                await navigator.clipboard.write([
                    item
                ]);


                copyQrBtn.innerHTML =
                    '<i class="fa-solid fa-check"></i> Copied';

            } else {

                throw new Error(
                    "Image clipboard is not supported."
                );

            }


        } catch (error) {

            console.error(
                "COPY QR ERROR:",
                error
            );


            copyQrBtn.innerHTML =
                '<i class="fa-solid fa-xmark"></i> Copy Failed';

        }


        setTimeout(() => {

            copyQrBtn.innerHTML =
                originalHTML;

            copyQrBtn.disabled =
                false;

        }, 2000);

    }
);


// =====================================================
// DOWNLOAD QR
// =====================================================

downloadQrBtn.addEventListener(
    "click",
    async () => {

        if (!currentQrUrl) {
            return;
        }


        const originalHTML =
            downloadQrBtn.innerHTML;


        downloadQrBtn.disabled =
            true;

        downloadQrBtn.innerHTML =
            '<i class="fa-solid fa-spinner fa-spin"></i> Preparing...';


        try {

            const response =
                await fetch(currentQrUrl);


            if (!response.ok) {

                throw new Error(
                    "Unable to download QR code."
                );

            }


            const blob =
                await response.blob();


            const blobUrl =
                URL.createObjectURL(blob);


            const link =
                document.createElement("a");


            link.href =
                blobUrl;

            link.download =
                "ZFileo-QR-Code.png";


            document.body.appendChild(link);

            link.click();

            link.remove();


            URL.revokeObjectURL(
                blobUrl
            );


            downloadQrBtn.innerHTML =
                '<i class="fa-solid fa-check"></i> Downloaded';


        } catch (error) {

            console.error(
                "DOWNLOAD QR ERROR:",
                error
            );


            downloadQrBtn.innerHTML =
                '<i class="fa-solid fa-xmark"></i> Download Failed';

        }


        setTimeout(() => {

            downloadQrBtn.innerHTML =
                originalHTML;

            downloadQrBtn.disabled =
                false;

        }, 2000);

    }
);


// =====================================================
// SHARE QR
// =====================================================

shareQrBtn.addEventListener(
    "click",
    async () => {

        if (!currentQrUrl) {
            return;
        }


        const originalHTML =
            shareQrBtn.innerHTML;


        shareQrBtn.disabled =
            true;

        shareQrBtn.innerHTML =
            '<i class="fa-solid fa-spinner fa-spin"></i> Preparing...';


        try {

            const response =
                await fetch(currentQrUrl);


            const blob =
                await response.blob();


            const qrFile =
                new File(
                    [blob],
                    "ZFileo-QR-Code.png",
                    {
                        type:
                            blob.type ||
                            "image/png"
                    }
                );


            const website =
                window.location.origin;


            const shareText =
                `Converted with ZFileo\n${website}`;


            // -----------------------------------------
            // NATIVE SHARE
            // -----------------------------------------

            if (
                navigator.share &&
                navigator.canShare &&
                navigator.canShare({
                    files: [qrFile]
                })
            ) {

                await navigator.share({

                    files: [qrFile],

                    text: shareText

                });


                shareQrBtn.innerHTML =
                    '<i class="fa-solid fa-check"></i> Shared';

            }


            // -----------------------------------------
            // TEXT SHARE
            // -----------------------------------------

            else if (navigator.share) {

                await navigator.share({

                    text: shareText

                });


                shareQrBtn.innerHTML =
                    '<i class="fa-solid fa-check"></i> Shared';

            }


            else {

                throw new Error(
                    "Sharing is not supported on this device."
                );

            }


        } catch (error) {

            console.error(
                "SHARE QR ERROR:",
                error
            );


            if (
                error.name ===
                "AbortError"
            ) {

                shareQrBtn.innerHTML =
                    originalHTML;

            } else {

                shareQrBtn.innerHTML =
                    '<i class="fa-solid fa-xmark"></i> Share Failed';

            }

        }


        setTimeout(() => {

            shareQrBtn.innerHTML =
                originalHTML;

            shareQrBtn.disabled =
                false;

        }, 2000);

    }
);