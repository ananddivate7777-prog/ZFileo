const express = require("express");
const router = express.Router();

const dropboxService = require("../services/dropboxService");


/* =====================================================
   DROPBOX CONFIG
===================================================== */

router.get("/config", (req, res) => {

    try {

        const config =
            dropboxService.getChooserConfig();


        if (!config.appKey) {

            console.error(
                "Dropbox App Key is missing from environment variables."
            );

            return res.status(500).json({

                success: false,

                message:
                    "Dropbox App Key is not configured."
            });
        }


        console.log(
            "Dropbox App Key loaded successfully!"
        );


        res.json({

            success: true,

            appKey:
                config.appKey
        });


    } catch (error) {

        console.error(
            "Dropbox Config Error:",
            error
        );


        res.status(500).json({

            success: false,

            message:
                "Unable to load Dropbox configuration."
        });
    }
});


/* =====================================================
   DROPBOX STATUS
===================================================== */

router.get("/status", (req, res) => {

    try {

        const configured =
            dropboxService.isConfigured();


        res.json({

            success: true,

            configured:
                configured
        });


    } catch (error) {

        console.error(
            "Dropbox Status Error:",
            error
        );


        res.status(500).json({

            success: false,

            configured: false
        });
    }
});


module.exports = router;