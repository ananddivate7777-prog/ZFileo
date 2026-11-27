const { google } = require("googleapis");

/* =====================================================
   GOOGLE OAUTH CLIENT
===================================================== */

function createOAuthClient() {
    return new google.auth.OAuth2(
        process.env.GOOGLE_CLIENT_ID,
        process.env.GOOGLE_CLIENT_SECRET,
        process.env.GOOGLE_REDIRECT_URI
    );
}

/* =====================================================
   OLD OAUTH SUPPORT
   Kept so existing setup does not break.
===================================================== */

function getAuthUrl(state = "") {
    const oauth2Client = createOAuthClient();

    return oauth2Client.generateAuthUrl({
        access_type: "offline",
        prompt: "consent",
        scope: [
            "https://www.googleapis.com/auth/drive.readonly"
        ],
        state
    });
}

async function getTokensFromCode(code) {
    const oauth2Client = createOAuthClient();

    const { tokens } = await oauth2Client.getToken(code);

    return tokens;
}

/* =====================================================
   DRIVE CLIENT
===================================================== */

function createDriveClient(tokens) {
    const oauth2Client = createOAuthClient();

    oauth2Client.setCredentials(tokens);

    return google.drive({
        version: "v3",
        auth: oauth2Client
    });
}

/* =====================================================
   OLD FILE LIST SUPPORT
===================================================== */

async function listFiles(tokens) {
    const drive = createDriveClient(tokens);

    const response = await drive.files.list({
        pageSize: 50,

        fields:
            "files(id,name,mimeType,size,modifiedTime,webViewLink,thumbnailLink)",

        q: "trashed = false",

        orderBy: "modifiedTime desc"
    });

    return response.data.files || [];
}

/* =====================================================
   GET FILE INFORMATION
===================================================== */

async function getFile(tokens, fileId) {
    const drive = createDriveClient(tokens);

    const response = await drive.files.get({
        fileId,

        fields:
            "id,name,mimeType,size,modifiedTime,webViewLink"
    });

    return response.data;
}

/* =====================================================
   DOWNLOAD NORMAL DRIVE FILE
===================================================== */

async function downloadFile(tokens, fileId) {
    const drive = createDriveClient(tokens);

    const response = await drive.files.get(
        {
            fileId,
            alt: "media"
        },
        {
            responseType: "stream"
        }
    );

    return response.data;
}

/* =====================================================
   DOWNLOAD SELECTED PICKER FILE

   This uses the short-lived OAuth access token
   received by Google Picker in the browser.
===================================================== */

async function downloadPickerFile(accessToken, fileId) {
    const oauth2Client = new google.auth.OAuth2();

    oauth2Client.setCredentials({
        access_token: accessToken
    });

    const drive = google.drive({
        version: "v3",
        auth: oauth2Client
    });

    /* ---------------------------------------------
       Get metadata first
    --------------------------------------------- */

    const metadataResponse = await drive.files.get({
        fileId,

        fields:
            "id,name,mimeType,size,modifiedTime,webViewLink"
    });

    const file = metadataResponse.data;

    /* ---------------------------------------------
       Google Workspace native files
    --------------------------------------------- */

    const exportTypes = {
        "application/vnd.google-apps.document": {
            mimeType:
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document",

            extension: ".docx"
        },

        "application/vnd.google-apps.spreadsheet": {
            mimeType:
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",

            extension: ".xlsx"
        },

        "application/vnd.google-apps.presentation": {
            mimeType:
                "application/vnd.openxmlformats-officedocument.presentationml.presentation",

            extension: ".pptx"
        }
    };

    const exportInfo = exportTypes[file.mimeType];

    /* ---------------------------------------------
       Export Google Docs / Sheets / Slides
    --------------------------------------------- */

    if (exportInfo) {
        const response = await drive.files.export(
            {
                fileId,

                mimeType: exportInfo.mimeType
            },
            {
                responseType: "stream"
            }
        );

        let fileName = file.name || "GoogleFile";

        if (!fileName.toLowerCase().endsWith(exportInfo.extension)) {
            fileName += exportInfo.extension;
        }

        return {
            stream: response.data,

            name: fileName,

            mimeType: exportInfo.mimeType
        };
    }

    /* ---------------------------------------------
       Normal uploaded files
    --------------------------------------------- */

    const response = await drive.files.get(
        {
            fileId,

            alt: "media"
        },
        {
            responseType: "stream"
        }
    );

    return {
        stream: response.data,

        name: file.name || "GoogleDriveFile",

        mimeType:
            file.mimeType || "application/octet-stream"
    };
}

/* =====================================================
   PUBLIC PICKER CONFIG
===================================================== */

function getPickerConfig() {
    return {
        clientId: process.env.GOOGLE_CLIENT_ID || "",

        apiKey: process.env.GOOGLE_PICKER_API_KEY || "",

        appId: process.env.GOOGLE_PICKER_APP_ID || ""
    };
}

/* =====================================================
   EXPORTS
===================================================== */

module.exports = {
    getAuthUrl,
    getTokensFromCode,

    createDriveClient,

    listFiles,
    getFile,
    downloadFile,

    downloadPickerFile,

    getPickerConfig
};