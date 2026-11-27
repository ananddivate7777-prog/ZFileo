/* =====================================================
   ZFileo FILE SOURCE
   Device + Google Drive + Dropbox
===================================================== */

(function () {

    "use strict";


    /* =================================================
       UNIVERSAL FILE INPUT
       Supports:
       - fileInput
       - imageFile
    ================================================= */

    function getActiveFileInput() {

        return (
        document.getElementById("fileInput") ||
        document.getElementById("imageFile") ||
        document.getElementById("wordFile") ||
        document.getElementById("pdfFiles") ||
        document.getElementById("videoFile") ||
        document.getElementById("videoFiles") ||
        document.getElementById("audioFile")
    );
    }


    /* =================================================
       WAIT FOR DOM
    ================================================= */

    function initFileSource() {

        const chooseBtn =
            document.getElementById("chooseBtn");

        const fileInput =
            getActiveFileInput();

        if (!chooseBtn || !fileInput) {
            return;
        }


        /* =============================================
           AVOID DUPLICATE INITIALIZATION
        ============================================= */

        if (
            chooseBtn.parentElement &&
            chooseBtn.parentElement.classList.contains(
                "z-file-source-wrapper"
            )
        ) {
            return;
        }


        /* =============================================
           CREATE WRAPPER
        ============================================= */

        const wrapper =
            document.createElement("div");

        wrapper.className =
            "z-file-source-wrapper";


        /* =============================================
           CREATE ARROW BUTTON
        ============================================= */

        const arrow =
            document.createElement("button");

        arrow.type = "button";

        arrow.className =
            "z-file-source-arrow";

        arrow.setAttribute(
            "aria-label",
            "Choose file source"
        );

        arrow.innerHTML =
            '<i class="fa-solid fa-chevron-down"></i>';


        /* =============================================
           CREATE MENU
        ============================================= */

        const menu =
            document.createElement("div");

        menu.className =
            "z-file-source-menu";


        /* =============================================
           CREATE MENU ITEMS
        ============================================= */

        const deviceItem =
            createMenuItem(
                "device",
                "fa-solid fa-mobile-screen-button",
                "From Device"
            );

        const dropboxItem =
            createMenuItem(
                "dropbox",
                "fa-brands fa-dropbox",
                "From Dropbox"
            );

        const googleDriveItem =
            createMenuItem(
                "google-drive",
                "fa-brands fa-google-drive",
                "From Google Drive"
            );


        menu.appendChild(deviceItem);
        menu.appendChild(dropboxItem);
        menu.appendChild(googleDriveItem);


        /* =============================================
           MOVE CHOOSE BUTTON INTO WRAPPER
        ============================================= */

        const parent =
            chooseBtn.parentNode;

        parent.insertBefore(
            wrapper,
            chooseBtn
        );

        wrapper.appendChild(chooseBtn);
        wrapper.appendChild(arrow);
        wrapper.appendChild(menu);


        /* =============================================
           DEVICE
           IMPORTANT:
           Existing Device flow remains untouched.
        ============================================= */

        deviceItem.addEventListener(
            "click",
            function (event) {

                event.stopPropagation();

                closeMenu();

                chooseBtn.click();
            }
        );


        /* =============================================
           ARROW CLICK
        ============================================= */

        arrow.addEventListener(
            "click",
            function (event) {

                event.stopPropagation();

                wrapper.classList.toggle("open");
            }
        );


        /* =============================================
           GOOGLE DRIVE
        ============================================= */

        googleDriveItem.addEventListener(
            "click",
            function (event) {

                event.stopPropagation();

                closeMenu();

                openGoogleDrivePicker();
            }
        );


        /* =============================================
           DROPBOX
        ============================================= */

        dropboxItem.addEventListener(
            "click",
            function (event) {

                event.stopPropagation();

                closeMenu();

                loadDropboxFiles();
            }
        );


        /* =============================================
           CLOSE MENU
        ============================================= */

        document.addEventListener(
            "click",
            function (event) {

                if (!wrapper.contains(event.target)) {
                    closeMenu();
                }
            }
        );


        document.addEventListener(
            "keydown",
            function (event) {

                if (event.key === "Escape") {
                    closeMenu();
                }
            }
        );


        function closeMenu() {
            wrapper.classList.remove("open");
        }
    }


    /* =================================================
       CREATE MENU ITEM
    ================================================= */

    function createMenuItem(
        source,
        iconClass,
        label
    ) {

        const button =
            document.createElement("button");

        button.type = "button";

        button.className =
            "z-file-source-item";

        button.dataset.source =
            source;

        button.innerHTML = `
            <i class="${iconClass}"></i>
            <span>${label}</span>
        `;

        return button;
    }


    /* =================================================
       GOOGLE PICKER VARIABLES
    ================================================= */

    let googlePickerConfig = null;

    let googleAccessToken = null;

    let googleTokenClient = null;

    let googlePickerLoaded = false;

    let googleGisLoaded = false;

    let googlePickerLoading = false;


    /* =================================================
       LOAD SCRIPT
    ================================================= */

    function loadScript(
        src,
        id
    ) {

        return new Promise(
            function (resolve, reject) {

                const existing =
                    document.getElementById(id);

                if (existing) {

                    if (
                        existing.dataset.loaded ===
                        "true"
                    ) {

                        resolve();
                        return;
                    }

                    existing.addEventListener(
                        "load",
                        resolve
                    );

                    existing.addEventListener(
                        "error",
                        reject
                    );

                    return;
                }


                const script =
                    document.createElement("script");

                script.id = id;

                script.src = src;

                script.async = true;

                script.defer = true;


                script.onload =
                    function () {

                        script.dataset.loaded =
                            "true";

                        resolve();
                    };


                script.onerror =
                    function () {

                        reject(
                            new Error(
                                "Unable to load external script."
                            )
                        );
                    };


                document.head.appendChild(script);
            }
        );
    }


    /* =================================================
       LOAD GOOGLE PICKER API
    ================================================= */

    async function loadGooglePickerAPI() {

        if (googlePickerLoaded) {
            return;
        }


        await loadScript(
            "https://apis.google.com/js/api.js",
            "ZFileo-google-api"
        );


        await new Promise(
            function (resolve, reject) {

                if (
                    window.gapi &&
                    window.gapi.load
                ) {

                    window.gapi.load(
                        "picker",
                        {
                            callback:
                                function () {

                                    googlePickerLoaded =
                                        true;

                                    resolve();
                                },

                            onerror:
                                function () {

                                    reject(
                                        new Error(
                                            "Google Picker API failed to load."
                                        )
                                    );
                                }
                        }
                    );

                    return;
                }


                reject(
                    new Error(
                        "Google API library is unavailable."
                    )
                );
            }
        );
    }


    /* =================================================
       LOAD GOOGLE IDENTITY SERVICES
    ================================================= */

    async function loadGoogleIdentityServices() {

        if (googleGisLoaded) {
            return;
        }


        await loadScript(
            "https://accounts.google.com/gsi/client",
            "ZFileo-google-gis"
        );


        if (
            !window.google ||
            !google.accounts ||
            !google.accounts.oauth2
        ) {

            throw new Error(
                "Google Identity Services failed to load."
            );
        }


        googleGisLoaded = true;
    }


    /* =================================================
       GET PUBLIC PICKER CONFIG
    ================================================= */

    async function getGooglePickerConfig() {

        if (googlePickerConfig) {
            return googlePickerConfig;
        }


        const response =
            await fetch(
                "/api/google-drive/config",
                {
                    method: "GET",

                    credentials: "include"
                }
            );


        const data =
            await response.json();


        if (
            !response.ok ||
            !data.success
        ) {

            throw new Error(
                data.message ||
                "Unable to load Google Picker configuration."
            );
        }


        googlePickerConfig = data;

        return data;
    }


    /* =================================================
       OPEN GOOGLE DRIVE PICKER
    ================================================= */

    async function openGoogleDrivePicker() {

        try {

            if (googlePickerLoading) {
                return;
            }

            googlePickerLoading = true;


            /* -----------------------------------------
               Load config
            ----------------------------------------- */

            const config =
                await getGooglePickerConfig();


            /* -----------------------------------------
               Load Google APIs
            ----------------------------------------- */

            await Promise.all([
                loadGooglePickerAPI(),
                loadGoogleIdentityServices()
            ]);


            /* -----------------------------------------
               Create token client
            ----------------------------------------- */

            if (!googleTokenClient) {

                googleTokenClient =
                    google.accounts.oauth2.initTokenClient({

                        client_id:
                            config.clientId,

                        scope:
                            "https://www.googleapis.com/auth/drive.file",

                        callback:
                            function (response) {

                                googlePickerLoading =
                                    false;


                                if (
                                    response.error
                                ) {

                                    console.error(
                                        "Google OAuth Error:",
                                        response
                                    );

                                    alert(
                                        "Google Drive authorization was not completed."
                                    );

                                    return;
                                }


                                googleAccessToken =
                                    response.access_token;


                                createGooglePicker();
                            }
                    });
            }


            /* -----------------------------------------
               Request access token
            ----------------------------------------- */

            googleTokenClient.requestAccessToken({
                prompt:
                    googleAccessToken
                        ? ""
                        : "consent"
            });


        } catch (error) {

            googlePickerLoading = false;

            console.error(
                "Google Picker Error:",
                error
            );

            alert(
                "Unable to open Google Drive. Please try again."
            );
        }
    }


    /* =================================================
       CREATE ACTUAL GOOGLE PICKER
    ================================================= */

    function createGooglePicker() {

        if (
            !window.google ||
            !google.picker
        ) {

            console.error(
                "Google Picker is not available."
            );

            return;
        }


        const config =
            googlePickerConfig;


        /* =============================================
           DRIVE VIEW
        ============================================= */

        const view =
            new google.picker.DocsView(
                google.picker.ViewId.DOCS
            );


        view.setIncludeFolders(false);

        view.setSelectFolderEnabled(false);


        /* =============================================
           BUILD PICKER
        ============================================= */

        const picker =
            new google.picker.PickerBuilder()

                .setDeveloperKey(
                    config.apiKey
                )

                .setAppId(
                    config.appId
                )

                .setOAuthToken(
                    googleAccessToken
                )

                .setOrigin(
                    window.location.origin
                )

                .addView(view)

                .setCallback(
                    googlePickerCallback
                )

                .build();


        picker.setVisible(true);
    }


    /* =================================================
       GOOGLE PICKER CALLBACK
    ================================================= */

    async function googlePickerCallback(data) {

        if (
            !data ||
            !window.google ||
            !google.picker
        ) {
            return;
        }


        /* =============================================
           USER CLOSED PICKER
        ============================================= */

        if (
            data.action ===
            google.picker.Action.CANCEL
        ) {

            googlePickerLoading = false;

            return;
        }


        /* =============================================
           FILE SELECTED
        ============================================= */

        if (
            data.action !==
            google.picker.Action.PICKED
        ) {
            return;
        }


        const documents =
            data[
                google.picker.Response.DOCUMENTS
            ];


        if (
            !documents ||
            !documents.length
        ) {

            googlePickerLoading = false;

            return;
        }


        const selectedDocument =
            documents[0];


        const fileId =
            selectedDocument[
                google.picker.Document.ID
            ];


        const fileName =
            selectedDocument[
                google.picker.Document.NAME
            ] || "GoogleDriveFile";


        try {

            await downloadSelectedGoogleFile(
                fileId,
                fileName
            );

        } catch (error) {

            console.error(
                "Google Drive Selected File Error:",
                error
            );

            alert(
                "Unable to import the selected Google Drive file."
            );

        } finally {

            googlePickerLoading = false;
        }
    }


    /* =================================================
       DOWNLOAD SELECTED GOOGLE FILE
    ================================================= */

    async function downloadSelectedGoogleFile(
        fileId,
        fallbackName
    ) {

        if (!googleAccessToken) {

            throw new Error(
                "Google access token is missing."
            );
        }


        const response =
            await fetch(
                "/api/google-drive/picker-download",
                {
                    method: "POST",

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    credentials: "include",

                    body: JSON.stringify({

                        fileId:
                            fileId,

                        accessToken:
                            googleAccessToken
                    })
                }
            );


        if (!response.ok) {

            let message =
                "Unable to download Google Drive file.";

            try {

                const data =
                    await response.json();

                if (data.message) {
                    message =
                        data.message;
                }

            } catch (_) {}

            throw new Error(message);
        }


        const blob =
            await response.blob();


        /* =============================================
           GET FILE NAME FROM RESPONSE
        ============================================= */

        const disposition =
            response.headers.get(
                "Content-Disposition"
            );


        let fileName =
            fallbackName ||
            "GoogleDriveFile";


        if (disposition) {

            const match =
                disposition.match(
                    /filename="([^"]+)"/
                );


            if (match && match[1]) {

                try {

                    fileName =
                        decodeURIComponent(
                            match[1]
                        );

                } catch (_) {

                    fileName =
                        match[1];
                }
            }
        }


        /* =============================================
           CREATE FILE OBJECT
        ============================================= */

        const file =
            new File(
                [blob],
                fileName,
                {
                    type:
                        blob.type ||
                        "application/octet-stream"
                }
            );


        /* =============================================
           PUT FILE INTO EXISTING INPUT
        ============================================= */

        const fileInput =
            getActiveFileInput();


        if (!fileInput) {

            throw new Error(
                "File input was not found."
            );
        }


        const dataTransfer =
            new DataTransfer();


        dataTransfer.items.add(file);


        fileInput.files =
            dataTransfer.files;


        /* =============================================
           TRIGGER EXISTING TOOL LOGIC
        ============================================= */

        fileInput.dispatchEvent(
            new Event(
                "change",
                {
                    bubbles: true
                }
            )
        );
    }


    /* =================================================
       DROPBOX VARIABLES
    ================================================= */

    let dropboxConfig = null;

    let dropboxScriptLoaded = false;

    let dropboxLoading = false;


    /* =================================================
       GET DROPBOX CONFIG
    ================================================= */

    async function getDropboxConfig() {

        if (dropboxConfig) {
            return dropboxConfig;
        }


        const response =
            await fetch(
                "/api/dropbox/config",
                {
                    method: "GET",
                    credentials: "include"
                }
            );


        const data =
            await response.json();


        if (
            !response.ok ||
            !data.success ||
            !data.appKey
        ) {

            throw new Error(
                data.message ||
                "Unable to load Dropbox configuration."
            );
        }


        dropboxConfig = data;

        return data;
    }


    /* =================================================
       LOAD DROPBOX CHOOSER
    ================================================= */

    /* =================================================
   LOAD DROPBOX CHOOSER
================================================= */

/* =================================================
   LOAD DROPBOX CHOOSER
================================================= */

async function loadDropboxChooser() {

    if (
        window.Dropbox &&
        typeof window.Dropbox.choose === "function"
    ) {
        return;
    }


    const config =
        await getDropboxConfig();


    if (!config || !config.appKey) {

        throw new Error(
            "Dropbox App Key is missing."
        );
    }


    return new Promise(
        function (resolve, reject) {

            /* -----------------------------------------
               REMOVE OLD DROPBOX SCRIPT
            ----------------------------------------- */

            const oldScript =
                document.getElementById("dropboxjs");

            if (oldScript) {
                oldScript.remove();
            }


            /* -----------------------------------------
               CREATE OFFICIAL DROPBOX SCRIPT
            ----------------------------------------- */

            const script =
                document.createElement("script");


            /*
               IMPORTANT:
               Dropbox expects this exact ID.
            */

            script.id =
                "dropboxjs";


            script.type =
                "text/javascript";


            script.src =
                "https://www.dropbox.com/static/api/2/dropins.js";


            script.async = true;

            script.defer = true;


            /*
               IMPORTANT:
               Dropbox reads the App Key from
               data-app-key.
            */

            script.setAttribute(
                "data-app-key",
                config.appKey
            );


            /* -----------------------------------------
               SUCCESS
            ----------------------------------------- */

            script.onload =
                function () {

                    setTimeout(
                        function () {

                            if (
                                window.Dropbox &&
                                typeof window.Dropbox.choose ===
                                    "function"
                            ) {

                                dropboxScriptLoaded =
                                    true;

                                resolve();

                            } else {

                                reject(
                                    new Error(
                                        "Dropbox Chooser failed to initialize."
                                    )
                                );
                            }

                        },
                        300
                    );
                };


            /* -----------------------------------------
               ERROR
            ----------------------------------------- */

            script.onerror =
                function () {

                    reject(
                        new Error(
                            "Unable to load Dropbox Chooser."
                        )
                    );
                };


            document.head.appendChild(
                script
            );
        }
    );
}


/* =================================================
   DROPBOX
   OPEN OFFICIAL DROPBOX CHOOSER
================================================= */

async function loadDropboxFiles() {

    try {

        if (dropboxLoading) {
            return;
        }


        dropboxLoading = true;


        /* -----------------------------------------
           Load Dropbox Chooser
        ----------------------------------------- */

        await loadDropboxChooser();


        /* -----------------------------------------
           Open Dropbox Chooser
        ----------------------------------------- */

        window.Dropbox.choose({

            success:
                async function (files) {

                    try {

                        if (
                            !files ||
                            !files.length
                        ) {

                            return;
                        }


                        const selectedFile =
                            files[0];


                        await downloadSelectedDropboxFile(
                            selectedFile
                        );

                    } catch (error) {

                        console.error(
                            "Dropbox Selected File Error:",
                            error
                        );

                        alert(
                            "Unable to import the selected Dropbox file."
                        );

                    } finally {

                        dropboxLoading =
                            false;
                    }
                },


            cancel:
                function () {

                    dropboxLoading =
                        false;
                },


            linkType:
                "direct",


            multiselect:
                false,


            folderselect:
                false,


            extensions:
                [
                    ".pdf",
                    ".doc",
                    ".docx",
                    ".xls",
                    ".xlsx",
                    ".ppt",
                    ".pptx",
                    ".txt",
                    ".csv",
                    ".jpg",
                    ".jpeg",
                    ".png",
                    ".webp",
                    ".gif",
                    ".bmp",
                    ".mp3",
                    ".wav",
                    ".m4a",
                    ".aac",
                    ".mp4",
                    ".mov",
                    ".avi",
                    ".mkv",
                    ".webm"
                ]
        });


    } catch (error) {

        dropboxLoading =
            false;


        console.error(
            "Dropbox Chooser Error:",
            error
        );


        alert(
            "Unable to open Dropbox. Please try again."
        );
    }
}


/* =================================================
   DOWNLOAD SELECTED DROPBOX FILE
================================================= */

async function downloadSelectedDropboxFile(
    selectedFile
) {

    if (
        !selectedFile ||
        !selectedFile.link
    ) {

        throw new Error(
            "Dropbox file link was not received."
        );
    }


    /* =============================================
       DROPBOX DIRECT LINK
    ============================================= */

    let downloadUrl =
        selectedFile.link;


    /*
       Dropbox direct links can contain
       ?dl=0 or other query parameters.

       Force direct download.
    */

    try {

        const url =
            new URL(downloadUrl);

        url.searchParams.set(
            "dl",
            "1"
        );

        downloadUrl =
            url.toString();

    } catch (_) {

        if (
            downloadUrl.includes("?")
        ) {

            downloadUrl =
                downloadUrl.replace(
                    /([?&])dl=[^&]*/i,
                    "$1dl=1"
                );

        } else {

            downloadUrl +=
                "?dl=1";
        }
    }


    /* =============================================
       DOWNLOAD FILE
    ============================================= */

    const response =
        await fetch(
            downloadUrl,
            {
                method: "GET"
            }
        );


    if (!response.ok) {

        throw new Error(
            "Dropbox file download failed."
        );
    }


    const blob =
        await response.blob();


    /* =============================================
       FILE NAME
    ============================================= */

    let fileName =
        selectedFile.name ||
        "DropboxFile";


    /*
       Some Dropbox files may return a generic
       content type. Blob type is still preferred
       when available.
    */

    const mimeType =
        blob.type ||
        "application/octet-stream";


    /* =============================================
       CREATE FILE OBJECT
    ============================================= */

    const file =
        new File(
            [blob],
            fileName,
            {
                type:
                    mimeType
            }
        );


    /* =============================================
       EXISTING FILE INPUT
    ============================================= */

    const fileInput =
        getActiveFileInput();


    if (!fileInput) {

        throw new Error(
            "File input was not found."
        );
    }


    /* =============================================
       PUT DROPBOX FILE INTO INPUT
    ============================================= */

    const dataTransfer =
        new DataTransfer();


    dataTransfer.items.add(
        file
    );


    fileInput.files =
        dataTransfer.files;


    /* =============================================
       TRIGGER EXISTING TOOL LOGIC
    ============================================= */

    fileInput.dispatchEvent(
        new Event(
            "change",
            {
                bubbles: true
            }
        )
    );
}


/* =================================================
   START
================================================= */

if (
    document.readyState ===
    "loading"
) {

    document.addEventListener(
        "DOMContentLoaded",
        initFileSource
    );

} else {

    initFileSource();
}


})();