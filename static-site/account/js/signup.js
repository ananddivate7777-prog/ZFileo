// =====================================================
// ZFileo - SIGNUP
// =====================================================


// =====================================================
// ELEMENTS
// =====================================================

const signupForm =
    document.getElementById("signupForm");

const fullNameInput =
    document.getElementById("fullName");

const emailInput =
    document.getElementById("email");

const passwordInput =
    document.getElementById("password");

const confirmPasswordInput =
    document.getElementById("confirmPassword");

const passwordToggle =
    document.getElementById("passwordToggle");

const confirmPasswordToggle =
    document.getElementById("confirmPasswordToggle");

const googleSignup =
    document.getElementById("googleSignup");


// =====================================================
// PASSWORD TOGGLE
// =====================================================

if (passwordToggle && passwordInput) {

    passwordToggle.addEventListener(
        "click",
        () => {

            const hidden =
                passwordInput.type === "password";

            passwordInput.type =
                hidden ? "text" : "password";

            passwordToggle.setAttribute(
                "aria-label",
                hidden
                    ? "Hide password"
                    : "Show password"
            );

            passwordToggle.classList.toggle(
                "showing",
                hidden
            );
        }
    );
}


// =====================================================
// CONFIRM PASSWORD TOGGLE
// =====================================================

if (
    confirmPasswordToggle &&
    confirmPasswordInput
) {

    confirmPasswordToggle.addEventListener(
        "click",
        () => {

            const hidden =
                confirmPasswordInput.type === "password";

            confirmPasswordInput.type =
                hidden ? "text" : "password";

            confirmPasswordToggle.setAttribute(
                "aria-label",
                hidden
                    ? "Hide password"
                    : "Show password"
            );

            confirmPasswordToggle.classList.toggle(
                "showing",
                hidden
            );
        }
    );
}


// =====================================================
// EMAIL / PASSWORD SIGNUP
// =====================================================

if (signupForm) {

    signupForm.addEventListener(
        "submit",
        async (event) => {

            event.preventDefault();


            const fullName =
                fullNameInput.value.trim();

            const email =
                emailInput.value
                    .trim()
                    .toLowerCase();

            const password =
                passwordInput.value;

            const confirmPassword =
                confirmPasswordInput.value;


            // -------------------------------------------------
            // VALIDATION
            // -------------------------------------------------

            if (
                !fullName ||
                !email ||
                !password ||
                !confirmPassword
            ) {

                alert(
                    "Please fill in all fields."
                );

                return;
            }


            if (password !== confirmPassword) {

                alert(
                    "Passwords do not match."
                );

                return;
            }


            if (password.length < 8) {

                alert(
                    "Password must be at least 8 characters long."
                );

                return;
            }


            // -------------------------------------------------
            // SUBMIT BUTTON
            // -------------------------------------------------

            const button =
                signupForm.querySelector(
                    "button[type='submit']"
                );


            if (button) {

                button.disabled = true;

                button.textContent =
                    "Creating account...";
            }


            try {

                const response =
                    await fetch(
                        "/api/auth/signup",
                        {
                            method: "POST",

                            credentials: "include",

                            headers: {
                                "Content-Type":
                                    "application/json"
                            },

                            body:
                                JSON.stringify({
                                    fullName,
                                    email,
                                    password,
                                    confirmPassword
                                })
                        }
                    );


                const data =
                    await response.json();


                // -------------------------------------------------
                // SUCCESS
                // -------------------------------------------------

                if (
                    response.ok &&
                    data.success
                ) {

                    // Existing account entered through
                    // signup page after password verification.
                    if (data.existingAccount) {

                        sessionStorage.setItem(
                            "ZFileo_auth_message",
                            `Welcome!, ${data.user?.full_name || fullName}!`
                        );

                        window.location.href =
                            "/account/dashboard-zfileo";

                        return;
                    }


                    // New account
                    sessionStorage.setItem(
                        "ZFileo_auth_message",
                        `Account created successfully, ${data.user?.full_name || fullName}!`
                    );


                    // If backend asks for email verification,
                    // go to verification page.
                    if (
                        data.requiresVerification ||
                        data.emailVerificationRequired
                    ) {

                        window.location.href =
                            "verify-email.html";

                        return;
                    }


                    window.location.href =
                        "/account/dashboard-zfileo";

                    return;
                }


                // -------------------------------------------------
                // EXISTING ACCOUNT
                // -------------------------------------------------

                if (
                    response.status === 409 &&
                    data.existingAccount
                ) {

                    sessionStorage.setItem(
                        "ZFileo_auth_message",
                        `Welcome!, ${data.user?.full_name || fullName}!`
                    );

                    window.location.href =
                        "/account/dashboard-zfileo";

                    return;
                }


                // -------------------------------------------------
                // ACCOUNT NOT FOUND / OTHER ERRORS
                // -------------------------------------------------

                alert(
                    data.message ||
                    "Unable to create account."
                );


            } catch (error) {

                console.error(
                    "SIGNUP ERROR:",
                    error
                );

                alert(
                    "Unable to connect to ZFileo server."
                );


            } finally {

                if (button) {

                    button.disabled = false;

                    button.textContent =
                        "Sign Up";
                }
            }
        }
    );
}


// =====================================================
// GOOGLE SIGNUP / LOGIN
// IMPORTANT:
// Button text is NEVER changed.
// =====================================================

if (googleSignup) {

    googleSignup.addEventListener(
        "click",
        () => {

            window.location.href = window.apiUrl("/api/auth/google");
        }
    );
}


// =====================================================
// GOOGLE RESULT
// =====================================================

const params =
    new URLSearchParams(
        window.location.search
    );

const googleResult =
    params.get("google");


if (googleResult === "welcome") {

    sessionStorage.setItem(
        "ZFileo_auth_message",
        "Welcome!"
    );

    window.location.href =
        "/account/dashboard-zfileo";


} else if (googleResult === "created") {

    sessionStorage.setItem(
        "ZFileo_auth_message",
        "Account created successfully!"
    );

    window.location.href =
        "/account/dashboard-zfileo";


} else if (googleResult === "cancelled") {

    alert(
        "Google signup was cancelled."
    );


} else if (googleResult === "disabled") {

    alert(
        "This account is currently unavailable."
    );


} else if (googleResult === "failed") {

    alert(
        "Google signup failed. Please try again."
    );
}


// =====================================================
// REMOVE GOOGLE QUERY PARAMETER
// =====================================================

if (googleResult) {

    window.history.replaceState(
        {},
        document.title,
        "/account/signup-zfileo"
    );
}