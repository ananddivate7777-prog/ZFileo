const express = require("express");

const router = express.Router();

const {
    getSessionUser
} = require("./sessionService");

const {
    getDashboardStats,
    getRecentConversions,
    deleteUserConversionHistory
} = require("./conversionHistoryModel");

const {
    sanitizeUser
} = require("./userModel");


// =====================================================
// GET DASHBOARD
// =====================================================

router.get(
    "/",
    async (req, res) => {

        try {

            const user =
                await getSessionUser(req);


            if (!user) {

                return res.status(401).json({
                    success: false,
                    message:
                        "Please login to access your dashboard."
                });

            }


            const stats =
                await getDashboardStats(
                    user.id
                );


            const recentConversions =
                await getRecentConversions(
                    user.id,
                    10
                );


            return res.json({

                success: true,

                user:
                    sanitizeUser(user),

                stats,

                recentConversions

            });

        } catch (error) {

            console.error(
                "DASHBOARD ERROR:",
                error
            );


            return res.status(500).json({

                success: false,

                message:
                    "Unable to load dashboard."

            });

        }

    }
);



// =====================================================
// DELETE CONVERSION HISTORY
// =====================================================

router.delete(
    "/history",
    async (req, res) => {

        try {

            const user =
                await getSessionUser(req);


            // -----------------------------------------
            // NOT AUTHENTICATED
            // -----------------------------------------

            if (!user) {

                return res.status(401).json({

                    success: false,

                    message:
                        "Please login to manage your history."

                });

            }


            // -----------------------------------------
            // DELETE CURRENT USER'S HISTORY ONLY
            // -----------------------------------------

            await deleteUserConversionHistory(
                user.id
            );


            return res.json({

                success: true,

                message:
                    "Conversion history cleared successfully."

            });

        } catch (error) {

            console.error(
                "CLEAR HISTORY ERROR:",
                error
            );


            return res.status(500).json({

                success: false,

                message:
                    "Unable to clear conversion history."

            });

        }

    }
);


module.exports = router;