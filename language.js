document.addEventListener("DOMContentLoaded", function () {

    const languageSelect =
        document.getElementById("language-select");

    if (!languageSelect) return;


    languageSelect.addEventListener("change", function () {

        const selectedLanguage = this.value;

        const googleSelect =
            document.querySelector(".goog-te-combo");

        if (!googleSelect) {
            console.log("Google Translate is still loading...");
            return;
        }


        // Google Translate ko selected language do
        googleSelect.value = selectedLanguage;

        googleSelect.dispatchEvent(
            new Event("change")
        );

    });

});