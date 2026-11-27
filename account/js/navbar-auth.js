// =====================================================
// ZFileo - NAVBAR AUTH STATE
// =====================================================

document.addEventListener("DOMContentLoaded", async () => {

    const authButtons =
        document.getElementById("authButtons");

    const profileButton =
        document.getElementById("profileButton");


    // =================================================
    // MOBILE AUTH ELEMENTS
    // =================================================

    const mobileAuthButtons =
        document.getElementById("mobileAuthButtons");

    const mobileProfileButton =
        document.getElementById("mobileProfileButton");


    if (!authButtons || !profileButton) {

        console.error(
            "ZFileo: Navbar auth elements not found."
        );

        return;
    }


    try {

        const response = await fetch(
            "/api/auth/me",
            {
                method: "GET",
                credentials: "include",
                cache: "no-store",
                headers: {
                    "Accept": "application/json"
                }
            }
        );


        const data =
            await response.json();


        console.log(
            "ZFileo Auth Status:",
            data
        );


        // =================================================
        // LOGGED IN
        // =================================================

        if (
            response.ok &&
            data.success === true &&
            data.authenticated === true &&
            data.user
        ) {

            // ---------------------------------------------
            // DESKTOP
            // ---------------------------------------------

            authButtons.style.display =
                "none";

            profileButton.style.display =
                "flex";


            // ---------------------------------------------
            // MOBILE
            // ---------------------------------------------

            if (mobileAuthButtons) {

                mobileAuthButtons.style.display =
                    "none";

            }

            if (mobileProfileButton) {

                mobileProfileButton.style.display =
                    "flex";

            }

            return;
        }


        // =================================================
        // LOGGED OUT
        // =================================================

        // ---------------------------------------------
        // DESKTOP
        // ---------------------------------------------

        authButtons.style.display =
            "flex";

        profileButton.style.display =
            "none";


        // ---------------------------------------------
        // MOBILE
        // ---------------------------------------------

        if (mobileAuthButtons) {

            mobileAuthButtons.style.display =
                "flex";

        }

        if (mobileProfileButton) {

            mobileProfileButton.style.display =
                "none";

        }


    } catch (error) {

        console.error(
            "ZFileo Navbar Auth Error:",
            error
        );


        // =================================================
        // SAFE DEFAULT = LOGGED OUT
        // =================================================

        // ---------------------------------------------
        // DESKTOP
        // ---------------------------------------------

        authButtons.style.display =
            "flex";

        profileButton.style.display =
            "none";


        // ---------------------------------------------
        // MOBILE
        // ---------------------------------------------

        if (mobileAuthButtons) {

            mobileAuthButtons.style.display =
                "flex";

        }

        if (mobileProfileButton) {

            mobileProfileButton.style.display =
                "none";

        }

    }

});