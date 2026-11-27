/* =====================================================
   ZFileo DROPBOX SERVICE
===================================================== */


function getChooserConfig() {

    return {

        appKey:
            process.env.DROPBOX_APP_KEY || ""
    };
}


function isConfigured() {

    return Boolean(
        process.env.DROPBOX_APP_KEY
    );
}


module.exports = {

    getChooserConfig,

    isConfigured
};