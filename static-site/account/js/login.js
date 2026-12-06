// =====================================================
// ZFileo - LOGIN
// =====================================================

const loginForm =
    document.getElementById("loginForm");

const emailInput =
    document.getElementById("email");

const passwordInput =
    document.getElementById("password");

const passwordToggle =
    document.getElementById("passwordToggle");

const googleLogin =
    document.getElementById("googleLogin");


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
// EMAIL / PASSWORD LOGIN
// =====================================================

if (loginForm) {

    loginForm.addEventListener(
        "submit",
        async (event) => {

            event.preventDefault();

            const email =
                emailInput.value
                    .trim()
                    .toLowerCase();

            const password =
                passwordInput.value;


            if (!email || !password) {

                alert(
                    "Please enter your email and password."
                );

                return;
            }


            const button =
                loginForm.querySelector(
                    "button[type='submit']"
                );


            if (button) {

                button.disabled = true;

                button.textContent =
                    "Logging in...";
            }


            try {

                const response =
                    await fetch(
                        "/api/auth/login",
                        {
                            method: "POST",

                            credentials: "include",

                            headers: {
                                "Content-Type":
                                    "application/json"
                            },

                            body:
                                JSON.stringify({
                                    email,
                                    password
                                })
                        }
                    );


                const data =
                    await response.json();


                if (
                    response.ok &&
                    data.success
                ) {

                    sessionStorage.setItem(
                        "ZFileo_auth_message",
                        `Welcome!, ${data.user.full_name || "back"}!`
                    );

                    window.location.href =
                        "/account/dashboard-zfileo";

                    return;
                }


                if (
                    response.status === 404 ||
                    data.accountNotFound
                ) {

                    alert(
                        "No ZFileo account was found with this email. Please sign up first."
                    );

                    return;
                }


                alert(
                    data.message ||
                    "Unable to login."
                );


            } catch (error) {

                console.error(
                    "LOGIN ERROR:",
                    error
                );

                alert(
                    "Unable to connect to ZFileo server."
                );

            } finally {

                if (button) {

                    button.disabled = false;

                    button.textContent =
                        "Login";
                }
            }
        }
    );
}


// =====================================================
// GOOGLE LOGIN
// IMPORTANT:
// Button text is NEVER changed.
// =====================================================

if (googleLogin) {

    googleLogin.addEventListener(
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
        "Google login was cancelled."
    );


} else if (googleResult === "disabled") {

    alert(
        "This account is currently unavailable."
    );


} else if (googleResult === "failed") {

    alert(
        "Google login failed. Please try again."
    );
}


// =====================================================
// REMOVE GOOGLE QUERY PARAMETER
// =====================================================

if (googleResult) {

    window.history.replaceState(
        {},
        document.title,
        "/account/login-zfileo"
    );
}